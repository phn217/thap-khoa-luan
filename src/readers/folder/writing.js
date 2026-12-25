/**
 * Theo dõi các file đang viết (Word, LaTeX, Markdown, PowerPoint) trong thư mục khóa luận.
 * Máy chỉ nhớ lần sửa cuối của mỗi file, nên app tự ghi lại mỗi lần thấy file đổi: hôm nào, thêm mấy chữ.
 */
import { dayOf } from '../../core/dates.js';
import { countWords } from '../../core/documents.js';
import { readText, typeOf } from '../text.js';

const WRITING = new Set(['docx', 'tex', 'md', 'pptx']);
const SKIP = /^(\.|~\$)|^(node_modules|venv|env|dist|build|target|__pycache__|site-packages)$/i;
const DEEPEST = 4;
const MOST_FILES = 300;
const MOST_BYTES = 60 * 1024 * 1024;
const KEEP_CHANGES = 400;
const WORDS_PER_UNIT = 250;

async function findWriting(folder, path = '', depth = 0, found = []) {
  for await (const [name, handle] of folder.entries()) {
    if (SKIP.test(name) || found.length >= MOST_FILES) continue;
    if (handle.kind === 'directory' && depth < DEEPEST) await findWriting(handle, `${path}${name}/`, depth + 1, found);
    if (handle.kind === 'file' && WRITING.has(typeOf(name))) found.push({ path: path + name, handle });
  }
  return found;
}

const signed = (count) => `${count >= 0 ? '+' : ''}${count.toLocaleString('vi-VN')} chữ`;

/**
 * @param seen những gì đã thấy ở lần xem trước: { files, changes }
 * @returns {{ seen: object, result: object | null }} sổ mới để cất lại, và phần tóm tắt
 */
export async function readWriting(folder, seen = { files: {}, changes: [] }) {
  const files = {};
  const changes = [...seen.changes];
  for (const { path, handle } of await findWriting(folder)) {
    const file = await handle.getFile().catch(() => null);
    if (!file || file.size > MOST_BYTES) continue;
    const before = seen.files[path];
    if (before?.changedAt === file.lastModified) {
      files[path] = before;
      continue;
    }
    const words = countWords(await readText(file.name, await file.arrayBuffer()));
    files[path] = { changedAt: file.lastModified, words };
    changes.push({ day: dayOf(new Date(file.lastModified)), name: file.name, added: before ? words - before.words : null });
  }
  const kept = { files, changes: changes.slice(-KEEP_CHANGES) };
  const all = Object.values(files);
  if (all.length === 0) return { seen: kept, result: null };
  return {
    seen: kept,
    result: {
      traces: kept.changes.map(({ day, name, added }) => ({
        day,
        text: added === null ? `Có sửa ${name}` : `${name}: ${signed(added)}`,
        units: Math.min(4, Math.max(1, Math.abs(added ?? 0) / WORDS_PER_UNIT)),
        source: 'writing',
      })),
      count: all.length,
      words: all.reduce((sum, file) => sum + file.words, 0),
      last: dayOf(new Date(Math.max(...all.map((file) => file.changedAt)))),
    },
  };
}
