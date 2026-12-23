import "server-only";

import { collectAttachmentParts } from "@/workers/gmail/mail-parts.mjs";
import { accessToken } from "./gmail-send";

const API = "https://gmail.googleapis.com/gmail/v1/users/me/messages";

/** 从邮箱里现取一个附件。按次序取：同一封信附件的次序不变，编号每次都变（和收信程序的 receivedPart 一样）。 */
export async function gmailAttachment(messageId: string, part: number): Promise<Buffer> {
  const token = await accessToken();
  const get = async (path: string) => {
    const res = await fetch(`${API}/${path}`, { headers: { authorization: `Bearer ${token}` }, cache: "no-store", signal: AbortSignal.timeout(40_000) });
    if (!res.ok) throw new Error(`Gmail attachment returned HTTP ${res.status}`);
    return res.json();
  };
  const id = encodeURIComponent(messageId);
  const message = await get(`${id}?format=full`);
  const p = collectAttachmentParts(message.payload)[part];
  if (!p) throw new Error("Gmail attachment is missing");
  const data = p.inlineData || (await get(`${id}/attachments/${encodeURIComponent(p.attachmentId)}`)).data;
  return Buffer.from(data || "", "base64url");
}
