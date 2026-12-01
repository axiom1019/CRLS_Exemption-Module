import { PDFDocument } from 'pdf-lib';

/** Joins PDFs (base64) into one, in the order given, and returns it as base64. Runs in the browser. */
export async function joinPdfs(parts: string[]): Promise<string> {
  const out = await PDFDocument.create();
  for (const part of parts) {
    const src = await PDFDocument.load(part, { ignoreEncryption: true });
    const pages = await out.copyPages(src, src.getPageIndices());
    for (const p of pages) out.addPage(p);
  }
  out.setTitle('Signed transmittal and certificate');
  out.setProducer('DHSUD Region 10 Certificate Verification');
  return out.saveAsBase64();
}
