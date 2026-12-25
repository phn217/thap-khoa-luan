/** Viết số, dung lượng, thời gian theo kiểu người Việt đọc. */
import { daysBetween, shortDay } from '../../core/dates.js';

export const number = (value, digits = 0) => value.toLocaleString('vi-VN', { maximumFractionDigits: digits });
export const percent = (part) => `${Math.round(part * 100)}%`;

export const fileSize = (bytes) =>
  bytes < 1024 * 1024 ? `${number(Math.max(1, bytes / 1024))} KB` : `${number(bytes / 1024 / 1024, 1)} MB`;

export function duration(minutes) {
  const hours = Math.floor(minutes / 60);
  const rest = Math.round(minutes % 60);
  return [hours && `${hours} giờ`, (rest || !hours) && `${rest} phút`].filter(Boolean).join(' ');
}

export function dayName(day, today) {
  const ago = daysBetween(day, today);
  if (ago === 0) return 'Hôm nay';
  if (ago === 1) return 'Hôm qua';
  return shortDay(day);
}

/** Cắt đồng hồ thành 'phút:giây'. */
export const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** Ngày kèm năm, dùng khi mốc có thể rơi sang năm khác. */
export const longDay = (day) => `${shortDay(day)}/${day.slice(0, 4)}`;
