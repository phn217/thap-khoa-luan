/** Hôm nay có nên nhắc không, và nhắc câu gì. */
import { nagLine } from './mentor.js';
import { isOff } from './rhythm.js';

const DAYS_BEFORE_DEADLINE = [14, 7, 3, 1]; // những ngày luôn nhắc, dù đang làm đều

/** @returns lời nhắc, hoặc null nếu hôm nay nên để yên */
export function reminderFor(thesis, summary, { voice, remindAfter }) {
  const { today, rhythm, nextDeadline, steps } = summary;
  if (!nextDeadline || isOff(thesis, today)) return null;
  const near = DAYS_BEFORE_DEADLINE.includes(nextDeadline.daysLeft);
  const lazy = rhythm.idle >= remindAfter && steps.length > 0;
  return near || lazy ? nagLine(summary, voice) : null;
}
