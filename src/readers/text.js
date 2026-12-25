/** Lấy phần chữ trong tài liệu, để đếm chữ, xem nhanh, và đưa cho AI đọc khi bạn đã nối AI. */
import { PAGE_BREAK } from '../core/quotes.js';
import { sheetText, slidesText, wordText } from './office.js';
import { pdfText } from './pdf.js';

const PLAIN = ['txt', 'md', 'tex', 'csv', 'bib', 'json', 'py', 'r', 'js', 'ipynb'];
const plainText = (buffer) => new TextDecoder().decode(buffer);

const READERS = {
  ...Object.fromEntries(PLAIN.map((type) => [type, plainText])),
  docx: wordText,
  pptx: slidesText,
  xlsx: sheetText,
  pdf: pdfText,
};

const tidy = (text) => text.replace(/[ \t\u00a0]+/g, ' ').replace(/ ?\r?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

export const typeOf = (name) => name.slice(name.lastIndexOf('.') + 1).toLowerCase();

/** @returns phần chữ, hoặc null nếu là loại file không đọc được chữ (ảnh, file nén, PDF chụp) */
export async function readText(name, buffer) {
  const read = Object.hasOwn(READERS, typeOf(name)) ? READERS[typeOf(name)] : null;
  if (!read) return null;
  try {
    const pages = (await read(buffer)).normalize('NFC').split(PAGE_BREAK).map(tidy);
    return pages.some(Boolean) ? pages.join(PAGE_BREAK) : null;
  } catch (error) {
    console.warn(`Không đọc được chữ trong ${name}:`, error); // file hỏng hoặc có mật khẩu: vẫn cất được
    return null;
  }
}
