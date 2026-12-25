/**
 * Mọi thao tác sửa một khóa luận. Mỗi thao tác là một hàm có tên, xếp theo từng trang của app.
 * Muốn thêm chức năng thì thêm một hàm vào đúng file, rồi gọi act('tên', …) ở giao diện.
 */
import { UserError } from '../errors.js';
import { documentActions } from './documents.js';
import { practiceActions } from './practice.js';
import { readingActions } from './reading.js';
import { rhythmActions } from './rhythm.js';
import { thesisActions } from './thesis.js';
import { towerActions } from './tower.js';

const actions = { ...thesisActions, ...towerActions, ...rhythmActions, ...documentActions, ...readingActions, ...practiceActions };

/**
 * Làm một thao tác trên bản sao của khóa luận.
 * @returns {{ thesis: object, result: object }} bản mới và thông tin kèm theo
 */
export function applyAction(thesis, type, payload, today) {
  if (!Object.hasOwn(actions, type)) throw new UserError('Không có thao tác này.');
  const draft = structuredClone(thesis);
  const result = actions[type](draft, payload ?? {}, today) ?? {};
  return { thesis: draft, result };
}
