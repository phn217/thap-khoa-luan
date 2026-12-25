/** Kho IndexedDB của trình duyệt, gói lại thành vài hàm đơn giản. Mỗi ngăn giữ một loại dữ liệu. */
import { UserError } from '../core/errors.js';

const NAME = 'thap-khoa-luan';
/** theses: khóa luận. files, texts: file đã tải lên và phần chữ. history: bản lưu mỗi ngày. folders: thư mục đang theo dõi. */
const DRAWERS = ['theses', 'files', 'texts', 'history', 'folders', 'settings'];

const NOT_ALLOWED = 'Trình duyệt không cho app lưu dữ liệu. Nếu đang mở cửa sổ ẩn danh thì bạn mở lại bằng cửa sổ thường.';
const FULL = 'Trình duyệt hết chỗ chứa. Bạn lưu một bản sao về máy, xóa bớt tài liệu cũ rồi thử lại.';

const explain = (error) => new UserError(error?.name === 'QuotaExceededError' ? FULL : NOT_ALLOWED);

export function openShelf() {
  let opening = null;

  const open = () =>
    (opening ??= new Promise((resolve, reject) => {
      const request = indexedDB.open(NAME, 1);
      request.onupgradeneeded = () => DRAWERS.forEach((drawer) => request.result.createObjectStore(drawer));
      request.onsuccess = () => {
        request.result.onclose = () => (opening = null); // trình duyệt tự đóng kho thì lần sau mở lại
        resolve(request.result);
      };
      request.onerror = () => {
        opening = null;
        reject(explain(request.error));
      };
    }));

  /** @param work nhận ngăn, hàm trả kết quả và hàm bỏ dở */
  async function use(drawer, mode, work) {
    const database = await open();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(drawer, mode);
      let result;
      let trouble = null;
      transaction.oncomplete = () => resolve(result);
      transaction.onabort = () => reject(trouble ?? explain(transaction.error));
      const done = (value) => (result = value);
      const giveUp = (error) => {
        trouble = error;
        transaction.abort();
      };
      work(transaction.objectStore(drawer), done, giveUp);
    });
  }

  const answer = (request, done) => (request.onsuccess = () => done(request.result));
  const startingWith = (prefix) => IDBKeyRange.bound(prefix, `${prefix}\uffff`);

  return {
    get: (drawer, key) => use(drawer, 'readonly', (store, done) => answer(store.get(key), done)),
    all: (drawer) => use(drawer, 'readonly', (store, done) => answer(store.getAll(), done)),
    keys: (drawer, prefix) => use(drawer, 'readonly', (store, done) => answer(store.getAllKeys(startingWith(prefix)), done)),
    put: (drawer, key, value) => use(drawer, 'readwrite', (store) => store.put(value, key)),
    remove: (drawer, key) => use(drawer, 'readwrite', (store) => store.delete(key)),
    removeAll: (drawer, prefix) => use(drawer, 'readwrite', (store) => store.delete(startingWith(prefix))),
    /** Đọc, sửa rồi ghi lại trong cùng một lượt, nên mở hai thẻ cũng không đè lên nhau. */
    change: (drawer, key, edit) =>
      use(drawer, 'readwrite', (store, done, giveUp) =>
        answer(store.get(key), (before) => {
          try {
            const after = edit(before);
            store.put(after, key);
            done(after);
          } catch (error) {
            giveUp(error);
          }
        }),
      ),
  };
}
