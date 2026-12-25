/** Biểu đồ 28 ngày: cột càng cao là hôm đó làm càng nhiều. Bấm vào một ngày để xem đã làm gì. */
import { shortDay } from '../../core/dates.js';
import { html } from '../lib/html.js';

const describe = ({ day, items, off }) =>
  `${shortDay(day)}: ${items.length ? items.map((item) => item.text).join('; ') : off ? 'nghỉ có lý do' : 'không có dấu vết'}`;

const LONG_GAP = 3; // trống từ chừng này ngày mới khoanh đỏ, nghỉ cuối tuần thì không sao

export function dayChart({ days, idle, last }, selected) {
  const since = days.filter((day) => day.day > last).length; // tính cả ngày nghỉ có lý do nằm giữa
  return html`
    <div class="days">
      ${days.map((day) => html`<button type="button" class="${day.off && 'off'}" style="--units:${day.units}" data-click="day.pick" data-day="${day.day}"
        data-key="day-${day.day}" aria-pressed="${String(day.day === selected)}" aria-label="${describe(day)}" title="${describe(day)}"><i></i></button>`)}
      ${idle >= LONG_GAP && html`<span class="idle" style="--share:${(since / days.length) * 100}%"><b>${idle} ngày${since > 5 && ' trống'}</b></span>`}
    </div>
    <p class="axis">${[0, 7, 14, 21, 27].map((i) => html`<span>${shortDay(days[i].day)}</span>`)}</p>`;
}
