/**
 * Mẫu tháp cho các loại khóa luận hay gặp, dùng làm điểm bắt đầu rồi sửa cho đúng đề tài.
 * `signs` là những từ thường có trong đề cương loại đó, dùng để đoán mẫu khi chưa nối AI.
 */
const block = (id, kind, name, needs, sessions, why, tasks) => ({ id, kind, name, needs, sessions, why, tasks });

export const TEMPLATES = {
  data: {
    name: 'Học máy và dữ liệu',
    hint: 'Dạy máy từ dữ liệu, đo xem nó đúng tới đâu',
    signs: ['học máy', 'học sâu', 'mô hình', 'huấn luyện', 'phân loại', 'dự đoán', 'nhãn', 'machine learning', 'deep learning', 'dataset', 'mạng nơ-ron'],
    blocks: [
      block('sources', 'idea', 'Nguồn trích dẫn thật', [], 3, 'Phần tổng quan đứng trên khối này.', ['Tìm 15 bài sát đề tài', 'Mở từng bài xem có thật', 'Ghi vào danh mục trích dẫn']),
      block('data', 'data', 'Dữ liệu đủ dùng', [], 6, 'Không có dữ liệu thật thì không có gì để dạy máy.', ['Xin hoặc thu dữ liệu', 'Ghi nguồn và ngày lấy', 'Lọc trùng, lọc lỗi']),
      block('labels', 'data', 'Nhãn đáng tin', [], 8, 'Nhãn sai thì mọi con số phía trên đều sai.', ['Viết hướng dẫn gán nhãn', 'Hai người gán thử 100 mẫu', 'Tính độ đồng thuận', 'Gán hết']),
      block('machine', 'system', 'Máy đủ mạnh', [], 1, 'Không chạy nổi mô hình thì dừng ở ý tưởng.', ['Chạy thử mô hình nhỏ', 'Đo thời gian chạy']),
      block('users', 'people', 'Người dùng thử', [], 3, 'Không ai dùng thử thì không nói được là có ích.', ['Chốt nhóm người cần mời', 'Mời và hẹn lịch']),
      block('reading', 'idea', 'Đọc nghiên cứu trước', ['sources'], 6, 'Cho biết người ta đã làm tới đâu.', ['Tóm tắt mỗi bài trong ba dòng', 'Lập bảng so sánh']),
      block('baseline', 'method', 'Cách đơn giản để so', ['data', 'labels'], 3, 'Cho biết mô hình của bạn hơn được bao nhiêu.', ['Chạy một cách đơn giản', 'Ghi lại kết quả']),
      block('model', 'method', 'Mô hình chính', ['labels', 'machine'], 11, 'Phần kỹ thuật của khóa luận.', ['Chạy được bản đầu', 'Chỉnh tham số', 'So với cách đơn giản']),
      block('repeat', 'system', 'Người khác làm lại được', ['machine'], 2, 'Không ai chạy lại được thì kết quả chỉ là lời kể.', ['Ghi phiên bản, tham số, hạt giống', 'Mô tả dữ liệu và cách chia', 'Nhờ một bạn chạy lại từ đầu']),
      block('form', 'measure', 'Phiếu hỏi', ['users'], 3, 'Biến cảm nhận của người dùng thành số đo.', ['Chọn thang đo có nguồn', 'Hỏi thử ba người', 'Sửa câu khó hiểu']),
      block('gap', 'idea', 'Chỗ chưa ai làm', ['reading'], 2, 'Lý do đề tài này đáng làm.', ['Viết một câu về khoảng trống', 'Đưa giảng viên hướng dẫn xem']),
      block('score', 'result', 'Kết quả của mô hình', ['baseline', 'model', 'repeat'], 8, 'Kết quả chính của khóa luận.', ['Đo trên dữ liệu giữ riêng', 'Chạy lại nhiều lần', 'Xem kỹ các ca sai']),
      block('useful', 'result', 'Người dùng thấy có ích', ['form'], 4, 'Kết quả thứ hai.', ['Cho dùng thử', 'Tổng hợp phiếu']),
      block('better', 'claim', 'Cách này tốt hơn cách cũ', ['gap', 'score'], 4, 'Kết luận thứ nhất.', ['Viết phần bàn luận', 'Nêu giới hạn']),
      block('real', 'claim', 'Dùng được ngoài đời', ['score', 'useful'], 4, 'Kết luận thứ hai.', ['Viết phần bàn luận', 'Nêu điều kiện sử dụng']),
    ],
  },

  software: {
    name: 'Xây phần mềm, website, app',
    hint: 'Làm ra một sản phẩm và cho thấy nó giải quyết được việc',
    signs: ['website', 'ứng dụng', 'app', 'hệ thống quản lý', 'phần mềm', 'người dùng', 'cơ sở dữ liệu', 'giao diện', 'chức năng', 'react', 'api'],
    blocks: [
      block('problem', 'people', 'Người gặp vấn đề', [], 3, 'Phải có người thật cần thì sản phẩm mới có nghĩa.', ['Nói chuyện với năm người', 'Ghi lại lời họ kể']),
      block('rivals', 'idea', 'App có sẵn trên thị trường', [], 3, 'Biết người khác đã làm gì để không làm lại.', ['Dùng thử ba app', 'Lập bảng so sánh']),
      block('tech', 'system', 'Công nghệ đã chọn', [], 3, 'Chọn sai thì giữa đường phải làm lại.', ['So hai lựa chọn', 'Dựng thử một trang']),
      block('needs', 'idea', 'Yêu cầu đã chốt', ['problem', 'rivals'], 4, 'Danh sách chức năng, cái nào bắt buộc, cái nào để sau.', ['Viết yêu cầu', 'Cho người dùng xem lại', 'Đánh dấu phần bắt buộc']),
      block('design', 'system', 'Thiết kế hệ thống', ['needs', 'tech'], 6, 'Bản vẽ trước khi xây.', ['Vẽ các màn hình', 'Thiết kế dữ liệu', 'Vẽ sơ đồ xử lý']),
      block('core', 'system', 'Chức năng chính chạy được', ['design'], 18, 'Phần nặng nhất của khóa luận.', ['Dựng khung dự án', 'Làm chức năng bắt buộc', 'Đưa lên mạng để dùng thử']),
      block('tests', 'measure', 'Kịch bản kiểm thử', ['design'], 4, 'Cho biết sản phẩm có chạy đúng không.', ['Viết kịch bản cho từng chức năng', 'Đo tốc độ khi nhiều người vào']),
      block('stable', 'result', 'Kết quả kiểm thử', ['core', 'tests'], 4, 'Con số cho thấy sản phẩm chạy đúng.', ['Chạy hết kịch bản', 'Sửa lỗi nặng', 'Ghi bảng kết quả']),
      block('repeat', 'system', 'Người khác cài lại được', ['core'], 2, 'Chỉ chạy trên máy của bạn thì chưa phải sản phẩm.', ['Ghi phiên bản và các bước cài', 'Để sẵn dữ liệu mẫu', 'Nhờ một bạn cài theo hướng dẫn']),
      block('trial', 'result', 'Người dùng làm xong việc', ['core'], 5, 'Người thật dùng thử và làm được việc họ cần.', ['Mời người gặp vấn đề dùng thử', 'Đo thời gian và số lỗi', 'Hỏi họ thấy sao']),
      block('works', 'claim', 'Chạy đúng và ổn định', ['stable', 'repeat'], 3, 'Kết luận thứ nhất.', ['Viết phần bàn luận', 'Nêu giới hạn']),
      block('solves', 'claim', 'Giải quyết đúng vấn đề', ['trial'], 3, 'Kết luận thứ hai.', ['So với cách làm cũ của người dùng', 'Nêu hướng phát triển']),
    ],
  },

  survey: {
    name: 'Khảo sát, nghiên cứu hành vi',
    hint: 'Hỏi nhiều người rồi kiểm tra giả thuyết bằng số liệu',
    signs: ['khảo sát', 'bảng hỏi', 'phiếu', 'giả thuyết', 'thang đo', 'likert', 'spss', 'cronbach', 'hành vi', 'ý định', 'nhân tố', 'hồi quy'],
    blocks: [
      block('theory', 'idea', 'Lý thuyết nền', [], 6, 'Giả thuyết phải mọc lên từ đây.', ['Đọc các lý thuyết gần đề tài', 'Chọn một và nói vì sao']),
      block('scale', 'measure', 'Thang đo có nguồn', [], 3, 'Đo bằng thước người khác đã kiểm chứng.', ['Tìm thang đo gốc', 'Dịch và nhờ người khác dịch ngược']),
      block('people', 'people', 'Nhóm người trả lời', [], 3, 'Hỏi sai người thì đúng mấy cũng vô ích.', ['Chốt tiêu chí chọn', 'Tính cỡ mẫu cần có', 'Tìm kênh mời']),
      block('hypotheses', 'idea', 'Giả thuyết', ['theory'], 3, 'Những điều sẽ đem ra kiểm tra.', ['Viết từng giả thuyết một câu', 'Vẽ mô hình nghiên cứu']),
      block('form', 'measure', 'Phiếu hỏi', ['scale'], 4, 'Phiếu khó hiểu thì số liệu hỏng từ đầu.', ['Soạn phiếu', 'Hỏi thử mười người', 'Sửa câu khó hiểu']),
      block('answers', 'data', 'Đủ phiếu hợp lệ', ['form', 'people'], 8, 'Nguyên liệu cho mọi phép tính.', ['Phát phiếu', 'Lọc phiếu trả lời ẩu', 'Ghi số phiếu ở từng bước']),
      block('analysis', 'method', 'Phân tích số liệu', ['hypotheses', 'answers'], 7, 'Biến phiếu thành câu trả lời.', ['Kiểm tra độ tin cậy thang đo', 'Chạy kiểm định', 'Nhờ người khác chạy lại']),
      block('repeat', 'method', 'Người khác tính lại được', ['answers'], 2, 'Đưa cùng số liệu cho người khác thì phải ra cùng kết quả.', ['Giữ nguyên file phiếu gốc', 'Ghi từng bước lọc và tính', 'Nhờ một bạn tính lại']),
      block('tested', 'result', 'Kết quả kiểm định', ['analysis', 'repeat'], 5, 'Giả thuyết nào đứng, giả thuyết nào đổ.', ['Lập bảng kết quả', 'Nêu cả giả thuyết bị bác bỏ']),
      block('meaning', 'claim', 'Điều rút ra được', ['tested'], 5, 'Kết luận thứ nhất.', ['So với nghiên cứu trước', 'Nêu giới hạn của mẫu']),
      block('advice', 'claim', 'Gợi ý áp dụng', ['tested'], 3, 'Kết luận thứ hai.', ['Viết gợi ý cho từng nhóm', 'Nói rõ phạm vi áp dụng']),
    ],
  },

  algorithm: {
    name: 'Thuật toán, so sánh hiệu năng',
    hint: 'Đề xuất cách mới rồi đo với các cách đã có',
    signs: ['thuật toán', 'tối ưu', 'độ phức tạp', 'hiệu năng', 'so sánh', 'thực nghiệm', 'benchmark', 'giao thức', 'mã hóa', 'song song'],
    blocks: [
      block('problem', 'idea', 'Bài toán phát biểu rõ', [], 3, 'Nói không rõ bài toán thì không ai biết đã giải xong chưa.', ['Viết đầu vào, đầu ra, ràng buộc', 'Đưa ví dụ nhỏ']),
      block('bench', 'data', 'Bộ kiểm thử chuẩn', [], 4, 'Mọi cách phải thi trên cùng một đề.', ['Tìm bộ dữ liệu người khác hay dùng', 'Thêm ca khó của riêng mình']),
      block('machine', 'system', 'Môi trường chạy cố định', [], 2, 'Đổi máy thì con số đổi theo.', ['Ghi cấu hình máy và phiên bản', 'Viết kịch bản chạy tự động']),
      block('rivals', 'method', 'Cài lại các cách cũ', ['problem', 'bench'], 7, 'Phải chạy được đối thủ thì mới so được.', ['Chọn hai cách mạnh', 'Cài và chạy ra số gần bài gốc']),
      block('idea', 'method', 'Cách mới', ['problem', 'machine'], 14, 'Phần sáng tạo của khóa luận.', ['Viết ý tưởng ra giấy', 'Cài bản đầu', 'Chứng minh hoặc giải thích vì sao đúng']),
      block('repeat', 'method', 'Chạy lại ra đúng số cũ', ['machine'], 2, 'Mỗi lần chạy ra một số thì bảng so sánh vô nghĩa.', ['Cố định hạt giống ngẫu nhiên', 'Ghi tham số của từng lần chạy', 'Chạy lại trên máy khác']),
      block('table', 'result', 'Bảng so sánh', ['rivals', 'idea', 'repeat'], 6, 'Kết quả chính.', ['Chạy mỗi cách nhiều lần', 'Ghi trung bình và độ lệch', 'Xem ca nào mình thua']),
      block('ablation', 'result', 'Thử bỏ từng phần', ['idea'], 5, 'Cho biết phần nào thật sự có tác dụng.', ['Bỏ từng phần rồi đo', 'Lập bảng']),
      block('faster', 'claim', 'Tốt hơn trong trường hợp nào', ['table'], 4, 'Kết luận thứ nhất, nói rõ cả trường hợp không tốt hơn.', ['Viết phần bàn luận', 'Nêu giới hạn']),
      block('why', 'claim', 'Biết vì sao tốt hơn', ['ablation'], 3, 'Kết luận thứ hai.', ['Giải thích bằng số liệu', 'Nêu hướng mở']),
    ],
  },
};

/** Đoán mẫu hợp nhất từ nội dung đề cương, kèm những từ đã giúp đoán. */
export function guessTemplate(text) {
  const plain = text.toLowerCase();
  const found = Object.entries(TEMPLATES).map(([key, { signs }]) => ({
    key,
    signs: signs.filter((sign) => plain.includes(sign)),
  }));
  return found.reduce((best, each) => (each.signs.length > best.signs.length ? each : best));
}
