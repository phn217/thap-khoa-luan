/** Câu hỏi về người dùng thử và người trả lời khảo sát. */
export default [
  {
    id: 'people-1', kind: 'people', level: 1,
    ask: '{khoi} là những ai? Em tìm họ bằng cách nào?',
    points: ['Số người và đặc điểm chính', 'Mời qua kênh nào', 'Ai không được chọn, vì sao'],
    easy: 'Mời người ăn thử món mới thì phải nói rõ đã mời ai: bạn thân hay khách lạ.',
    term: 'Mô tả đối tượng tham gia và cách chọn mẫu.',
    council: 'Một bảng nhỏ: số người, năm học, ngành, cách mời.',
  },
  {
    id: 'people-2', kind: 'people', level: 2,
    ask: 'Chọn mẫu thuận tiện là gì? Em có đang làm vậy không?',
    points: ['Là chọn những người dễ gặp nhất', 'Nói thật mình dùng cách nào', 'Hệ quả: khó suy ra cho tất cả mọi người'],
    easy: 'Hỏi bạn cùng phòng vì tiện. Nhanh thật, nhưng cả phòng có khi giống nhau quá.',
    term: 'Convenience sampling. Ngược lại là chọn ngẫu nhiên: ai trong nhóm cũng có cơ hội được chọn.',
    council: 'Nhận là mẫu thuận tiện nếu đúng vậy, rồi giới hạn kết luận trong nhóm đã hỏi.',
  },
  {
    id: 'people-3', kind: 'people', level: 3,
    ask: 'Vì sao chọn nhóm này mà không chọn nhóm khác?',
    points: ['Họ đúng là người gặp vấn đề', 'Gặp được họ trong thời gian làm khóa luận', 'Đã cân nhắc nhóm khác'],
    easy: 'Làm giày chạy bộ thì để người chạy bộ mang thử, đừng nhờ người ngồi văn phòng.',
    term: 'Sự phù hợp giữa đối tượng tham gia và câu hỏi nghiên cứu.',
    council: 'Bắt đầu bằng “vấn đề này xảy ra với…”, rồi nói vì sao nhóm em chọn đúng là những người đó.',
  },
  {
    id: 'people-4', kind: 'people', level: 4,
    ask: 'Họ biết đang giúp em làm khóa luận. Làm sao biết họ trả lời thật?',
    points: ['Câu hỏi không gợi ý đáp án', 'Ẩn danh, nói rõ không có đúng sai', 'Có quan sát việc họ làm, không chỉ hỏi ý kiến'],
    easy: 'Mẹ hỏi cơm ngon không, ít ai dám nói dở.',
    term: 'Thiên lệch mong muốn xã hội (social desirability bias). Đo hành vi thật thường đáng tin hơn hỏi cảm nhận.',
    council: 'Nêu hai việc đã làm để giảm, rồi đưa một số đo hành vi như thời gian hoàn thành.',
  },
  {
    id: 'people-5', kind: 'people', level: 5,
    ask: 'Có ai bỏ giữa chừng không? Nếu người chê đều đã bỏ đi thì điểm hài lòng của em nói lên điều gì?',
    points: ['Báo số người bắt đầu và số người làm hết', 'So người bỏ với người ở lại', 'Nói lại kết luận cho thận trọng'],
    easy: 'Quán hỏi khách quen có thích quán không. Người không thích đã không quay lại để mà trả lời.',
    term: 'Thiên lệch sống sót và hao hụt mẫu (attrition).',
    council: 'Đưa số người ở từng bước. Đừng đợi hội đồng cộng trừ rồi mới giải thích.',
  },
];
