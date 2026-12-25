/** Cất file tải lên cùng phần chữ đọc được từ file đó. */
import { newId } from '../core/create.js';
import { MOST_BYTES, TOO_BIG, countWords } from '../core/documents.js';
import { UserError } from '../core/errors.js';

const MOST_NAME = 120;
const UNREADABLE = 'Không đọc được file này. Nếu là thư mục thì bạn chọn từng file bên trong. Nếu là file vừa sửa thì chọn lại nó.';

/** Bỏ những ký tự không đặt tên file được, giữ nguyên dấu tiếng Việt. */
export function safeName(name) {
  const clean = String(name ?? '')
    .normalize('NFC')
    .replace(/[\u0000-\u001f<>:"/\\|?*]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/[. ]+$/, '')
    .trim();
  if (!clean) throw new UserError('File này chưa có tên.');
  const dot = clean.lastIndexOf('.');
  const end = dot > 0 ? clean.slice(dot) : '';
  return clean.slice(0, clean.length - end.length).slice(0, MOST_NAME - end.length) + end;
}

/** Dấu vân tay của file, để nhận ra hai file giống hệt nhau. */
async function printOf(bytes) {
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash).slice(0, 16), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function createDocumentStore(shelf, readText) {
  const keyOf = (thesisId, documentId) => `${thesisId}/${documentId}`;

  return {
    /** Xem file là gì trước khi cất, để file giống hệt bản cũ thì khỏi cất thêm. */
    async inspect(file) {
      if (file.size > MOST_BYTES) throw new UserError(`${file.name}: ${TOO_BIG}`);
      const name = safeName(file.name);
      const bytes = await file.arrayBuffer().catch(() => {
        throw new UserError(UNREADABLE);
      });
      if (bytes.byteLength === 0) throw new UserError('File này rỗng.');
      return { id: newId(), name, size: bytes.byteLength, print: await printOf(bytes), bytes };
    },

    async save(thesisId, { bytes, ...file }) {
      const text = await readText(file.name, bytes.slice(0)); // bộ đọc PDF giữ luôn vùng nhớ nên đưa bản chép
      await shelf.put('files', keyOf(thesisId, file.id), new Blob([bytes]));
      if (text) await shelf.put('texts', keyOf(thesisId, file.id), text);
      return { ...file, words: text ? countWords(text) : null };
    },

    async file(thesisId, documentId) {
      const file = await shelf.get('files', keyOf(thesisId, documentId));
      if (!file) throw new UserError('File này không còn trong trình duyệt.');
      return file;
    },
    text: async (thesisId, documentId) => (await shelf.get('texts', keyOf(thesisId, documentId))) ?? '',

    /** Dùng khi mở bản sao. */
    async bringIn(thesisId, documentId, file, text) {
      await shelf.put('files', keyOf(thesisId, documentId), file);
      if (text) await shelf.put('texts', keyOf(thesisId, documentId), text);
    },

    /** Bỏ những file không còn trong danh sách. Chỉ gọi lúc mở app, nên trong buổi đó vẫn hoàn tác được. */
    async sweep(thesis) {
      const kept = new Set(thesis.documents.map((document) => keyOf(thesis.id, document.id)));
      for (const drawer of ['files', 'texts']) {
        const keys = await shelf.keys(drawer, `${thesis.id}/`);
        await Promise.all(keys.filter((key) => !kept.has(key)).map((key) => shelf.remove(drawer, key)));
      }
    },
  };
}
