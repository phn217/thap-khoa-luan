/**
 * Ngày viết dạng chữ 'YYYY-MM-DD' theo giờ máy.
 * Dùng chữ thay cho Date để lưu thẳng vào JSON và không bị lệch múi giờ.
 */
const DAY = 86_400_000;
const toTime = (day) => Date.parse(`${day}T00:00:00Z`);
const fromTime = (time) => new Date(time).toISOString().slice(0, 10);
const pad = (number) => String(number).padStart(2, '0');

export const dayOf = (date = new Date()) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const isDay = (value) =>
  typeof value === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(toTime(value)) &&
  fromTime(toTime(value)) === value;

export const addDays = (day, count) => fromTime(toTime(day) + count * DAY);
export const daysBetween = (from, to) => Math.round((toTime(to) - toTime(from)) / DAY);

/** Mọi ngày từ `from` tới `to`, tính cả hai đầu. */
export const daysInRange = (from, to) =>
  Array.from({ length: Math.max(0, daysBetween(from, to) + 1) }, (_, i) => addDays(from, i));

/** '2027-02-06' thành '6/2'. */
export const shortDay = (day) => `${Number(day.slice(8))}/${Number(day.slice(5, 7))}`;
