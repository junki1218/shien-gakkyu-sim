// 体験版の入口：タイトル → 漫画 → ゲーム（場面えらびと支援ずかんは無い）。
// 直すのは trial/ のこのファイル。game/src/ にあるのは tools/build-trial.py が置いた写し。
import { startGame } from './game.js';
import { createAudio } from './audio.js';
import * as TRIAL from './data-trial.js';

const $ = id => document.getElementById(id);
const audio = createAudio();
window.__audio = audio;                       // 動作確認用

// 音の許可は「操作の瞬間」にしか取れないので、取れるまで毎回 init を呼ぶ（正式版の main.js と同じ）
for (const t of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'])
  addEventListener(t, () => { if (!audio.unlocked()) audio.init(); }, { capture: true, passive: true });
addEventListener('keydown', e => { if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault(); }, true);

$('app').inert = true;                        // 始まるまで、下のゲーム画面のボタンへ Tab で抜けないように
document.body.dataset.scene = 'gakkyu';

const t = $('title'), img = $('title-img');
let gone = false;
const show = () => t.classList.add('in');
if (img.complete && img.naturalWidth) show();
else { img.addEventListener('load', show, { once:true }); img.addEventListener('error', show, { once:true }); }
setTimeout(show, 1500);
t.focus();
// 漫画の1〜2ページ目は、タイトルを見ているあいだに読んでおく（押してから待たせない）
for (const n of ['01', '02']) new Image().src = `assets/manga/manga_${n}.webp`;
const go = () => {
  if (gone) return; gone = true;
  audio.init(); audio.se('start');
  t.classList.add('go');
  // 3D の教室を作るあいだ画面が一瞬止まるので、押した見た目が出てから始める
  requestAnimationFrame(() => requestAnimationFrame(() => {
    $('app').inert = false;                   // 漫画が開くときは、そちらがまた止める（manga.js）
    startGame(TRIAL, audio);
    setTimeout(() => t.remove(), 750);
  }));
};
t.addEventListener('click', go);
t.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
