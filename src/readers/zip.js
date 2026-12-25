/** Đọc file zip. File Word, PowerPoint, Excel thật ra là file zip chứa các trang XML. */
const END_MARK = 0x06054b50;
const ENTRY_MARK = 0x02014b50;
const DEFLATED = 8;
const MOST_INFLATED = 80 * 1024 * 1024; // chặn file nén cố tình phình to

async function inflate(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const parts = [];
  let size = 0;
  for (const reader = stream.getReader(); ; ) {
    const { done, value } = await reader.read();
    if (done) return new Blob(parts);
    size += value.length;
    if (size > MOST_INFLATED) throw new Error('File nén phình quá lớn');
    parts.push(value);
  }
}

/**
 * @param buffer ArrayBuffer của cả file zip
 * @returns {Map<string, () => Promise<Blob>>} tên file bên trong → hàm lấy nội dung
 */
export function openZip(buffer) {
  const view = new DataView(buffer);
  let end = buffer.byteLength - 22;
  while (end >= 0 && view.getUint32(end, true) !== END_MARK) end--;
  if (end < 0) throw new Error('Không phải file zip');

  const entries = new Map();
  let at = view.getUint32(end + 16, true);
  for (let left = view.getUint16(end + 10, true); left > 0 && view.getUint32(at, true) === ENTRY_MARK; left--) {
    const method = view.getUint16(at + 10, true);
    const size = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const extraLength = view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
    const start = view.getUint32(at + 42, true);
    const name = new TextDecoder().decode(new Uint8Array(buffer, at + 46, nameLength));
    entries.set(name, async () => {
      const from = start + 30 + view.getUint16(start + 26, true) + view.getUint16(start + 28, true);
      const raw = new Uint8Array(buffer, from, size);
      return method === DEFLATED ? inflate(raw) : new Blob([raw]);
    });
    at += 46 + nameLength + extraLength;
  }
  return entries;
}
