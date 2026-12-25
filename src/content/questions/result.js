/** Câu hỏi về kết quả thu được. */
export default [
  {
    id: 'result-1', kind: 'result', level: 1,
    ask: 'Nói {khoi} bằng một câu có con số cho cô nghe.',
    points: ['Gói trong một câu', 'Có con số kèm đơn vị', 'So với cái gì'],
    easy: '“Đi xe buýt nhanh hơn đi bộ 10 phút.” Có số, có mốc để so.',
    term: 'Kết quả chính của nghiên cứu.',
    council: 'Nói câu đó hai lần: lúc mở đầu và lúc kết thúc.',
  },
  {
    id: 'result-2', kind: 'result', level: 2,
    ask: 'Con số trong {khoi} là trung bình hay là lần tốt nhất?',
    points: ['Nói rõ là trung bình, trung vị hay tốt nhất', 'Đo bao nhiêu lần', 'Mức dao động'],
    easy: 'Khoe một cú ném trúng rổ mà không kể chín cú trượt.',
    term: 'Thống kê mô tả: trung bình, độ lệch chuẩn, số lần lặp.',
    council: 'Ghi “trung bình của mấy lần đo, lệch chuẩn bao nhiêu” ngay dưới bảng.',
  },
  {
    id: 'result-3', kind: 'result', level: 3,
    ask: 'Vì sao ra được kết quả đó? Do cách của em, hay do chuyện khác?',
    points: ['Nêu lý do em tin', 'Nêu một cách giải thích khác', 'Bằng chứng nghiêng về bên nào'],
    easy: 'Uống thuốc rồi hết cảm. Nhưng cảm nhẹ để yên một tuần cũng thường hết.',
    term: 'Biến gây nhiễu (confounder) và nhóm đối chứng.',
    council: 'Nói “có hai cách giải thích, em loại cách thứ hai vì…”.',
  },
  {
    id: 'result-4', kind: 'result', level: 4,
    ask: 'Trường hợp nào thì {khoi} sai hẳn? Cho cô xem một ca.',
    points: ['Đưa ít nhất một ca sai thật', 'Các ca sai giống nhau ở điểm nào', 'Điều đó cho biết giới hạn gì'],
    easy: 'Bác sĩ giỏi nhớ những ca khó hơn những ca dễ.',
    term: 'Phân tích lỗi (error analysis).',
    council: 'Dành một trang riêng cho ca sai. Hội đồng thường tin hơn khi em tự đưa ra.',
  },
  {
    id: 'result-5', kind: 'result', level: 5,
    ask: 'Giả sử con số này chỉ còn một nửa. Kết luận nào của em vẫn đúng?',
    points: ['Tách kết luận phụ thuộc và không phụ thuộc con số', 'Tới ngưỡng nào thì kết luận đổi chiều', 'Bình tĩnh, không cãi là số không thể sai'],
    easy: 'Đi thi tính dư 2 điểm thì lỡ sai một câu vẫn đậu. Tính vừa đủ thì không.',
    term: 'Phân tích độ nhạy của kết luận (sensitivity analysis).',
    council: 'Trả lời bằng ngưỡng: “Kể cả chỉ còn một nửa, cách của em vẫn hơn mốc cơ sở.” Không đúng thì nói là không.',
  },
];
