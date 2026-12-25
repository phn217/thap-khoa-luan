/**
 * Lời của cô: lời phê trên phiếu và lời nhắc khi bạn nghỉ lâu.
 * Trong câu có thể dùng {idle} số ngày trống, {khoi} khối gấp nhất, {holds} số khối nó đỡ,
 * {now} và {later} khả năng nộp kịp bây giờ và sau một tuần nghỉ, {left} số ngày tới hạn, {deadline} tên hạn.
 * `quiet` dùng khi nghỉ lâu, `deadline` khi sắp tới hạn, `ready` khi không còn việc nào.
 * Mỗi nhóm cần ít nhất một câu chỉ dùng {khoi} hoặc không dùng gì, để lúc thiếu số liệu vẫn có câu mà nói.
 */
export const VOICES = {
  hien: {
    name: 'Hiền',
    quiet: [
      '{idle} ngày rồi cô chưa thấy em mở bài. Làm một việc nhỏ ở “{khoi}” thôi cũng được, nhé.',
      'Dạo này em bận à? Mở “{khoi}” ra xem 15 phút rồi nghỉ cũng được.',
      'Cô vẫn để đèn phòng đọc. Khi nào sẵn sàng thì bắt đầu từ “{khoi}” nhé.',
      'Không cần làm nhiều. Một dòng cho “{khoi}” hôm nay là hơn hôm qua rồi.',
    ],
    deadline: [
      'Còn {left} ngày tới hạn {deadline}. Mình chia nhỏ ra, hôm nay làm “{khoi}” trước nhé.',
      '{left} ngày nữa là {deadline}. Em làm được mà, bắt đầu từ “{khoi}” nhé.',
    ],
    ready: [
      'Còn {left} ngày là {deadline}. Vào phòng hỏi ngồi với cô một buổi cho quen nhé.',
      'Việc xong hết rồi, giỏi lắm. Rảnh thì vào phòng hỏi tập nói với cô.',
    ],
  },
  thang: {
    name: 'Thẳng',
    quiet: [
      '{idle} ngày trống. Nghỉ thêm một tuần nữa thì khả năng nộp kịp từ {now}% còn {later}%.',
      '{idle} ngày không có dấu vết nào. Việc gấp nhất là “{khoi}”.',
      '“{khoi}” vẫn còn hở và đang đỡ {holds} khối. Hôm nay dành 25 phút cho nó.',
    ],
    deadline: [
      'Còn {left} ngày là {deadline}. “{khoi}” chưa xong.',
      '{deadline}: {left} ngày. Khả năng nộp quyển kịp đang là {now}%. Làm “{khoi}” trước.',
    ],
    ready: [
      'Còn {left} ngày là {deadline}. Hôm nay tập năm câu trong phòng hỏi.',
      'Tháp xong rồi. Giờ tập trả lời, mỗi ngày một buổi năm câu.',
    ],
  },
  khia: {
    name: 'Cà khịa',
    quiet: [
      'Em nghỉ {idle} ngày rồi. Cô chấm 26 năm, chưa thấy “{khoi}” nào tự xong.',
      'Em im {idle} ngày, cô tưởng nộp rồi. Hóa ra “{khoi}” còn nguyên.',
      'Tháp của em hở đúng chỗ “{khoi}”. Nhìn như công trình treo.',
      'Khả năng nộp kịp {now}%. Dự báo thời tiết còn chắc hơn em.',
    ],
    deadline: [
      '{deadline} còn {left} ngày. “{khoi}” gửi lời hỏi thăm em.',
      'Còn {left} ngày là {deadline}. Em giữ bí mật “{khoi}” kỹ quá, tới cô cũng chưa thấy.',
    ],
    ready: [
      'Còn {left} ngày là {deadline}. Tháp đẹp đấy, vào phòng hỏi để cô rút thử vài khối.',
      'Làm xong rồi thì khoan mừng. Cô còn 45 câu chưa hỏi.',
    ],
  },
};

/** Lời phê trên từng trang. */
export const REMARKS = {
  empty: 'Chưa có khối nào. Thả đề cương vào, hoặc chọn một mẫu rồi sửa cho giống đề tài của em.',
  pulled: 'Rút “{khoi}” ra là {count} khối sập theo.',
  pulledHard: 'Rút “{khoi}” ra là {count} khối sập theo. Hội đồng hỏi trúng chỗ này là mệt.',
  pulledTop: 'Đỉnh tháp thì không đỡ ai cả.',
  cracked: 'Có {count} khối nứt sau buổi hỏi. Ôn lại “{khoi}” trước đã.',
  baseOne: 'Nền còn hở một chỗ: “{khoi}”. Lấp nền trước, khoan viết phần trên.',
  baseMany: 'Nền còn hở {count} chỗ, gấp nhất là “{khoi}”. Lấp nền trước, khoan viết phần trên.',
  unproven: '“{khoi}” xong mà chưa có bằng chứng. Cô hỏi thì em đưa gì ra?',
  climbing: 'Nền chắc rồi. Giờ tới “{khoi}”, nó đang đỡ {count} khối.',
  finishing: 'Chỉ còn quyển và buổi bảo vệ. Viết cho xong rồi vào phòng hỏi vài buổi.',
  standing: 'Tháp đứng vững. Giờ vào phòng hỏi vài buổi cho quen.',
  workedToday: 'Hôm nay có dấu vết rồi. Mai lại thế nhé.',
  steady: 'Bốn tuần qua em làm {count} ngày. Giữ đều quan trọng hơn làm dồn.',
  over: 'Các mốc em đặt đều đã qua. Chưa bảo vệ thì bấm vào tên đề tài để thêm ngày. Xong cả rồi thì nghỉ đi em, giỏi lắm.',
  noDocuments: 'Cô chưa thấy tờ giấy nào. Tải đề cương lên trước đi em.',
  looseDocuments: 'Có {count} tài liệu chưa gắn vào khối nào. Nó chứng minh cho điều gì?',
  tidyDocuments: '{count} tài liệu, cái nào cũng có chỗ dùng. Gọn gàng.',
  practiceStart: 'Mời em ngồi. Cô hỏi từ dễ tới khó, chỗ nào chưa hiểu cứ nói.',
  practiceNext: 'Câu này khó hơn một bậc. Cứ nghĩ rồi hãy nói.',
  practiceCheck: 'Em tự đối chiếu với các ý bên dưới. Đánh dấu ý nào em đã nói được.',
  practiceExplain: 'Cô giải thích ở dưới. Đọc xong em nói lại bằng lời của mình nhé.',
  practiceEnd: 'Buổi này em qua {count} trên {total} bậc. Chỗ nào trượt thì khối đó nứt, về vá lại.',
  practicePerfect: 'Em qua hết. Mai cô đổi câu khác.',
};

/** Trong lúc AI đang đọc tài liệu. */
export const READING_REMARK = 'Để cô đọc xong đã. Em cứ làm việc khác, đọc xong cô sửa tháp luôn.';

/** Khi tự chấm, không cần AI. */
export const VERDICTS = {
  passed: ['Được. Câu này em qua.', 'Đúng chỗ cô muốn nghe.', 'Rõ ràng. Cô ghi nhận.', 'Nói vậy trước hội đồng là ổn.'],
  failed: [
    'Còn thiếu ý “{missing}”. Hội đồng sẽ hỏi lại đúng chỗ đó.',
    'Chưa đủ. Em chưa nói tới “{missing}”.',
    'Em dừng sớm quá. Phần “{missing}” đâu?',
  ],
};
