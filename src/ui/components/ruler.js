/** Cây thước gỗ từ hôm nay tới ngày cuối cùng, mỗi vạch là một tuần. */
import { daysBetween, shortDay } from '../../core/dates.js';
import { html } from '../lib/html.js';

const LONG_BREAK = 4; // nghỉ từ chừng này ngày mới đáng ghi lên thước
const LANES = [{ side: 'above', row: 0 }, { side: 'below', row: 0 }, { side: 'above', row: 1 }, { side: 'below', row: 1 }];

/** Đặt từng nhãn vào hàng đầu tiên còn trống, để hai mốc gần nhau không đè chữ. */
function arrange(marks, share) {
  const taken = LANES.map(() => []);
  return marks.map((mark) => {
    const flip = mark.at > 100 - share;
    const [from, to] = flip ? [mark.at - share, mark.at] : [mark.at, mark.at + share];
    const lane = Math.max(0, taken.findIndex((spans) => spans.every(([a, b]) => to <= a || b <= from)));
    taken[lane].push([from, to]);
    return { ...mark, ...LANES[lane], flip };
  });
}

export function ruler({ deadlines, today }, daysOff) {
  const ahead = deadlines.filter((deadline) => deadline.daysLeft >= 0);
  if (ahead.length === 0) return html`<p>Các mốc đã qua hết. Muốn thêm mốc mới thì bấm vào tên đề tài ở đầu trang.</p>`;
  const total = Math.max(7, ahead.at(-1).daysLeft);
  const breaks = daysOff
    .filter((off) => off.to >= today && daysBetween(off.from, off.to) + 1 >= LONG_BREAK)
    .map((off) => ({ name: off.reason, day: off.from, daysLeft: Math.max(0, daysBetween(today, off.from)) }));
  const marks = [...ahead, ...breaks]
    .filter((mark) => mark.daysLeft <= total)
    .sort((a, b) => a.daysLeft - b.daysLeft)
    .map((mark) => ({ ...mark, at: (mark.daysLeft / total) * 100 }));

  const share = innerWidth < 560 ? 38 : 20;
  const placed = arrange(marks, share);
  const tall = (side) => placed.some((mark) => mark.side === side && mark.row === 1);
  return html`<div class="ruler ${tall('above') && 'tall-above'} ${tall('below') && 'tall-below'}" style="--week:${(7 / total) * 100}%">
    <em>Mỗi vạch là một tuần, tính từ hôm nay</em>
    ${placed.map(({ name, day, daysLeft, at, side, row, flip }) => html`<span class="${side} ${flip && 'flip'}" style="--at:${at}%;--row:${row}"><b>${name}</b><br>${shortDay(day)}, còn ${daysLeft} ngày</span>`)}
  </div>`;
}
