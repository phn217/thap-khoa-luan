/** Thư mục khóa luận bạn cho app theo dõi. App chỉ đọc, và trình duyệt có thể hỏi lại quyền ở mỗi lần mở. */
import { UserError } from '../core/errors.js';
import { readGit } from '../readers/folder/git.js';
import { readWriting } from '../readers/folder/writing.js';

const LOOK_BACK = 60;
const NOTHING = { traces: [], git: null, writing: null, problem: '' };

export const canWatch = () => typeof globalThis.showDirectoryPicker === 'function';

export function createFolderStore(shelf) {
  const handleKey = (thesisId) => `${thesisId}/handle`;
  const seenKey = (thesisId) => `${thesisId}/seen`;

  return {
    /** Mở hộp chọn thư mục. Phải gọi ngay lúc người dùng bấm nút. */
    async choose(thesisId) {
      if (!canWatch()) throw new UserError('Trình duyệt này chưa cho đọc thư mục. Bạn mở app bằng Chrome hoặc Edge trên máy tính.');
      const handle = await showDirectoryPicker({ id: 'thap-khoa-luan', mode: 'read' }).catch((error) => {
        if (error.name === 'AbortError') return null;
        throw new UserError('Trình duyệt không cho đọc thư mục này. Bạn chọn thư mục riêng của khóa luận nhé.');
      });
      if (handle) await this.watch(thesisId, handle);
      return handle;
    },

    async watch(thesisId, handle) {
      await shelf.remove('folders', seenKey(thesisId));
      await shelf.put('folders', handleKey(thesisId), handle);
    },

    forget: (thesisId) => shelf.removeAll('folders', `${thesisId}/`),

    async allow(thesisId) {
      const handle = await shelf.get('folders', handleKey(thesisId));
      return (await handle?.requestPermission({ mode: 'read' })) === 'granted';
    },

    /** Gom dấu vết làm việc trong thư mục. `needsYes` nghĩa là trình duyệt đang chờ bạn cho phép đọc lại. */
    async traces(thesisId, today) {
      const handle = await shelf.get('folders', handleKey(thesisId));
      if (!handle) return { ...NOTHING, problem: 'Bạn chọn lại thư mục trên máy này nhé.' };
      if ((await handle.queryPermission({ mode: 'read' })) !== 'granted') return { ...NOTHING, needsYes: true };
      try {
        const [git, writing] = await Promise.all([
          readGit(handle, today, LOOK_BACK),
          readWriting(handle, await shelf.get('folders', seenKey(thesisId))),
        ]);
        await shelf.put('folders', seenKey(thesisId), writing.seen);
        return {
          traces: [...(git?.traces ?? []), ...(writing.result?.traces ?? [])],
          git,
          writing: writing.result,
          problem: git || writing.result ? '' : 'Thư mục này chưa có Git, cũng chưa có file Word, LaTeX, Markdown hay PowerPoint nào.',
        };
      } catch {
        return { ...NOTHING, problem: 'Không đọc được thư mục này nữa. Có thể nó vừa bị dời hoặc đổi tên, bạn chọn lại nhé.' };
      }
    },
  };
}
