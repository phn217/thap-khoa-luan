/** Cài đặt chung cho cả app: đang mở khóa luận nào, giọng nhắc, có cho AI tự đọc không. */
import { VOICES } from '../content/voices.js';
import { numberIn } from '../core/check.js';
import { isDay } from '../core/dates.js';
import { UserError } from '../core/errors.js';

const DEFAULTS = {
  currentId: null,
  voice: 'thang',
  remindAfter: 3, // nghỉ mấy ngày thì nhắc
  remindAt: '19:30',
  autoRead: true, // tải tài liệu lên là cô đọc luôn
  savedOn: null, // lần cuối lưu bản sao về máy
};

const CHECKS = {
  currentId: (value) => value ?? null,
  voice(value) {
    if (!Object.hasOwn(VOICES, value)) throw new UserError('Chưa có giọng nhắc này.');
    return value;
  },
  remindAfter: (value) => Math.round(numberIn(value, 1, 14, 'Số ngày')),
  remindAt(value) {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw new UserError('Giờ nhắc chưa đúng, ví dụ 19:30.');
    return value;
  },
  autoRead: Boolean,
  savedOn: (value) => (isDay(value) ? value : null),
};

export function createSettings(shelf) {
  const complete = (saved) => ({ ...DEFAULTS, ...saved });
  return {
    read: async () => complete(await shelf.get('settings', 'app')),
    change: (changes) =>
      shelf.change('settings', 'app', (saved) => {
        const next = complete(saved);
        for (const [key, value] of Object.entries(changes)) if (Object.hasOwn(CHECKS, key)) next[key] = CHECKS[key](value);
        return next;
      }),
  };
}
