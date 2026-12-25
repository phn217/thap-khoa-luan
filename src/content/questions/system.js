/** Câu hỏi về phần mềm, công nghệ và máy móc. */
export default [
  {
    id: 'system-1', kind: 'system', level: 1,
    ask: '{khoi} chạy thế nào? Kể một lượt từ lúc bắt đầu tới lúc ra kết quả.',
    points: ['Đi hết một lượt, không nhảy cóc', 'Phần nào chạy ở máy người dùng, phần nào ở nơi khác', 'Dữ liệu được lưu ở đâu'],
    easy: 'Như kể chuyện gọi món: khách nói, phục vụ ghi, bếp nấu, món ra bàn.',
    term: 'Luồng xử lý. Thường vẽ bằng sơ đồ tuần tự (sequence diagram).',
    council: 'Vừa chỉ sơ đồ vừa kể một ví dụ có người dùng thật, dữ liệu thật.',
  },
  {
    id: 'system-2', kind: 'system', level: 2,
    ask: 'Trong {khoi}, phần nào em tự làm, phần nào dùng của người khác?',
    points: ['Kể tên thư viện và dịch vụ chính', 'Chỉ rõ phần mình viết', 'Giấy phép có cho dùng như vậy không'],
    easy: 'Làm bánh mua bột có sẵn thì không sao, nhưng phải nói rõ nhân nào là mình làm.',
    term: 'Thành phần của bên thứ ba và đóng góp riêng của tác giả.',
    council: 'Một sơ đồ hai màu: màu đậm là em viết, màu nhạt là có sẵn.',
  },
  {
    id: 'system-3', kind: 'system', level: 3,
    ask: 'Vì sao chọn {khoi}? Nếu chọn thứ đơn giản hơn thì mất gì?',
    points: ['Nêu ít nhất một lựa chọn khác', 'Tiêu chí so sánh gắn với đề tài', 'Nhận điểm yếu của thứ đã chọn'],
    easy: 'Đi chợ gần nhà mà lái xe tải thì phải giải thích là chở gì.',
    term: 'Quyết định thiết kế và sự đánh đổi (trade-off).',
    council: 'Bảng nhỏ: hai lựa chọn, ba tiêu chí, một kết luận.',
  },
  {
    id: 'system-4', kind: 'system', level: 4,
    ask: 'Một bạn khác cầm quyển của em, không hỏi em câu nào, có dựng lại {khoi} được không?',
    points: ['Có phiên bản phần mềm và thư viện', 'Có các bước cài đặt và dữ liệu mẫu', 'Có nơi lấy mã nguồn'],
    easy: 'Công thức ghi “nêm vừa ăn” thì mỗi người nấu ra một vị.',
    term: 'Khả năng tái lập (reproducibility): môi trường, phiên bản, tham số, dữ liệu.',
    council: 'Nói “phụ lục có phiên bản, tham số và các bước chạy lại”, rồi mở đúng trang đó.',
  },
  {
    id: 'system-5', kind: 'system', level: 5,
    ask: 'Một nghìn người vào cùng lúc, hoặc có kẻ cố tình phá. {khoi} hỏng ở đâu trước?',
    points: ['Chỉ ra điểm nghẽn hoặc điểm yếu cụ thể', 'Đã đo hoặc thử tới mức nào', 'Cách khắc phục và phần chưa làm'],
    easy: 'Cây cầu nào cũng có biển tải trọng. Người xây phải biết con số đó.',
    term: 'Kiểm thử tải và mô hình mối đe dọa (threat model).',
    council: 'Đưa con số đã đo. Chưa đo thì nói chưa đo, kèm dự đoán và lý do.',
  },
];
