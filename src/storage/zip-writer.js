/** Gói nhiều file thành một file zip. Không nén, vì Word và PDF vốn đã nén sẵn. */
const LOCAL = 0x04034b50;
const ENTRY = 0x02014b50;
const END = 0x06054b50;
const UTF8_NAMES = 0x0800; // báo tên file viết bằng UTF-8, để tên tiếng Việt không bị vỡ
const DAY_ONE = 0x0021; // ngày 1/1/1980, vì zip bắt buộc phải có ngày

const TABLE = Uint32Array.from({ length: 256 }, (_, i) => {
  let value = i;
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value;
});

function checksum(bytes) {
  let value = 0xffffffff;
  for (const byte of bytes) value = TABLE[(value ^ byte) & 0xff] ^ (value >>> 8);
  return (value ^ 0xffffffff) >>> 0;
}

/** Ghi các số vào một vùng nhớ, mỗi số kèm số byte của nó. */
function pack(...fields) {
  const view = new DataView(new ArrayBuffer(fields.reduce((sum, [size]) => sum + size, 0)));
  let at = 0;
  for (const [size, value] of fields) {
    if (size === 2) view.setUint16(at, value, true);
    else view.setUint32(at, value, true);
    at += size;
  }
  return new Uint8Array(view.buffer);
}

/** @param files [{ name, data }] trong đó data là chữ hoặc Blob */
export async function makeZip(files) {
  const encoder = new TextEncoder();
  const parts = [];
  const index = [];
  let at = 0;
  for (const { name, data } of files) {
    const title = encoder.encode(name);
    const bytes = typeof data === 'string' ? encoder.encode(data) : new Uint8Array(await data.arrayBuffer());
    const common = [[2, UTF8_NAMES], [2, 0], [2, 0], [2, DAY_ONE], [4, checksum(bytes)], [4, bytes.length], [4, bytes.length], [2, title.length], [2, 0]];
    const local = pack([4, LOCAL], [2, 20], ...common);
    index.push(pack([4, ENTRY], [2, 20], [2, 20], ...common, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]), title);
    parts.push(local, title, typeof data === 'string' ? bytes : data);
    at += local.length + title.length + bytes.length;
  }
  const size = index.reduce((sum, part) => sum + part.length, 0);
  const end = pack([4, END], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, at], [2, 0]);
  return new Blob([...parts, ...index, end], { type: 'application/zip' });
}
