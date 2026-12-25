/** Lấy chữ trong file Word, PowerPoint và Excel. */
import { PAGE_BREAK } from '../core/quotes.js';
import { openZip } from './zip.js';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

const decode = (text) =>
  text.replace(/&(#x?[\da-f]+|\w+);/gi, (whole, name) => {
    if (name[0] !== '#') return ENTITIES[name] ?? whole;
    const code = name[1].toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : Number(name.slice(1));
    return code <= 0x10ffff ? String.fromCodePoint(code) : '';
  });
const plain = (xml) => decode(xml.replace(/<[^>]+>/g, ''));

/** Các trang XML có tên đánh số, xếp theo số. */
async function numbered(zip, pattern) {
  const numberOf = (name) => Number(name.match(/(\d+)\.xml$/)[1]);
  const names = [...zip.keys()].filter((name) => pattern.test(name)).sort((a, b) => numberOf(a) - numberOf(b));
  return Promise.all(names.map(async (name) => (await zip.get(name)()).text()));
}

export async function wordText(buffer) {
  const xml = await (await openZip(buffer).get('word/document.xml')()).text();
  return plain(
    xml
      .replace(/<w:(instrText|delText)\b[^>]*>[^<]*<\/w:\1>/g, '') // mã mục lục và chữ đã xóa
      .replace(/<w:(tab|br|cr)\b[^>]*\/>|<\/w:p>/g, (tag) => (tag.startsWith('<w:tab') ? ' ' : '\n')),
  );
}

export async function slidesText(buffer) {
  const slides = await numbered(openZip(buffer), /^ppt\/slides\/slide\d+\.xml$/);
  return slides.map((xml) => plain(xml.replace(/<\/a:p>/g, '\n'))).join(PAGE_BREAK);
}

/** Mỗi hàng trong bảng tính thành một dòng, các ô cách nhau bằng dấu |. */
export async function sheetText(buffer) {
  const zip = openZip(buffer);
  const words = zip.has('xl/sharedStrings.xml') ? await (await zip.get('xl/sharedStrings.xml')()).text() : '';
  const shared = [...words.matchAll(/<si\b[^>]*>(.*?)<\/si>/gs)].map(([, item]) => plain(item));
  const cellText = ([, attributes, inside = '']) => {
    const value = inside.match(/<v>(.*?)<\/v>/s)?.[1] ?? '';
    return /\bt="s"/.test(attributes) ? (shared[Number(value)] ?? '') : /\bt="inlineStr"/.test(attributes) ? plain(inside) : decode(value);
  };
  const sheets = await numbered(zip, /^xl\/worksheets\/sheet\d+\.xml$/);
  return sheets
    .map((xml) => [...xml.matchAll(/<row\b[^>]*>(.*?)<\/row>/gs)]
      .map(([, row]) => [...row.matchAll(/<c\b([^>]*?)(?:\/>|>(.*?)<\/c>)/gs)].map(cellText).join(' | '))
      .join('\n'))
    .join(PAGE_BREAK);
}
