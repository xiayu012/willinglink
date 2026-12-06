import "server-only";

import PDFDocument from "pdfkit";

export function checkAgreementPdfText(text: string) {
  // The built-in PDF font uses WinAnsi. Refuse unsupported characters instead
  // of silently changing the agreed terms in the downloadable document.
  if (/[^\n\r\x20-\x7e\xa0-\xff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/u.test(text)) {
    throw new RangeError("The agreement PDF supports English and Western European characters. Revise the proposal to use supported characters.");
  }
}

export async function agreementPdf(agreement: string): Promise<Uint8Array> {
  checkAgreementPdfText(agreement);
  const pdf = new PDFDocument({ size: "LETTER", margin: 54 });
  const chunks: Buffer[] = [];
  const result = new Promise<Uint8Array>((resolve, reject) => {
    pdf.on("data", (chunk: Buffer) => chunks.push(chunk));
    pdf.once("error", reject);
    pdf.once("end", () => resolve(new Uint8Array(Buffer.concat(chunks))));
  });
  const [title, ...body] = agreement.split("\n");
  pdf.font("Helvetica-Bold").fontSize(19).text(title).moveDown();
  pdf.font("Helvetica").fontSize(11).text(body.join("\n").trim(), { lineGap: 4 });
  pdf.moveDown(2);
  if (pdf.y + 140 > pdf.page.height - pdf.page.margins.bottom) pdf.addPage();
  pdf.text("Homeowner signature: __________________________    Date: ______________");
  pdf.moveDown(2);
  pdf.text("HOA representative name and title: _____________________________________");
  pdf.moveDown();
  pdf.text("HOA representative signature: ___________________    Date: ______________");
  pdf.end();
  return result;
}
