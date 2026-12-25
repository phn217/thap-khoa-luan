/** Câu hỏi về cách làm: mô hình, thuật toán, quy trình. */
export default [
  {
    id: 'method-1', kind: 'method', level: 1,
    ask: 'Kể {khoi} cho một bạn học ngành khác nghe, đừng dùng từ chuyên môn.',
    points: ['Đầu vào là gì', 'Các bước chính, không quá bốn bước', 'Đầu ra là gì'],
    easy: 'Như chỉ đường: xuất phát ở đâu, rẽ mấy lần, tới nơi thấy gì.',
    term: 'Mô tả phương pháp: đầu vào, các bước xử lý, đầu ra và tham số.',
    council: 'Một hình ba ô: vào, xử lý, ra. Nói hết hình rồi mới đi vào chi tiết.',
  },
  {
    id: 'method-2', kind: 'method', level: 2,
    ask: 'Tham số quan trọng nhất trong {khoi} là gì? Đổi nó thì chuyện gì xảy ra?',
    points: ['Gọi tên một tham số', 'Tăng hoặc giảm thì kết quả đổi ra sao', 'Giá trị đang dùng và lý do'],
    easy: 'Rán trứng lửa lớn thì nhanh mà cháy mép, lửa nhỏ thì lâu mà đều.',
    term: 'Siêu tham số (hyperparameter) và phân tích độ nhạy.',
    council: 'Đưa một biểu đồ nhỏ: tham số ở trục ngang, kết quả ở trục dọc.',
  },
  {
    id: 'method-3', kind: 'method', level: 3,
    ask: 'Vì sao dùng {khoi}? Cách đơn giản nhất cho cùng việc đó thì được tới đâu?',
    points: ['Có một mốc đơn giản để so', 'So trên cùng dữ liệu, cùng thước đo', 'Phần hơn có đáng công sức bỏ thêm không'],
    easy: 'Khoe chạy 5 km hết 30 phút. Muốn biết nhanh hay chậm thì phải biết người đi bộ mất bao lâu.',
    term: 'Mốc cơ sở (baseline): cách đơn giản nhất giải cùng bài toán, đo trên cùng dữ liệu kiểm tra.',
    council: 'Bảng hai dòng: mốc cơ sở và cách của em, cùng dữ liệu, cùng thước đo.',
  },
  {
    id: 'method-4', kind: 'method', level: 4,
    ask: 'Người khác làm lại {khoi} theo quyển của em có ra đúng kết quả đó không?',
    points: ['Ghi đủ tham số, phiên bản và hạt giống ngẫu nhiên', 'Chạy nhiều lần và báo mức dao động', 'Dữ liệu kiểm tra không bị dùng lúc chỉnh sửa'],
    easy: 'Ôn thi bằng đúng đề sắp thi thì điểm cao không nói lên điều gì.',
    term: 'Tái lập kết quả, và rò rỉ dữ liệu (data leakage) khi phần kiểm tra lọt vào lúc huấn luyện hoặc chỉnh sửa.',
    council: 'Nói số lần chạy, trung bình và độ lệch, rồi chỉ trang phụ lục ghi tham số.',
  },
  {
    id: 'method-5', kind: 'method', level: 5,
    ask: 'Nếu bỏ hẳn phần em tự hào nhất trong {khoi}, kết quả giảm bao nhiêu?',
    points: ['Đã thử bỏ từng phần chưa', 'Con số khi bỏ', 'Nếu không giảm thì phần đó có cần không'],
    easy: 'Bớt từng gia vị ra khỏi nồi mới biết vị ngon đến từ đâu.',
    term: 'Thí nghiệm bỏ từng phần (ablation study).',
    council: 'Bảng ba dòng: đầy đủ, bỏ phần A, bỏ phần B. Chưa làm thì nhận là hạn chế, đừng đoán số.',
  },
];
