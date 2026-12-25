/** Các loại khối trong tháp. `sessions` là số buổi gợi ý khi thêm khối mới. */
export const KINDS = {
  idea: { name: 'Lý do và nền tảng', hint: 'Tài liệu đọc trước, chỗ người khác chưa làm', sessions: 4 },
  data: { name: 'Dữ liệu', hint: 'Số liệu, nhãn, phiếu đã thu', sessions: 6 },
  people: { name: 'Người tham gia', hint: 'Người dùng thử, người trả lời khảo sát', sessions: 4 },
  system: { name: 'Phần mềm và máy móc', hint: 'Ứng dụng, công nghệ, máy chạy thử', sessions: 8 },
  method: { name: 'Cách làm', hint: 'Mô hình, thuật toán, quy trình', sessions: 6 },
  measure: { name: 'Cách đo', hint: 'Thước đo, phiếu hỏi, kịch bản kiểm thử', sessions: 3 },
  result: { name: 'Kết quả', hint: 'Con số hoặc điều quan sát được', sessions: 6 },
  claim: { name: 'Kết luận', hint: 'Điều bạn muốn hội đồng tin', sessions: 4 },
  thesis: { name: 'Quyển khóa luận', hint: 'Đỉnh tháp', sessions: 17 },
};
