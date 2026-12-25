export const MOST_BYTES = 100 * 1024 * 1024;
export const TOO_BIG = 'File lớn hơn 100 MB nên app không nhận.';

/** Đếm chữ, bỏ qua dấu câu đứng một mình. */
export const countWords = (text) => (text ? text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length : 0);

/** Tài liệu cùng tên là các bản của một file. Màn hình chỉ cần bản mới nhất và danh sách bản trước. */
export function latestDocuments(thesis) {
  const byName = Map.groupBy(thesis.documents, (document) => document.name);
  return [...byName.values()]
    .map((versions) => ({ ...versions.at(-1), earlier: versions.slice(0, -1).toReversed() }))
    .toReversed();
}
