/** Gom mọi con số cần cho màn hình và cho lời nhắc vào một chỗ, để hai nơi luôn nói giống nhau. */
import { daysBetween } from './dates.js';
import { chanceOnTime } from './forecast.js';
import { findings } from './reading.js';
import { rhythmOf } from './rhythm.js';
import { crackedIds, hasProof, nextSteps, progressOf } from './strength.js';
import { towerOf } from './tower.js';

const MILESTONES = [
  ['proposal', 'Nộp đề cương'],
  ['submit', 'Nộp quyển'],
  ['defense', 'Bảo vệ'],
];

export function summarize(thesis, traces, today) {
  const blocks = towerOf(thesis);
  const rhythm = rhythmOf(thesis, traces, today);
  const { hasCount, lackCount } = findings(blocks);
  const deadlines = MILESTONES.filter(([key]) => thesis.dates[key]).map(([key, name]) => ({
    key,
    name,
    day: thesis.dates[key],
    daysLeft: daysBetween(today, thesis.dates[key]),
  }));
  return {
    today,
    blocks,
    rhythm,
    deadlines,
    nextDeadline: deadlines.find((deadline) => deadline.daysLeft >= 0) ?? null,
    cracks: crackedIds(thesis),
    steps: nextSteps(thesis, blocks),
    hasCount,
    lackCount,
    unproven: blocks.filter((block) => progressOf(block) === 1 && !hasProof(thesis, block)),
    chance: chanceOnTime(thesis, rhythm.pace, today),
    chanceAfter: (rest) => chanceOnTime(thesis, rhythm.pace, today, rest),
  };
}
