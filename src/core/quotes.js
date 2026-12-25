/**
 * Dò câu trích trong phần chữ của tài liệu.
 * AI có thể nhớ nhầm hoặc tự nghĩ ra câu trích, nên chỉ câu nào dò thấy thật mới là bằng chứng. Số trang cũng do app tự tìm.
 */
export const PAGE_BREAK = '\f'; // phần chữ của PDF và PowerPoint có dấu này giữa hai trang

const SHORTEST = 12; // ngắn hơn chừng này chữ cái thì ở đâu cũng trùng
const PIECE = 4; // dò gần đúng bằng từng mảnh bốn từ liền nhau
const ENOUGH = 0.6; // phần mảnh phải thấy ở cùng một chỗ
const AROUND = 1500; // chữ cái, để tính là cùng một chỗ
const MOST_TRIES = 12;

/** Bỏ dấu câu và khoảng trắng, vì file PDF ngắt dòng và đặt dấu cách rất tùy tiện. */
export const bare = (text) => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

/** Chuẩn bị một tài liệu để dò nhiều câu cho nhanh. */
export function indexText(text) {
  let plain = '';
  const starts = text.split(PAGE_BREAK).map((page) => {
    const start = plain.length;
    plain += bare(page);
    return start;
  });
  return { plain, starts };
}

const numbersIn = (text) => text.match(/\d+(?:[.,]\d+)*/g) ?? [];

/**
 * Câu trích sai vài chữ, hoặc bị đầu trang chen vào giữa, thì vẫn nhận ra nếu phần lớn các mảnh nằm gần nhau.
 * Riêng con số thì phải đúng hết.
 */
function roughly(quote, plain) {
  const words = quote.split(/\s+/).map(bare).filter(Boolean);
  const pieces = words.slice(0, Math.max(0, words.length - PIECE + 1)).map((_, i) => words.slice(i, i + PIECE).join(''));
  if (pieces.length < 3) return -1;
  let best = { count: 0, at: -1, near: '' };
  for (const piece of pieces) {
    let at = plain.indexOf(piece);
    for (let tries = 0; at >= 0 && tries < MOST_TRIES; tries++) {
      const near = plain.slice(Math.max(0, at - AROUND), at + AROUND);
      const count = pieces.filter((each) => near.includes(each)).length;
      if (count > best.count) best = { count, at, near };
      at = plain.indexOf(piece, at + 1);
    }
  }
  const sameNumbers = numbersIn(quote).every((number) => best.near.includes(bare(number)));
  return sameNumbers && best.count >= pieces.length * ENOUGH ? best.at : -1;
}

/** @returns {{ page: number | null } | null} null nếu tài liệu không có câu này */
export function findQuote(quote, { plain, starts }) {
  const whole = bare(String(quote ?? ''));
  if (whole.length < SHORTEST) return null;
  const exact = plain.indexOf(whole);
  const at = exact >= 0 ? exact : roughly(quote, plain);
  if (at < 0) return null;
  return { page: starts.length > 1 ? starts.findLastIndex((start) => start <= at) + 1 : null };
}

/** Mọi con số trong câu có nằm trong tài liệu không. */
export const numbersMatch = (sentence, text) => numbersIn(sentence).every((number) => text.includes(number));
