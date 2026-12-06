import "server-only";

import { sign } from "node:crypto";
import type { CaseRecord } from "./store";

export function signingConfigured() {
  const host = process.env.FRETGONE_DOCUSIGN_HOST || "demo.docusign.net";
  if (process.env.VERCEL_ENV === "production" && host === "demo.docusign.net")
    return false;
  return Boolean(
    process.env.FRETGONE_DOCUSIGN_ACCOUNT_ID &&
      (process.env.FRETGONE_DOCUSIGN_ACCESS_TOKEN ||
        (process.env.FRETGONE_DOCUSIGN_INTEGRATION_KEY &&
          process.env.FRETGONE_DOCUSIGN_USER_ID &&
          process.env.FRETGONE_DOCUSIGN_PRIVATE_KEY))
  );
}

let cachedToken: { token: string; expires: number } | undefined;

export class SigningRequestError extends Error {
  constructor(
    message: string,
    readonly outcome: "rejected" | "unknown"
  ) {
    super(message);
    this.name = "SigningRequestError";
  }
}
async function accessToken(host: string) {
  if (process.env.FRETGONE_DOCUSIGN_ACCESS_TOKEN)
    return process.env.FRETGONE_DOCUSIGN_ACCESS_TOKEN;
  const now = Math.floor(Date.now() / 1000);
  if (cachedToken && cachedToken.expires > now + 120) return cachedToken.token;
  const audience =
    host === "demo.docusign.net"
      ? "account-d.docusign.com"
      : "account.docusign.com";
  const encode = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  const claims = encode({
    iss: process.env.FRETGONE_DOCUSIGN_INTEGRATION_KEY,
    sub: process.env.FRETGONE_DOCUSIGN_USER_ID,
    aud: audience,
    iat: now,
    exp: now + 300,
    scope: "signature impersonation",
  });
  const input = `${encode({ alg: "RS256", typ: "JWT" })}.${claims}`;
  const privateKey = process.env.FRETGONE_DOCUSIGN_PRIVATE_KEY?.replace(
    /\\n/g,
    "\n"
  );
  if (!privateKey) throw new Error("Signing OAuth is not configured.");
  const assertion = `${input}.${sign("RSA-SHA256", Buffer.from(input), privateKey).toString("base64url")}`;
  const response = await fetch(`https://${audience}/oauth/token`, {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok)
    throw new Error(`Signing OAuth returned HTTP ${response.status}.`);
  const result = (await response.json()) as {
    access_token?: string;
    expires_in?: number;
  };
  if (!result.access_token)
    throw new Error("Signing OAuth returned no access token.");
  cachedToken = {
    token: result.access_token,
    expires: now + (Number(result.expires_in) || 3600),
  };
  return cachedToken.token;
}

export async function verifySigningAccount() {
  if (!signingConfigured()) throw new Error("Electronic signing is not configured.");
  const host = process.env.FRETGONE_DOCUSIGN_HOST || "demo.docusign.net";
  const sandbox = host === "demo.docusign.net";
  const oauthHost = sandbox ? "account-d.docusign.com" : "account.docusign.com";
  const token = await accessToken(host);
  const response = await fetch(`https://${oauthHost}/oauth/userinfo`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok)
    throw new Error(`Signing account verification returned HTTP ${response.status}.`);
  const result = (await response.json()) as {
    accounts?: { account_id: string; base_uri: string }[];
  };
  const account = result.accounts?.find(
    (entry) => entry.account_id === process.env.FRETGONE_DOCUSIGN_ACCOUNT_ID
  );
  if (account?.base_uri !== `https://${host}`)
    throw new Error("The signing credential does not match the configured account and host.");
  return { sandbox };
}

async function signingResponse(
  path: string,
  init?: RequestInit,
  accept = "application/json"
) {
  const account = process.env.FRETGONE_DOCUSIGN_ACCOUNT_ID;
  const host = process.env.FRETGONE_DOCUSIGN_HOST || "demo.docusign.net";
  if (
    !account ||
    !signingConfigured() ||
    !/^(?:demo|na[1-4]?|eu|au|ca)\.docusign\.net$/.test(host)
  ) {
    throw new SigningRequestError(
      "Electronic signing is not configured.",
      "rejected"
    );
  }
  const token = await accessToken(host).catch(() => {
    throw new SigningRequestError(
      "The signing provider could not authorize the request.",
      "rejected"
    );
  });
  const response = await fetch(
    `https://${host}/restapi/v2.1/accounts/${encodeURIComponent(account)}${path}`,
    {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: accept,
      },
      signal: AbortSignal.timeout(15_000),
    }
  );
  if (!response.ok) {
    const definiteRejection = [400, 401, 403, 404, 422, 429].includes(
      response.status
    );
    throw new SigningRequestError(
      `Electronic signing provider returned HTTP ${response.status}.`,
      definiteRejection ? "rejected" : "unknown"
    );
  }
  return response;
}

async function signingRequest(path: string, init?: RequestInit) {
  return (await signingResponse(path, init)).json();
}

export async function fetchSignedAgreement(envelopeId: string) {
  const response = await signingResponse(
    `/envelopes/${encodeURIComponent(envelopeId)}/documents/1`,
    undefined,
    "application/pdf"
  );
  if (
    !response.body ||
    !response.headers
      .get("content-type")
      ?.toLowerCase()
      .startsWith("application/pdf")
  ) {
    throw new Error("The signature provider did not return a PDF.");
  }
  return response.body;
}

export async function requestSignatures(
  record: CaseRecord,
  transactionId = record.id
) {
  if (!record.data.agreement || !record.hoa_email)
    throw new Error("Prepare the agreement first.");
  const anchor = (recipientId: string) =>
    `FG_SIGN_${transactionId}_${recipientId}`;
  const signers = [
    { email: record.owner_email, name: "Homeowner", recipientId: "1" },
    {
      email: record.hoa_email,
      name: "Authorized HOA representative",
      recipientId: "2",
    },
  ].map((signer) => ({
    ...signer,
    routingOrder: "1",
    tabs: {
      signHereTabs: [
        {
          anchorString: anchor(signer.recipientId),
          anchorXOffset: "0",
          anchorYOffset: "24",
          anchorUnits: "pixels",
        },
      ],
    },
  }));
  const plain = record.data.agreement.replace(
    /[&<>]/g,
    (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[character] || ""
  );
  const document = `<!doctype html><html><body><div style="white-space:pre-wrap">${plain}</div><div style="margin-top:32px;page-break-inside:avoid"><p>Homeowner signature</p><div style="height:64px;color:white">${anchor("1")}</div><p>HOA representative signature</p><div style="height:64px;color:white">${anchor("2")}</div></div></body></html>`;
  const result = (await signingRequest("/envelopes", {
    method: "POST",
    body: JSON.stringify({
      transactionId,
      emailSubject: "HOA property damage settlement for signature",
      documents: [
        {
          documentBase64: Buffer.from(document).toString("base64"),
          name: "Settlement agreement",
          fileExtension: "html",
          documentId: "1",
        },
      ],
      recipients: { signers },
      status: "sent",
    }),
  })) as { envelopeId?: string };
  if (!result.envelopeId || !/^[\da-f-]{36}$/i.test(result.envelopeId))
    throw new Error("Signing provider did not return an envelope ID.");
  return result.envelopeId;
}

export async function signatureStatus(
  envelopeId: string,
  record: Pick<CaseRecord, "owner_email" | "hoa_email">
) {
  const path = `/envelopes/${encodeURIComponent(envelopeId)}`;
  const result = (await signingRequest(
    path
  )) as { status?: string };
  if (result.status === "completed") {
    const { signers } = (await signingRequest(`${path}/recipients`)) as {
      signers?: { recipientId: string; email: string; status: string }[];
    };
    const signed = (id: string, email: string | null) =>
      Boolean(email && signers?.some((signer) =>
        signer.recipientId === id && signer.status === "completed" &&
        signer.email?.toLowerCase() === email.toLowerCase()
      ));
    if (!signed("1", record.owner_email) || !signed("2", record.hoa_email))
      throw new SigningRequestError("The completed envelope does not match the expected signers.", "unknown");
  }
  return result.status;
}

export async function recoverEnvelope(transactionId: string) {
  const result = (await signingRequest(
    `/envelopes?transaction_ids=${encodeURIComponent(transactionId)}`
  )) as {
    envelopes?: { envelopeId?: string }[];
    envelopeTransactionStatuses?: {
      envelopeId?: string;
      transactionId?: string;
    }[];
  };
  const candidate =
    result.envelopeTransactionStatuses?.find(
      (item) => item.transactionId === transactionId
    )?.envelopeId ||
    (result.envelopes?.length === 1
      ? result.envelopes[0]?.envelopeId
      : undefined);
  return candidate && /^[\da-f-]{36}$/i.test(candidate) ? candidate : undefined;
}
