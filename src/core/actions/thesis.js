/** Thông tin chung của đề tài: tên, các mốc, thư mục đang viết. */
import { line, milestones, numberIn, required } from '../check.js';

export const thesisActions = {
  'thesis.edit'(thesis, { title, dates, daysPerWeek }) {
    thesis.title = required(title, 'tên đề tài', 160);
    thesis.dates = milestones(dates);
    thesis.daysPerWeek = numberIn(daysPerWeek, 1, 7, 'Số buổi mỗi tuần');
  },

  'thesis.watch'(thesis, { folder }) {
    thesis.watchFolder = line(folder, 400).replace(/^"(.*)"$/, '$1');
  },
};
