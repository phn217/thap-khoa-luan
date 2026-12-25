/** Hình cô Hạnh, vẽ bằng SVG. */
import { html } from '../lib/html.js';

export const teacher = html`<svg class="teacher" viewBox="0 0 96 120" aria-hidden="true">
  <path d="M20 120c0-36 8-52 28-52s28 16 28 52z" fill="#35277a"/>
  <path d="M40 69l8 14 8-14z" fill="#fbfcff"/>
  <circle cx="48" cy="42" r="25" fill="#f2d6a8"/>
  <path d="M23 43C20 18 34 10 48 10s28 8 25 33c-5-12-12-18-25-18s-20 6-25 18z" fill="#8d8aa3"/>
  <circle cx="48" cy="9" r="8" fill="#8d8aa3"/>
  <g fill="none" stroke="#35277a" stroke-width="2.4"><circle cx="39" cy="44" r="7"/><circle cx="57" cy="44" r="7"/><path d="M46 44h4M43 58q5 3 10 0"/></g>
  <circle cx="39" cy="44" r="1.9" fill="#35277a"/><circle cx="57" cy="44" r="1.9" fill="#35277a"/>
  <path d="M75 82l13-22" stroke="#c81e2d" stroke-width="4" stroke-linecap="round"/>
</svg>`;
