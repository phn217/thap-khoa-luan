/** Lấy chữ trong file PDF bằng pdf.js của Mozilla. Thư viện nặng nên chỉ tải khi gặp file PDF đầu tiên. */
import { PAGE_BREAK } from '../core/quotes.js';

const FOLDER = new URL('../../vendor/pdfjs/', import.meta.url).href;

export async function pdfText(buffer) {
  const pdfjs = await import(`${FOLDER}pdf.min.mjs`);
  pdfjs.GlobalWorkerOptions.workerSrc = `${FOLDER}pdf.worker.min.mjs`;
  const opening = pdfjs.getDocument({ data: new Uint8Array(buffer), disableFontFace: true, verbosity: 0 });
  try {
    const file = await opening.promise;
    const pages = [];
    for (let number = 1; number <= file.numPages; number++) {
      const page = await file.getPage(number);
      const { items } = await page.getTextContent();
      pages.push(items.map(({ str = '', hasEOL }) => str + (hasEOL ? '\n' : '')).join(''));
      page.cleanup();
    }
    return pages.join(PAGE_BREAK);
  } finally {
    await opening.destroy();
  }
}
