import "server-only";

import { OAuth2Client } from "google-auth-library";

export type GmailOutgoingMessage = {
  to: string[];
  cc?: string[];
  subject: string;
  text: string;
  /** 收件箱里显示的发件人名字；不写就是 FretGone。发给小区以外的人时写成某某的助理，不报牌子（jimmy 2026-12-10）。 */
  senderName?: string;
  messageId?: string;
  reply?: { threadId: string; messageId: string; references?: string };
};

export type GmailSendResult = { gmailMessageId: string; gmailThreadId: string };

/** An unknown outcome must be reconciled before another send is attempted. */
export class GmailSendError extends Error {
  constructor(message: string, readonly outcome: "rejected" | "unknown", readonly status?: number) {
    super(message);
    this.name = "GmailSendError";
  }
}

type Dependencies = { accessToken: () => Promise<string>; request: typeof fetch };

function addresses(values: string[], required: boolean): string {
  if ((required && values.length === 0) || values.length > 100) throw new Error("Invalid recipient count");
  return values.map((value) => {
    const address = value.trim();
    if (!/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?$/.test(address) || address.length > 254) {
      throw new Error("Invalid email address");
    }
    return address;
  }).join(",\r\n ");
}

function encodedSubject(subject: string): string {
  if (!subject.trim() || /[\r\n\x00-\x1f\x7f]/.test(subject) || subject.length > 998) throw new Error("Invalid email subject");
  // Encode UTF-8 in small RFC 2047 encoded words without splitting code points.
  const words: string[] = [];
  let chunk = "";
  for (const char of subject) {
    if (Buffer.byteLength(chunk + char, "utf8") > 30) {
      words.push(`=?UTF-8?B?${Buffer.from(chunk).toString("base64")}?=`);
      chunk = "";
    }
    chunk += char;
  }
  if (chunk) words.push(`=?UTF-8?B?${Buffer.from(chunk).toString("base64")}?=`);
  return words.join("\r\n ");
}

export function composeGmailMessage(message: GmailOutgoingMessage): string {
  const to = addresses(message.to, true);
  const cc = addresses(message.cc || [], false);
  if (!message.text.trim() || message.text.includes("\0")) throw new Error("Email body is empty or invalid");
  const reply = message.reply;
  if (message.messageId && !/^<[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+>$/.test(message.messageId)) throw new Error("Invalid outgoing message ID");
  if (reply && (!reply.threadId || !/^<[^<>\s\x00-\x1f\x7f]+>$/.test(reply.messageId) || (reply.references && !/^(<[^<>\s\x00-\x1f\x7f]+>)(\s+<[^<>\s\x00-\x1f\x7f]+>)*$/.test(reply.references)))) {
    throw new Error("Invalid reply headers");
  }
  const body = Buffer.from(message.text.replace(/\r\n|\r|\n/g, "\r\n"), "utf8").toString("base64").match(/.{1,76}/g)?.join("\r\n") || "";
  // 明确指定发件身份，不依赖 Gmail 账号里的默认"发送邮件的身份"。
  const mime = [
    `From: ${message.senderName ? encodedSubject(message.senderName) : "FretGone"} <${(process.env.GOOGLE_GMAIL_WATCHED_ADDRESS || "contact@fretgone.com").trim()}>`,
    `To: ${to}`,
    ...(cc ? [`Cc: ${cc}`] : []),
    `Subject: ${encodedSubject(message.subject)}`,
    ...(message.messageId ? [`Message-ID: ${message.messageId}`] : []),
    ...(reply ? [`In-Reply-To: ${reply.messageId}`, `References: ${reply.references ? `${reply.references} ` : ""}${reply.messageId}`] : []),
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    body,
  ].join("\r\n");
  return Buffer.from(mime, "utf8").toString("base64url");
}

export async function accessToken(): Promise<string> {
  const { GOOGLE_GMAIL_CLIENT_ID: id, GOOGLE_GMAIL_CLIENT_SECRET: secret, GOOGLE_GMAIL_REFRESH_TOKEN: refresh } = process.env;
  if (!id?.trim() || !secret?.trim() || !refresh?.trim()) throw new Error("Gmail OAuth credentials are not configured");
  const oauth = new OAuth2Client(id.trim(), secret.trim());
  oauth.setCredentials({ refresh_token: refresh.trim() });
  const { token } = await oauth.getAccessToken();
  if (!token) throw new Error("Gmail access token unavailable");
  return token;
}

/** Server-only primitive. It never decides when, what, or to whom to send. */
export async function sendGmailMessage(message: GmailOutgoingMessage, deps: Dependencies = { accessToken, request: fetch }): Promise<GmailSendResult> {
  const raw = composeGmailMessage(message);
  const token = await deps.accessToken().catch(() => {
    throw new GmailSendError("Gmail authorization failed before sending.", "rejected");
  });
  let response: Response;
  try {
    response = await deps.request("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ raw, ...(message.reply ? { threadId: message.reply.threadId } : {}) }),
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    throw new GmailSendError("Gmail send outcome is unknown; check Sent before retrying", "unknown");
  }
  if (!response.ok) {
    const unknown = response.status >= 500 || response.status === 408;
    throw new GmailSendError(`Gmail send returned HTTP ${response.status}${unknown ? "; check Sent before retrying" : ""}`, unknown ? "unknown" : "rejected", response.status);
  }
  let result: { id?: string; threadId?: string };
  try { result = await response.json(); } catch { throw new GmailSendError("Gmail accepted the request but the result could not be read; check Sent before retrying", "unknown"); }
  if (!result.id || !result.threadId) throw new GmailSendError("Gmail returned an incomplete result; check Sent before retrying", "unknown");
  return { gmailMessageId: result.id, gmailThreadId: result.threadId };
}

/** Exact Sent lookup for a message whose delivery response was lost. */
export async function findSentGmailMessage(messageId: string, deps: Dependencies = { accessToken, request: fetch }): Promise<GmailSendResult | null> {
  if (!/^<[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+>$/.test(messageId)) throw new Error("Invalid outgoing message ID");
  const token = await deps.accessToken();
  const query = new URLSearchParams({ q: `rfc822msgid:${messageId}`, labelIds: "SENT", maxResults: "2" });
  const response = await deps.request(`https://gmail.googleapis.com/gmail/v1/users/me/messages?${query}`, {
    headers: { authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`Gmail Sent lookup returned HTTP ${response.status}.`);
  const result = await response.json() as { messages?: { id?: string; threadId?: string }[]; nextPageToken?: string };
  if (result.nextPageToken || (result.messages?.length ?? 0) > 1) throw new Error("Multiple Gmail Sent results require review.");
  const match = result.messages?.[0];
  if (!match?.id || !match.threadId) return null;
  return { gmailMessageId: match.id, gmailThreadId: match.threadId };
}
