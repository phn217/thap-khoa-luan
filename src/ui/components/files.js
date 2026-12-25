/** Cất file vào khóa luận và nhận file kéo từ ngoài vào trang. */
import { library, receive, say, state, waitFor } from '../state.js';

/** Lấy file vừa chọn rồi để trống ô chọn. Nếu không, chọn lại đúng file đó sau khi sửa sẽ bị trình duyệt bỏ qua. */
export function takeFiles(input) {
  const files = [...input.files];
  input.value = '';
  return files;
}

function report(files, repeated, block) {
  const name = files.length === 1 ? files[0].name : `${files.length} file`;
  if (repeated === files.length) say(`${name} giống hệt bản đã có nên app không lưu thêm.${block ? ` Đã gắn vào “${block.name}”.` : ''}`);
  else say(`Đã cất ${name}${block ? ` và gắn vào “${block.name}”` : ''}.`);
}

/** @returns id của các tài liệu, theo thứ tự tải lên */
export async function uploadFiles(files, blockIds = []) {
  if (!state.thesis) throw new Error('Bạn tạo hoặc mở một đề tài trước, rồi hãy tải tài liệu lên.');
  const ids = [];
  let repeated = 0;
  for (const file of files) {
    const { thesis, documentId, same } = await waitFor(`Đang cất ${file.name}`, library.addDocument(state.thesis.id, file, blockIds));
    receive(thesis);
    ids.push(documentId);
    if (same) repeated++;
  }
  if (ids.length) report(files, repeated, state.thesis.blocks.find((block) => block.id === blockIds[0]));
  return ids;
}

const hasFiles = (event) => event.dataTransfer?.types.includes('Files');
const blockUnder = (event) => event.target.closest?.('.block');
/** Thả đúng vào ô chọn file thì trình duyệt tự lo, app không cần xen vào. */
const onChooser = (event) => event.target.matches?.('input[type="file"]');

/** @param onDrop nhận danh sách file và id khối nằm ngay dưới chỗ thả, nếu có */
export function watchDrops(onDrop) {
  let target = null;
  const light = (block) => {
    target?.classList.remove('drop-here');
    target = block ?? null;
    target?.classList.add('drop-here');
  };
  const end = () => {
    light(null);
    delete document.body.dataset.dragging;
  };

  addEventListener('dragover', (event) => {
    if (!hasFiles(event)) return;
    document.body.dataset.dragging = 'files';
    light(blockUnder(event));
    if (!onChooser(event)) event.preventDefault();
  });
  addEventListener('dragleave', (event) => !event.relatedTarget && end());
  addEventListener('drop', (event) => {
    if (!hasFiles(event)) return;
    const blockId = blockUnder(event)?.dataset.block;
    end();
    if (onChooser(event)) return;
    event.preventDefault();
    onDrop(event.dataTransfer.files, blockId);
  });
}
