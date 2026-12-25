/** Ô điểm chung: trước ngày nộp là khả năng nộp kịp, nộp rồi thì đếm ngược tới mốc sau. */
import { shortDay } from '../../core/dates.js';

export function commonGrade({ summary, thesis }) {
  const { chance, nextDeadline } = summary;
  if (chance !== null) return { value: `${chance}%`, label: `khả năng nộp kịp ${shortDay(thesis.dates.submit)}` };
  if (thesis.blocks.length === 1) return { value: 'Chưa', label: 'có khối nào để tính' };
  if (nextDeadline) return { value: nextDeadline.daysLeft, label: `ngày nữa là ${nextDeadline.name.toLowerCase()}` };
  return { value: 'Xong', label: 'mọi mốc đã qua' };
}
