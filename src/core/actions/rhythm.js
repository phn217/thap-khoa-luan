/** Thao tác ở trang Nhịp làm: nhật ký và ngày nghỉ có lý do. */
import { day, find, numberIn, required } from '../check.js';
import { newId } from '../create.js';
import { UserError } from '../errors.js';
import { addLog } from './shared.js';

export const rhythmActions = {
  'log.add'(thesis, { text, minutes = 0, blockId = null, on, source = 'manual' }, today) {
    const when = on ? day(on, 'Ngày làm') : today;
    if (when > today) throw new UserError('Ngày này chưa tới, bạn chọn hôm nay hoặc ngày đã qua.');
    if (blockId) find(thesis.blocks, blockId, 'khối này');
    addLog(thesis, {
      day: when,
      blockId: blockId || null,
      minutes: numberIn(minutes, 0, 960, 'Số phút'),
      source: source === 'timer' ? 'timer' : 'manual',
      text: required(text, 'việc vừa làm', 200),
    });
  },

  'log.remove'(thesis, { entryId }) {
    find(thesis.log, entryId, 'dòng nhật ký này');
    thesis.log = thesis.log.filter((entry) => entry.id !== entryId);
  },

  'dayOff.add'(thesis, { from, to, reason }) {
    const start = day(from, 'Ngày bắt đầu nghỉ');
    const end = to ? day(to, 'Ngày nghỉ cuối') : start;
    if (end < start) throw new UserError('Ngày nghỉ cuối phải sau ngày bắt đầu.');
    thesis.daysOff.push({ id: newId(), from: start, to: end, reason: required(reason, 'lý do nghỉ', 80) });
    thesis.daysOff.sort((a, b) => a.from.localeCompare(b.from));
  },

  'dayOff.remove'(thesis, { id }) {
    find(thesis.daysOff, id, 'ngày nghỉ này');
    thesis.daysOff = thesis.daysOff.filter((off) => off.id !== id);
  },
};
