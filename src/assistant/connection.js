/** Nhớ khóa AI trong trình duyệt này. Khóa không nằm trong bản sao dữ liệu và không gửi đi đâu ngoài Google. */
const PLACE = 'thap-khoa-luan-ai';

export function savedConnection(storage = localStorage) {
  try {
    const { key, models } = JSON.parse(storage.getItem(PLACE)) ?? {};
    return key && models?.length ? { key, models } : null;
  } catch {
    return null;
  }
}

export const saveConnection = ({ key, models }, storage = localStorage) => storage.setItem(PLACE, JSON.stringify({ key, models }));
export const forgetConnection = (storage = localStorage) => storage.removeItem(PLACE);
