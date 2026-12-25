/** Mở tài liệu trong thẻ mới. Loại nào trình duyệt không xem được, hoặc có thể chứa mã chạy, thì tải về máy. */
import { typeOf } from '../../readers/text.js';
import { library, state } from '../state.js';

const TEXT = 'text/plain;charset=utf-8';
const SHOWN = {
  pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp',
  txt: TEXT, md: TEXT, tex: TEXT, csv: TEXT, bib: TEXT, json: TEXT, py: TEXT, r: TEXT,
};

export function download(blob, name) {
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000); // có trình duyệt lấy file chậm hơn một nhịp
}

export async function openFile(documentId, page) {
  const { id, documents } = state.thesis;
  const { name } = documents.find((document) => document.id === documentId) ?? {};
  if (!name) throw new Error('Tài liệu này đã bị xóa.');
  const type = SHOWN[typeOf(name)];
  const tab = type && window.open('', '_blank'); // mở thẻ ngay lúc bấm, để muộn hơn trình duyệt sẽ chặn
  try {
    const blob = new Blob([await library.file(id, documentId)], { type: type ?? 'application/octet-stream' });
    if (tab) tab.location = `${URL.createObjectURL(blob)}${page ? `#page=${page}` : ''}`;
    else download(blob, name);
  } catch (error) {
    tab?.close();
    throw error;
  }
}

export const fileActions = { 'file.open': ({ data }) => openFile(data.id, data.page) };
