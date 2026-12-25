/** Tòa tháp gỗ 3D: vẽ khối, xoay bằng cách kéo, rút thử một khối cho các khối trên sập xuống. */
import { STEP, layoutTower } from '../../core/layout.js';
import { hasProof, progressOf } from '../../core/strength.js';
import { TOP, fallenWith } from '../../core/tower.js';
import { percent } from '../lib/format.js';
import { woodBlock } from './wood-block.js';

const JOINT = 2; // khe giữa hai tầng
const PULLED_OUT = 300; // khối bị rút nằm ra trước tháp bao xa
const ASKED_OUT = 44; // khối đang bị hỏi nhô ra bao xa
const MOST_SCALE = 1.22;
const MOST_HEIGHT = 640;
const TURN = { low: -58, high: 58 };
const TILT = { low: 3, high: 38 };

const still = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (value, { low, high }) => Math.min(high, Math.max(low, value));

/** Số ngẫu nhiên nhưng cố định theo khối, để mỗi lần sập trông giống nhau. */
function chance(seed, salt) {
  const wave = Math.sin(seed * 127.1 + salt * 311.7) * 43758.5453;
  return wave - Math.floor(wave);
}

function lookOf(thesis, block, cracked) {
  const progress = progressOf(block);
  const look = progress === 0 ? 'empty' : progress < 1 ? 'partly' : hasProof(thesis, block) ? 'solid' : 'unproven';
  return cracked ? `${look} cracked` : look;
}

/** @param onPick gọi khi bấm vào một khối, kèm id khối */
export function createTowerView(stage, onPick) {
  const scene = stage.querySelector('.scene');
  const elements = new Map();
  let view = null;
  let layout = null;
  let turn = -27;
  let tilt = 15;
  let falling = [];
  let drag = null;

  const heightOf = (box) => box.rise * STEP - JOINT;
  const standing = (box, out = 0) =>
    `translate3d(${box.x - layout.width / 2}px,${-(box.level + box.rise) * STEP}px,${out}px)`;
  const pulledOut = (box) => `translate3d(${box.x - layout.width / 2}px,${-heightOf(box) - JOINT}px,${PULLED_OUT}px) rotateY(-9deg)`;

  function onGround(box, i) {
    const [a, b, c] = [chance(i + 3, box.width), chance(i + 7, box.x), chance(i + 11, box.level + 5)];
    const x = box.x - layout.width / 2 + (a - 0.5) * 150;
    const lift = i % 3 === 2 ? STEP * 0.5 : 0; // vài khối gối lên khối khác
    return `translate3d(${x}px,${-heightOf(box) - JOINT - lift}px,${110 + 150 * b}px) rotateY(${(c - 0.5) * 70}deg) rotateZ(${(a - 0.5) * 13}deg)`;
  }

  function elementFor(block, box) {
    let element = elements.get(block.id);
    if (!element) {
      element = document.createElement('div');
      element.tabIndex = 0;
      element.setAttribute('role', 'button');
      element.dataset.block = block.id;
      elements.set(block.id, element);
      scene.append(element);
    }
    const shape = `${block.name}|${box.width}|${box.rise}`;
    if (element.dataset.shape !== shape) {
      element.dataset.shape = shape;
      element.style.width = `${box.width}px`;
      element.style.height = `${heightOf(box)}px`;
      element.innerHTML = woodBlock(block.name, box.width, heightOf(box));
    }
    return element;
  }

  /** Thu phóng cho vừa chỗ, tháp cao thì sân khấu cao theo. */
  function frame() {
    if (!stage.clientWidth || !layout) return;
    const tall = layout.rows * STEP;
    const scale = Math.min(MOST_SCALE, (stage.clientWidth - 24) / (layout.width + 85), MOST_HEIGHT / (tall + 160));
    stage.style.height = `${Math.round((tall + 160) * scale)}px`;
    scene.style.top = `${Math.round((tall + 28) * scale)}px`;
    scene.style.setProperty('--wide', `${layout.width}px`);
    scene.style.transform = `scale3d(${scale},${scale},${scale}) rotateX(${-tilt}deg) rotateY(${turn}deg)`;
  }

  function fall(ids) {
    falling = ids.map((id, i) => {
      const box = layout.boxes[id];
      const from = standing(box);
      const to = onGround(box, i);
      return elements.get(id).animate(
        [
          { transform: from },
          { transform: `${from} rotateZ(${i % 2 ? 7 : -7}deg)`, offset: 0.28, easing: 'cubic-bezier(.5,0,.9,.55)' },
          { transform: to, offset: 0.8, easing: 'ease-out' },
          { transform: `translateY(-9px) ${to}`, offset: 0.89, easing: 'ease-in' },
          { transform: to },
        ],
        { duration: 950, delay: 330 + box.level * 95, fill: 'backwards' },
      );
    });
  }

  /**
   * @param next { thesis, blocks, cracks, selected, pulled, asked }
   * `pulled` là khối đang bị rút, `asked` là khối đang bị cô hỏi.
   */
  function draw(next) {
    const justPulled = next.pulled && next.pulled !== view?.pulled;
    if (!next.pulled) falling.splice(0).forEach((animation) => animation.cancel());
    view = next;
    layout = layoutTower(next.blocks);
    const fallen = next.pulled ? fallenWith(next.blocks, next.pulled) : [];

    for (const block of next.blocks) {
      const box = layout.boxes[block.id];
      const element = elementFor(block, box);
      const progress = progressOf(block);
      const marked = block.id === (next.asked ?? next.selected);
      element.className = `block ${lookOf(next.thesis, block, next.cracks.has(block.id))}${marked ? ' marked' : ''}`;
      element.style.setProperty('--done', percent(progress));
      element.title = block.name; // tháp rộng thì chữ nhỏ, rê chuột vào là đọc được
      const holds = fallenWith(next.blocks, block.id).length;
      element.setAttribute('aria-label', `${block.name}, xong ${percent(progress)}${block.id === TOP ? '' : `, đang đỡ ${holds} khối`}`);
      element.setAttribute('aria-pressed', String(marked));
      if (block.id === next.pulled) element.style.transform = pulledOut(box);
      else if (fallen.includes(block.id)) element.style.transform = onGround(box, fallen.indexOf(block.id));
      else element.style.transform = standing(box, block.id === next.asked ? ASKED_OUT : 0);
    }
    for (const [id, element] of elements) {
      if (layout.boxes[id]) continue;
      element.remove();
      elements.delete(id);
    }
    stage.parentElement.classList.toggle('is-pulled', Boolean(next.pulled));
    frame();
    if (justPulled && !still.matches) fall(fallen);
  }

  /** Tháp vừa được dựng lại: từng tầng rơi vào chỗ, nền trước đỉnh sau. */
  function stack() {
    if (still.matches) return;
    for (const [id, element] of elements) {
      const place = element.style.transform;
      element.animate(
        [{ transform: `translateY(-64px) ${place}`, opacity: 0 }, { transform: place, opacity: 1 }],
        { duration: 380, delay: layout.boxes[id].level * 140, easing: 'cubic-bezier(.3, 0, .5, 1)', fill: 'backwards' },
      );
    }
  }

  const pick = (event) => {
    const block = event.target.closest('.block');
    if (block) onPick(block.dataset.block);
  };
  scene.addEventListener('click', (event) => !drag?.moved && pick(event)); // vừa xoay xong thì không tính là bấm
  scene.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    pick(event);
  });

  stage.addEventListener('pointerdown', (event) => {
    drag = { x: event.clientX, y: event.clientY, turn, tilt, moved: false, down: true };
  });
  addEventListener('pointermove', (event) => {
    if (!drag?.down) return;
    const x = event.clientX - drag.x;
    const y = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(x, y) < 6) return;
    drag.moved = true;
    turn = clamp(drag.turn + x * 0.35, TURN);
    tilt = clamp(drag.tilt + y * 0.2, TILT);
    frame();
  });
  const release = () => {
    if (!drag) return;
    drag.down = false;
    setTimeout(() => (drag = null)); // cú bấm đi kèm lần thả chuột này vẫn cần biết là vừa xoay
  };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  new ResizeObserver(frame).observe(stage);

  return { draw, stack };
}
