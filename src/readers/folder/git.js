/** Đọc sổ ghi của Git trong thư mục đang làm để biết ngày nào có commit trên máy này. */
import { addDays, dayOf } from '../../core/dates.js';

const MOST_UNITS = 4;
/** Mỗi dòng: mã cũ, mã mới, tên <email>, giây, múi giờ, rồi tab và việc đã làm. */
const ROW = /> (\d+) [+-]\d{4}\tcommit(?: \(initial\))?: (.*)$/;

/** @returns {{ traces: object[], days: number, last: string | null } | null} null nếu thư mục không dùng Git */
export async function readGit(folder, today, lookBack) {
  let rows;
  try {
    const git = await folder.getDirectoryHandle('.git');
    const logs = await git.getDirectoryHandle('logs');
    rows = (await (await (await logs.getFileHandle('HEAD')).getFile()).text()).split('\n');
  } catch {
    return null;
  }
  const since = addDays(today, -lookBack);
  const commits = rows
    .map((row) => row.match(ROW))
    .filter(Boolean)
    .map(([, seconds, subject]) => ({ day: dayOf(new Date(seconds * 1000)), subject }))
    .filter(({ day }) => day >= since && day <= today);
  const byDay = Map.groupBy(commits, ({ day }) => day);
  const traces = [...byDay].map(([day, list]) => ({
    day,
    text: list.length === 1 ? `Commit: ${list[0].subject}` : `${list.length} commit, gần nhất: ${list.at(-1).subject}`,
    units: Math.min(MOST_UNITS, list.length),
    source: 'git',
  }));
  return { traces, days: byDay.size, last: [...byDay.keys()].sort().at(-1) ?? null };
}
