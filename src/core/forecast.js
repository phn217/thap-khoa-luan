/**
 * Khả năng nộp kịp: chạy thử vài nghìn học kỳ có thể xảy ra rồi đếm bao nhiêu lần kịp.
 * Mỗi việc có thể nhanh hoặc chậm hơn dự tính, nhịp làm có thể lên xuống, và có khi bị ốm.
 */
import { addDays, daysInRange } from './dates.js';
import { isOff } from './rhythm.js';
import { progressOf } from './strength.js';

const RUNS = 3000;
const FAST = 0.7; // việc trôi chảy nhất mất 0,7 lần dự tính
const SLOW = 1.8; // việc trục trặc nhất mất 1,8 lần

/**
 * Xúc xắc có tên: cùng một chỗ luôn ra cùng một số.
 * Nhờ vậy khi đổi một điều (nghỉ thêm, xong một khối) thì mọi thứ khác giữ nguyên để so cho đúng.
 */
const mix = (hash, value) => {
  let h = Math.imul(hash ^ ((value + 0x9e3779b9) | 0), 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  return h ^ (h >>> 16);
};
const nameToNumber = (name) => [...name].reduce((hash, letter) => mix(hash, letter.codePointAt(0)), 7);
const dice = (run, name) => (mix(mix(7, run), name) >>> 0) / 4294967296;
const PACE = nameToNumber('nhịp');
const SICK = nameToNumber('ốm');
const SICK_DAYS = nameToNumber('ốm mấy ngày');

/** Số buổi thật của một việc: thường gần dự tính, đôi khi nhanh hơn, hay chậm hơn. */
function sessionsNeeded(expected, luck) {
  const low = expected * FAST;
  const high = expected * SLOW;
  const turn = (expected - low) / (high - low);
  return luck < turn
    ? low + Math.sqrt(luck * (high - low) * (expected - low))
    : high - Math.sqrt((1 - luck) * (high - low) * (high - expected));
}

/** Số ngày còn lại tới hạn nộp, đã trừ ngày nghỉ khai trước. */
const workingDaysLeft = (thesis, today) =>
  daysInRange(addDays(today, 1), thesis.dates.submit).filter((day) => !isOff(thesis, day)).length;

/**
 * Phần trăm học kỳ nộp kịp, nếu nghỉ thêm `rest` ngày nữa.
 * @returns null khi không có gì để tính: tháp chưa có khối nào, hoặc đã qua ngày nộp
 */
export function chanceOnTime(thesis, pace, today, rest = 0) {
  const empty = thesis.blocks.length === 1; // mới có đỉnh tháp
  if (empty || today > thesis.dates.submit) return null;
  const work = thesis.blocks
    .map((block) => ({ name: nameToNumber(block.id), sessions: block.sessions * (1 - progressOf(block)) }))
    .filter((item) => item.sessions > 0);
  if (work.length === 0) return 100;

  const daysLeft = workingDaysLeft(thesis, today) - rest;
  if (daysLeft <= 0) return 0;

  let onTime = 0;
  for (let run = 0; run < RUNS; run++) {
    const need = work.reduce((sum, item) => sum + sessionsNeeded(item.sessions, dice(run, item.name)), 0);
    const speed = pace * (0.75 + 0.5 * dice(run, PACE));
    const sick = dice(run, SICK) < 0.35 ? 4 + 8 * dice(run, SICK_DAYS) : 0;
    if (need / speed <= daysLeft - sick) onTime++;
  }
  return Math.min(99, Math.max(1, Math.round((100 * onTime) / RUNS)));
}

/** Mỗi tuần ít nhất mấy buổi thì khả năng kịp đạt `goal` phần trăm, hoặc null nếu làm cả tuần vẫn không đạt. */
export function sessionsForGoal(thesis, today, goal) {
  for (let perWeek = 1; perWeek <= 7; perWeek++) {
    if (chanceOnTime(thesis, perWeek / 7, today) >= goal) return perWeek;
  }
  return null;
}
