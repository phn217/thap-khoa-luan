/** Câu hỏi về các kết luận muốn hội đồng tin. */
export default [
  {
    id: 'claim-1', kind: 'claim', level: 1,
    ask: 'Kết luận {khoi} đứng trên những bằng chứng nào?',
    points: ['Kể tên từng bằng chứng', 'Mỗi bằng chứng nằm ở chương nào', 'Bằng chứng nào quan trọng nhất'],
    easy: 'Cái bàn đứng được nhờ mấy cái chân. Chỉ cho cô từng cái.',
    term: 'Lập luận gồm kết luận, bằng chứng và mối nối giữa hai bên.',
    council: 'Chỉ vào sơ đồ, đi từ dưới lên.',
  },
  {
    id: 'claim-2', kind: 'claim', level: 2,
    ask: '“Có liên quan” và “gây ra” khác nhau chỗ nào? {khoi} đang nói cái nào?',
    points: ['Liên quan: hai thứ đi cùng nhau', 'Gây ra: đổi cái này thì cái kia đổi theo', 'Nói đúng mức mình chứng minh được'],
    easy: 'Mùa hè người ta ăn kem nhiều và cũng đuối nước nhiều. Kem không làm ai đuối nước.',
    term: 'Tương quan và nhân quả (correlation và causation).',
    council: 'Không có thí nghiệm đối chứng thì dùng chữ “liên quan tới”, đừng dùng chữ “làm cho”.',
  },
  {
    id: 'claim-3', kind: 'claim', level: 3,
    ask: 'Vì sao từ kết quả của em lại suy ra được {khoi}? Bước nhảy đó có chắc không?',
    points: ['Nêu bước suy luận ở giữa', 'Điều kiện để bước đó đúng', 'Khi nào nó không đúng'],
    easy: 'Thấy đường ướt thì đoán trời vừa mưa. Cũng có thể xe tưới cây vừa đi qua.',
    term: 'Suy luận và giả định ngầm.',
    council: 'Nói to giả định ngầm ra: “Kết luận này đúng khi…”',
  },
  {
    id: 'claim-4', kind: 'claim', level: 4,
    ask: 'Rút khối nào ra thì {khoi} sập ngay? Em có chắc khối đó không?',
    points: ['Chỉ đúng chỗ dựa yếu nhất', 'Bằng chứng cho chỗ dựa đó', 'Nếu nó sập thì còn lại gì'],
    easy: 'Chơi rút gỗ quen tay thì biết thanh nào không được đụng.',
    term: 'Giả định then chốt (critical assumption).',
    council: 'Tự nói điểm yếu nhất trước, kèm việc em đã làm để gia cố.',
  },
  {
    id: 'claim-5', kind: 'claim', level: 5,
    ask: 'Người ngoài trường em, ngoài năm nay, có tin được {khoi} không?',
    points: ['Nói rõ phạm vi đã kiểm chứng', 'Ra khỏi phạm vi đó thì cái gì đổi', 'Cần làm gì để mở rộng'],
    easy: 'Áo may đo thì vừa em. Người khác mặc phải đo lại.',
    term: 'Độ giá trị bên ngoài (external validity).',
    council: 'Nêu phạm vi trước, mong muốn sau: “Trong nhóm đã khảo sát thì…”',
  },
];
