/** Lỗi do người dùng nhập. Câu chữ bên trong được hiện thẳng lên màn hình. */
export class UserError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UserError';
  }
}
