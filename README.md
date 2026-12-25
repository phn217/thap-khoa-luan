# Tháp Khóa Luận

Mở là dùng: **https://phn217.github.io/thap-khoa-luan/**

Khóa luận của bạn dưới dạng một tòa tháp gỗ. Tải đề cương hay báo cáo lên, AI đọc rồi tự đánh dấu việc đã làm xong, chỉ ra việc còn thiếu. Trước ngày bảo vệ thì vào phòng cho cô Hạnh hỏi thử.

## Bắt đầu

1. Mở trang trên. Muốn xem trước thì bấm "Mở đề tài ví dụ".
2. Tạo đề tài, chọn file đề cương hoặc báo cáo đang có.
3. Nối AI một lần: tạo khóa miễn phí ở [Google AI Studio](https://aistudio.google.com/apikey), dán vào app. Từ đó tải file nào lên thì tháp tự đổi theo file đó.

Không muốn nối AI thì bấm "Nhờ AI khác đọc": app đưa câu lệnh để chép sang một AI bất kỳ, bạn dán câu trả lời về.

## Bốn trang

| Trang | Làm được gì |
| --- | --- |
| Tháp | Xem đã có gì, còn thiếu gì. Đánh dấu việc xong, sửa khối, rút thử một khối xem cái gì sập theo |
| Nhịp làm | Ghi việc, bấm giờ, khai ngày nghỉ, xem khả năng nộp kịp. Đọc Git và file Word trong thư mục bạn chọn. Tải file lịch để điện thoại nhắc |
| Tài liệu | Tải lên, cho cô đọc, giữ mọi bản, gắn làm bằng chứng, tải nhật ký dùng AI |
| Phòng hỏi | Năm câu từ dễ tới khó. Chưa hiểu thì hỏi lại cô. Trượt câu nào thì khối đó nứt |

## Cô đọc tài liệu ra sao

1. App lấy chữ trong file ngay trên máy bạn, che email, số điện thoại và dòng có mã số sinh viên, rồi gửi phần chữ cho Gemini kèm tháp hiện có.
2. AI trả về từng việc: xong thì phải chép một câu trong tài liệu làm bằng chứng, chưa xong thì ghi thiếu gì.
3. App dò từng câu trích trong file. Có thật thì đánh dấu và ghi số trang, bấm vào là mở đúng trang đó. Không thấy thì để trống và báo bạn xem lại.
4. Khối mẫu được viết lại cho đúng đề tài. Khối và dấu tích bạn tự làm thì giữ nguyên. Không ưng thì bấm "Hoàn tác".

## Dữ liệu đi đâu

- Đề tài, tài liệu và khóa AI chỉ nằm trong trình duyệt bạn đang dùng. Trang này không có máy chủ, người khác mở cùng địa chỉ thì thấy app trống.
- Xóa dữ liệu duyệt web là mất. Thỉnh thoảng bấm "Lưu bản sao" ở cuối trang. Sang máy khác thì "Mở bản sao". Bản sao không chứa khóa AI.
- Phần chữ của tài liệu chỉ được gửi cho Google khi bạn nhờ AI. Ở mức miễn phí, Google được dùng nội dung đó để cải thiện sản phẩm và có thể có người đọc ([điều khoản](https://aistudio.google.com/docs/terms)), nên đừng tải lên thứ cần giữ kín.
- App không đọc được Google Docs và Overleaf. Tải file về rồi thả vào trang Tài liệu.

## Code nằm ở đâu

Chỉ có HTML, CSS và JavaScript, không có bước đóng gói, không cài thêm gói nào.

| Thư mục | Chứa gì |
| --- | --- |
| `src/core` | Luật tính: tháp sập ra sao, khả năng nộp kịp, dò câu trích, dọn câu trả lời của AI |
| `src/core/actions` | Mọi thao tác sửa khóa luận, mỗi trang của app một file |
| `src/content` | Câu chữ sửa được: mẫu tháp, câu hỏi, giọng của cô, kỳ nghỉ, đề tài ví dụ |
| `src/assistant` | Gọi Gemini, các câu lệnh gửi AI, phần che thông tin riêng |
| `src/readers` | Lấy chữ từ Word, PowerPoint, Excel, PDF. Đọc Git và bản nháp trong thư mục |
| `src/storage` | Cất đề tài và file trong trình duyệt, bản sao, bản lưu từng ngày |
| `src/ui` | Giao diện: `pages` là từng trang, `components` là phần dùng lại, `lib` là công cụ nhỏ, `styles` là hình thức |
| `vendor` | PDF.js của Mozilla, giấy phép Apache 2.0 |
| `tests` | Kiểm thử |

Một file tải lên đi qua năm chỗ:

1. `src/ui/components/files.js` nhận file, `src/storage/documents.js` cất file và phần chữ.
2. `src/ui/components/reader.js` xếp hàng cho cô đọc.
3. `src/assistant/jobs.js` soạn câu lệnh, `src/assistant/gemini.js` gọi AI.
4. `src/core/reading.js` dò câu trích, bỏ phần hỏng.
5. `src/core/actions/reading.js` sửa tháp, rồi trang vẽ lại.

## Sửa nhanh

- Mẫu tháp: `src/content/templates.js`
- Câu hỏi của cô: `src/content/questions`, mỗi loại khối một file, mỗi file đủ năm bậc
- Lời nhắc và lời phê: `src/content/voices.js`
- Câu lệnh gửi AI: `src/assistant/prompts.js`

Chạy thử trên máy, cần Node.js 22 trở lên:

```sh
npm start
npm test
```

Đẩy lên nhánh `main` là trang tự cập nhật sau vài phút.

Chữ trong app dùng Be Vietnam Pro và Playwrite België Vlaams Gewest, giấy phép SIL OFL nằm cạnh file chữ trong `src/ui/fonts`.
