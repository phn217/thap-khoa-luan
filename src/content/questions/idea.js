/** Câu hỏi về lý do chọn đề tài, tài liệu đọc trước và chỗ chưa ai làm. */
export default [
  {
    id: 'idea-1', kind: 'idea', level: 1,
    ask: 'Kể cho cô nghe {khoi}: trước em đã có ai làm chuyện này chưa?',
    points: ['Nêu ít nhất hai công trình gần nhất', 'Mỗi công trình làm được gì', 'Còn thiếu chỗ nào'],
    easy: 'Muốn mở quán phở thì phải biết trong xóm đã có mấy quán, quán nào đông, quán nào thiếu món gì.',
    term: 'Tổng quan nghiên cứu: đọc, so sánh rồi chỉ ra khoảng trống. Chép tóm tắt từng bài thì chưa phải tổng quan.',
    council: 'Đưa hai ba công trình gần nhất vào một bảng, rồi chỉ vào ô còn trống.',
  },
  {
    id: 'idea-2', kind: 'idea', level: 2,
    ask: 'Khoảng trống nghiên cứu là gì? Khoảng trống của em nằm ở đâu?',
    points: ['Khoảng trống là điều chưa ai trả lời, hoặc trả lời chưa ổn', 'Chỉ rõ khoảng trống của đề tài này', 'Có nguồn cho thấy nó thật sự trống'],
    easy: 'Cả lớp chụp sân trường từ cổng chính, chưa ai chụp từ trên cao. Góc đó là khoảng trống.',
    term: 'Research gap. Có thể là dữ liệu chưa ai có, cách làm chưa ai thử, hoặc nhóm người chưa ai khảo sát.',
    council: 'Nói một câu: “Các công trình trước đã làm A và B, chưa ai làm C, và em làm C.”',
  },
  {
    id: 'idea-3', kind: 'idea', level: 3,
    ask: 'Vì sao chỗ trống đó đáng làm? Biết đâu không ai làm vì không ai cần?',
    points: ['Có người thật đang gặp vấn đề này', 'Có con số hoặc ví dụ cho thấy vấn đề đáng kể', 'Làm xong thì ai được lợi'],
    easy: 'Xóm chưa có tiệm bán tuyết. Trống thật, nhưng có ai mua không?',
    term: 'Ý nghĩa của nghiên cứu, gồm ý nghĩa khoa học và ý nghĩa thực tiễn.',
    council: 'Kể một tình huống thật trước, rồi mới đưa con số.',
  },
  {
    id: 'idea-4', kind: 'idea', level: 4,
    ask: 'Em nói chưa ai làm. Em tìm ở đâu, bằng từ khóa nào, tới năm nào?',
    points: ['Tên nơi tìm, ví dụ Google Scholar, IEEE hay ACM', 'Từ khóa đã dùng, có cả tiếng Anh', 'Khoảng thời gian và ngày tìm'],
    easy: 'Mới tìm trong một ngăn kéo thì chưa thể kết luận là mất chìa khóa.',
    term: 'Chiến lược tìm tài liệu. Làm thật kỹ và ghi lại từng bước thì gọi là tổng quan có hệ thống.',
    council: 'Nói “trong phạm vi em tìm” thay cho “chưa ai làm”, rồi nêu nơi tìm và từ khóa.',
  },
  {
    id: 'idea-5', kind: 'idea', level: 5,
    ask: 'Tháng trước có bài mới làm y hệt em. Khóa luận của em còn đóng góp gì?',
    points: ['Bình tĩnh thừa nhận khả năng đó', 'Chỉ ra điểm khác về dữ liệu, cách làm hoặc người dùng', 'Làm lại độc lập cũng có giá trị kiểm chứng'],
    easy: 'Hai người cùng nấu phở thì nước dùng, khách ăn và giá bán vẫn khác nhau.',
    term: 'Tính mới và tính lặp lại. Kết quả được một nhóm khác làm lại độc lập thì đáng tin hơn.',
    council: 'Cảm ơn góp ý, nêu hai điểm khác cụ thể, rồi nói sẽ bổ sung bài đó vào tổng quan.',
  },
];
