/*
 * Draws a PDF's pages on the page itself with pdf.js. Phones often will not show a PDF inside a page
 * (Android downloads it, iPhone shows only page 1), so the public page renders the pages as images.
 * The worker is bundled into the page and started from a blob, as Apps Script serves a single file.
 */
import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist';
import workerCode from 'pdfjs-dist/build/pdf.worker.min.mjs?raw';

let started = false;
function startWorker(): void {
  if (started) return;
  const url = URL.createObjectURL(new Blob([workerCode], { type: 'text/javascript' }));
  GlobalWorkerOptions.workerPort = new Worker(url, { type: 'module' });
  started = true;
}

export const base64Bytes = (base64: string) => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));

/** Renders every page into `host` as canvases `width` CSS pixels wide. Returns the page count. */
export async function renderPdf(bytes: Uint8Array, host: HTMLElement, width: number): Promise<number> {
  startWorker();
  const task = getDocument({ data: bytes });
  const pdf = await task.promise;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  host.replaceChildren();
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: (width / base.width) * ratio });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    canvas.style.width = '100%';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', `Page ${n} of ${pdf.numPages}`);
    host.appendChild(canvas);
    await page.render({ canvas, viewport }).promise;
  }
  const pages = pdf.numPages;
  await task.destroy();
  return pages;
}
