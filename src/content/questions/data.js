/** Câu hỏi về dữ liệu, nhãn và số phiếu đã thu. */
export default [
  {
    id: 'data-1', kind: 'data', level: 1,
    ask: 'Kể cho cô nghe {khoi} gồm những gì, lấy từ đâu, lấy lúc nào?',
    points: ['Nói rõ nguồn', 'Nói rõ số lượng', 'Nói rõ thời gian thu thập'],
    easy: 'Khoe rổ rau thì nói mua ở chợ nào, bao nhiêu bó, hái hôm nào.',
    term: 'Mô tả bộ dữ liệu: nguồn, kích thước, thời điểm thu và định dạng.',
    council: 'Nói theo thứ tự nguồn, số lượng, thời gian, rồi đưa một dòng dữ liệu thật làm ví dụ.',
  },
  {
    id: 'data-2', kind: 'data', level: 2,
    ask: 'Trong {khoi}, một mẫu trông như thế nào? Mẫu nào thì bị loại?',
    points: ['Một mẫu gồm những thông tin gì', 'Quy tắc loại mẫu hỏng và mẫu trùng', 'Đã loại bao nhiêu, còn lại bao nhiêu'],
    easy: 'Lựa trái cây đem bán: quả dập thì bỏ ra, và phải đếm xem đã bỏ mấy quả.',
    term: 'Đơn vị mẫu và tiêu chí loại. Thường vẽ thành sơ đồ: ban đầu, sau lọc trùng, sau lọc lỗi, còn lại.',
    council: 'Đưa sơ đồ lọc có số lượng ở từng bước.',
  },
  {
    id: 'data-3', kind: 'data', level: 3,
    ask: 'Vì sao chừng này dữ liệu là đủ? Sao không ít hơn, sao không nhiều hơn?',
    points: ['Có căn cứ: công trình trước, cách tính cỡ mẫu hoặc đường học', 'Thiếu thì hỏng chỗ nào', 'Vì sao không thu thêm'],
    easy: 'Nếm canh thì một muỗng sau khi khuấy đều là đủ. Chưa khuấy thì mười muỗng cũng sai.',
    term: 'Cỡ mẫu. Với học máy có thể vẽ đường học (learning curve): thêm dữ liệu mà điểm gần như không tăng nữa thì tạm đủ.',
    council: 'Nêu căn cứ trước, con số sau, rồi nhận phần còn hạn chế.',
  },
  {
    id: 'data-4', kind: 'data', level: 4,
    ask: 'Dữ liệu này lệch về phía nào? Lệch như vậy thì kết luận nào phải nói nhẹ lại?',
    points: ['Chỉ ra ít nhất một chỗ lệch', 'Nó ảnh hưởng tới kết luận nào', 'Đã làm gì để giảm bớt'],
    easy: 'Hỏi ý kiến về căng tin mà chỉ hỏi người đang ăn ở đó thì điểm sẽ cao hơn thật.',
    term: 'Thiên lệch chọn mẫu (selection bias). Nếu các lớp chênh nhau nhiều thì còn là mất cân bằng lớp.',
    council: 'Tự nêu chỗ lệch trước khi bị hỏi, kèm cách em đã xử lý.',
  },
  {
    id: 'data-5', kind: 'data', level: 5,
    ask: 'Cô đưa em dữ liệu mới, thu ở nơi khác, sáu tháng sau. Kết quả của em còn đứng không?',
    points: ['Nói thật là có thể giảm', 'Cách kiểm tra bằng dữ liệu tách riêng theo thời gian hoặc theo nguồn', 'Khi nào thì phải cập nhật'],
    easy: 'Thuộc đề năm ngoái thì năm ngoái được 10. Làm đề năm nay mới biết có hiểu bài không.',
    term: 'Khả năng tổng quát hóa. Nên kiểm tra trên dữ liệu bên ngoài (external validation) và đề phòng dữ liệu đổi theo thời gian.',
    council: 'Nêu kết quả trên phần dữ liệu giữ riêng. Chưa làm thì ghi vào hạn chế và nói cách sẽ làm.',
  },
];
