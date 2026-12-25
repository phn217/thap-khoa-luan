/** Nhịp làm việc: những ngày nào có làm, đã trống bao lâu, trung bình mỗi ngày làm được mấy phần buổi. */
import { addDays, daysBetween, daysInRange } from './dates.js';

const SPAN = 28; // nhìn lại bốn tuần
const ROUND = 25; // phút của một hiệp làm việc
const PLAN_WEIGHT = 14; // nhịp dự định nặng bằng hai tuần dữ liệu thật
const MOST = 7;

export const isOff = (thesis, day) => thesis.daysOff.some((off) => off.from <= day && day <= off.to);

/** Gom mọi dấu vết về một dạng: ngày nào, việc gì, nặng bao nhiêu. */
function marksOf(thesis, traces) {
  return [
    ...thesis.log.map((entry) => ({
      day: entry.day,
      text: entry.text,
      units: Math.max(1, entry.minutes / ROUND),
      source: entry.source,
      entryId: entry.id,
      minutes: entry.minutes,
    })),
    ...thesis.practice.map((result) => ({
      day: result.day,
      text: `${result.passed ? 'Trả lời được' : 'Trượt'} một câu cô hỏi`,
      units: 0.5,
      source: 'practice',
    })),
    ...traces,
  ];
}

/**
 * @param traces dấu vết đọc từ máy (Git, Word): [{ day, text, units, source }]
 */
export function rhythmOf(thesis, traces, today) {
  const marks = marksOf(thesis, traces).filter((mark) => mark.day <= today);
  const days = daysInRange(addDays(today, 1 - SPAN), today).map((day) => {
    const items = marks.filter((mark) => mark.day === day);
    const units = items.reduce((sum, mark) => sum + mark.units, 0);
    return { day, items, units: Math.min(MOST, units), off: isOff(thesis, day) };
  });

  const known = [thesis.createdOn, ...marks.map((mark) => mark.day)].sort();
  const last = known.at(-1);
  const active = days.filter((day) => day.units > 0).length;
  const seen = Math.min(SPAN, daysBetween(known[0], today) + 1);
  const planned = thesis.daysPerWeek / 7;

  return {
    days,
    active,
    last,
    idle: daysInRange(addDays(last, 1), today).filter((day) => !isOff(thesis, day)).length,
    pace: (active + planned * PLAN_WEIGHT) / (seen + PLAN_WEIGHT),
  };
}
