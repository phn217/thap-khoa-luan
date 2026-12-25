import { deflateRawSync } from 'node:zlib';
import { newBlock, newThesis } from '../src/core/create.js';

export const TODAY = '2026-12-25';

/** Tháp nhỏ dùng chung: hai khối nền, hai cách làm, một kết quả, một kết luận. */
export function smallThesis(changes = {}) {
  const block = (id, kind, needs = [], rest = {}) => newBlock({ id, name: `Khối ${id}`, kind, needs, sessions: 4, ...rest });
  return {
    ...newThesis({
      title: 'Đề tài thử',
      today: '2026-11-01',
      dates: { proposal: '2027-01-15', submit: '2027-06-01', defense: '2027-06-15' },
      blocks: [
        block('data', 'data'),
        block('people', 'people'),
        block('model', 'method', ['data']),
        block('survey', 'measure', ['people']),
        block('score', 'result', ['model']),
        block('better', 'claim', ['score', 'survey']),
      ],
    }),
    ...changes,
  };
}

/** Số ngẫu nhiên lặp lại được, để kiểm thử hôm nay và ngày mai cho cùng kết quả. */
export function seeded(seed) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** Kho trong bộ nhớ, cùng cách dùng với storage/shelf.js, để thử phần lưu trữ mà không cần trình duyệt. */
export function memoryShelf() {
  const drawers = new Map();
  const drawer = (name) => drawers.get(name) ?? drawers.set(name, new Map()).get(name);
  const copy = (value) => (value instanceof Blob || value === undefined ? value : structuredClone(value));
  const keys = (name, prefix) => [...drawer(name).keys()].filter((key) => key.startsWith(prefix)).sort();
  return {
    get: async (name, key) => copy(drawer(name).get(key)),
    all: async (name) => [...drawer(name).values()].map(copy),
    keys: async (name, prefix) => keys(name, prefix),
    put: async (name, key, value) => void drawer(name).set(key, copy(value)),
    remove: async (name, key) => void drawer(name).delete(key),
    removeAll: async (name, prefix) => keys(name, prefix).forEach((key) => drawer(name).delete(key)),
    async change(name, key, edit) {
      const after = edit(copy(drawer(name).get(key)));
      drawer(name).set(key, copy(after));
      return after;
    },
  };
}

/** Tạo một file Word tối giản từ các đoạn chữ, đủ để thử phần đọc file. */
export function makeDocx(paragraphs) {
  const body = paragraphs.map((text) => `<w:p><w:r><w:t>${text}</w:t></w:r></w:p>`).join('');
  return makeZip({ '[Content_Types].xml': '<Types/>', 'word/document.xml': `<w:document><w:body>${body}</w:body></w:document>` });
}

/** Tạo một file PDF tối giản, mỗi phần tử là chữ (không dấu) của một trang. */
export function makePdf(pages) {
  const streams = pages.map((text) => `BT /F1 12 Tf 72 720 Td (${text}) Tj ET`);
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${pages.map((_, i) => `${4 + i * 2} 0 R`).join(' ')}] /Count ${pages.length} >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    ...streams.flatMap((stream, i) => [
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + i * 2} 0 R >>`,
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    ]),
  ];
  let file = '%PDF-1.4\n';
  const starts = objects.map((object, i) => {
    const at = file.length;
    file += `${i + 1} 0 obj\n${object}\nendobj\n`;
    return at;
  });
  const table = file.length;
  file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${starts.map((at) => `${String(at).padStart(10, '0')} 00000 n \n`).join('')}`;
  return Buffer.from(`${file}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF\n`, 'latin1');
}

export function makeZip(files) {
  const parts = [];
  const index = [];
  let at = 0;
  for (const [name, text] of Object.entries(files)) {
    const title = Buffer.from(name);
    const data = deflateRawSync(Buffer.from(text));
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt16LE(title.length, 26);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(8, 10);
    entry.writeUInt32LE(data.length, 20);
    entry.writeUInt16LE(title.length, 28);
    entry.writeUInt32LE(at, 42);
    parts.push(local, title, data);
    index.push(entry, title);
    at += 30 + title.length + data.length;
  }
  const directory = Buffer.concat(index);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, directory, end]);
}
