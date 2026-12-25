/** Kiểm tra dữ liệu người dùng gửi lên. Sai thì báo bằng câu dễ hiểu. */
import { isDay } from './dates.js';
import { UserError } from './errors.js';

/** Một dòng chữ: gộp khoảng trắng, cắt bớt nếu quá dài. */
export const line = (value, most = 200) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, most);

/** Đoạn chữ nhiều dòng. */
export const paragraph = (value, most = 4000) => String(value ?? '').replace(/\r\n/g, '\n').trim().slice(0, most);

export function required(value, what, most) {
  const text = line(value, most);
  if (!text) throw new UserError(`Bạn chưa điền ${what}.`);
  return text;
}

export function numberIn(value, low, high, what) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < low || number > high) {
    throw new UserError(`${what} phải là số từ ${low} tới ${high}.`);
  }
  return number;
}

export function day(value, what) {
  if (!isDay(value)) throw new UserError(`${what} chưa đúng dạng ngày.`);
  return value;
}

export function find(list, id, what) {
  const item = list.find((each) => each.id === id);
  if (!item) throw new UserError(`Không tìm thấy ${what}. Có thể nó vừa bị xóa, bạn tải lại trang thử.`);
  return item;
}

/** Ba mốc phải theo đúng thứ tự: đề cương, nộp quyển, bảo vệ. */
export function milestones({ proposal, submit, defense } = {}) {
  const dates = {
    proposal: proposal ? day(proposal, 'Ngày nộp đề cương') : null,
    submit: day(submit, 'Ngày nộp quyển'),
    defense: defense ? day(defense, 'Ngày bảo vệ') : null,
  };
  if (dates.proposal && dates.proposal > dates.submit) throw new UserError('Ngày nộp đề cương phải trước ngày nộp quyển.');
  if (dates.defense && dates.defense < dates.submit) throw new UserError('Ngày bảo vệ phải sau ngày nộp quyển.');
  return dates;
}
