/** Hình một khối gỗ: năm mặt nhìn thấy được, và tên khối viết vừa trong mặt trước. */
import { html } from '../lib/html.js';

const DEPTH = 84;

/** Các cỡ chữ, thử từ lớn tới nhỏ. `letter` là bề rộng trung bình của một chữ cái, `line` là chiều cao một dòng. */
const SIZES = [
  { style: '', letter: 7.3, line: 16 },
  { style: 'tight', letter: 6.2, line: 13 },
];

/** Tên khối chiếm mấy dòng, biết rằng chữ chỉ xuống dòng ở dấu cách. */
function linesOf(name, lettersPerLine) {
  let lines = 1;
  let used = 0;
  for (const word of name.split(' ')) {
    const longer = used ? used + 1 + word.length : word.length;
    if (longer > lettersPerLine && used) lines++;
    used = longer > lettersPerLine ? word.length : longer;
  }
  return lines;
}

/** Chọn cỡ chữ lớn nhất còn vừa. Tên quá dài thì cắt bớt, vì bấm vào khối là thấy tên đầy đủ. */
function nameOn(name, width, height) {
  const room = ({ line }) => Math.floor((height - 2) / line);
  const fits = (size) => linesOf(name, (width - 12) / size.letter) <= room(size);
  const size = SIZES.find(fits) ?? SIZES.at(-1);
  return html`<span class="${size.style} ${!fits(size) && 'cut'}" style="--lines:${room(size)}">${name}</span>`;
}

export function woodBlock(name, width, height) {
  const face = (side, w, h, turn, text = '') =>
    html`<i class="${side}" style="width:${w}px;height:${h}px;left:${(width - w) / 2}px;top:${(height - h) / 2}px;transform:${turn}">${text}</i>`;
  return html`
    ${face('front', width, height, `translateZ(${DEPTH / 2}px)`, nameOn(name, width, height))}
    ${face('back', width, height, `rotateY(180deg) translateZ(${DEPTH / 2}px)`)}
    ${face('right', DEPTH, height, `rotateY(90deg) translateZ(${width / 2}px)`)}
    ${face('left', DEPTH, height, `rotateY(-90deg) translateZ(${width / 2}px)`)}
    ${face('top', width, DEPTH, `rotateX(90deg) translateZ(${height / 2}px)`)}`;
}
