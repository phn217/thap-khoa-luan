/** Câu hỏi về cách đo: thước đo, phiếu hỏi, kịch bản kiểm thử. */
export default [
  {
    id: 'measure-1', kind: 'measure', level: 1,
    ask: '{khoi} đo cái gì, và con số đó đọc thế nào?',
    points: ['Tên thước đo và đơn vị', 'Cao là tốt hay thấp là tốt', 'Một ví dụ đọc con số'],
    easy: 'Nhiệt kế chỉ 39 thì phải biết đó là độ C, và như vậy là sốt.',
    term: 'Định nghĩa thang đo: đo biến nào, đơn vị gì, hướng nào là tốt.',
    council: 'Đọc một con số thật rồi dịch ra lời: “0,8 nghĩa là trong 10 tin lừa đảo, em bắt được 8.”',
  },
  {
    id: 'measure-2', kind: 'measure', level: 2,
    ask: 'Độ tin cậy và độ giá trị khác nhau thế nào? {khoi} đã có cả hai chưa?',
    points: ['Tin cậy: đo lại vẫn ra gần như cũ', 'Giá trị: đo đúng thứ cần đo', 'Bằng chứng cho từng cái'],
    easy: 'Cái cân lúc nào cũng báo thừa 2 kg thì rất đều, nhưng sai.',
    term: 'Reliability và validity. Phiếu hỏi thường báo Cronbach’s alpha cho độ tin cậy.',
    council: 'Nói thang đo lấy từ nguồn nào, rồi đưa một con số về độ tin cậy.',
  },
  {
    id: 'measure-3', kind: 'measure', level: 3,
    ask: 'Vì sao chọn thước đo này? Có thước đo nào làm em trông tệ hơn không?',
    points: ['Thước đo gắn với mục tiêu', 'Nêu một thước đo khác và kết quả theo nó', 'Không chỉ khoe con số đẹp'],
    easy: 'Khoe điểm thể dục thì mẹ sẽ hỏi điểm toán.',
    term: 'Lựa chọn thước đo. Khi dữ liệu lệch lớp, độ chính xác chung dễ đánh lừa, nên báo kèm precision, recall và F1.',
    council: 'Đưa từ hai thước đo trở lên, nói thẳng cái nào thấp và vì sao.',
  },
  {
    id: 'measure-4', kind: 'measure', level: 4,
    ask: 'Chênh lệch em đo được có thể chỉ là may mắn không?',
    points: ['Có đo nhiều lần hoặc có kiểm định', 'Nêu mức dao động', 'Chênh lệch đó có đáng kể trong thực tế không'],
    easy: 'Tung đồng xu 10 lần ra 6 ngửa thì chưa thể bảo đồng xu bị lệch.',
    term: 'Ý nghĩa thống kê và độ lớn ảnh hưởng (effect size). Khoảng tin cậy cho thấy cả hai.',
    council: 'Nói chênh lệch kèm khoảng tin cậy, rồi dịch ra ý nghĩa thực tế.',
  },
  {
    id: 'measure-5', kind: 'measure', level: 5,
    ask: 'Khi người ta biết mình bị đo bằng thước này, họ sẽ lách thế nào?',
    points: ['Nêu một cách lách cụ thể', 'Hậu quả nếu bị lách', 'Cách phòng: thêm thước đo hoặc kiểm tra bằng tay'],
    easy: 'Chấm bài theo số trang thì sẽ có bài viết chữ thật to.',
    term: 'Định luật Goodhart: khi thước đo trở thành mục tiêu, nó không còn là thước đo tốt.',
    council: 'Nêu rủi ro trước, rồi nói hai lớp phòng.',
  },
];
