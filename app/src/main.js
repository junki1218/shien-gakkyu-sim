// 入口：タイトル → 場面をえらぶ → ゲーム（game.js）か、保護者との面談（mendan.js）を始める
import { startGame } from './game.js';
import { createAudio } from './audio.js';
import { quietTaps } from './ui.js';
import { createZukan } from './zukan.js';
import { createMendan } from './mendan.js';
import * as GAKKYU from './data.js';
import * as HOIKU from './data-hoiku.js';

const $ = id => document.getElementById(id);
const audio = createAudio();
window.__audio = audio;                       // 動作確認用

// 音の許可は「操作の瞬間」にしか取れない。スマホは指を離したとき（pointerup・touchend・click）しか操作と認めないので、
// 取れるまで毎回 init を呼ぶ（取れたら何もしない）
for (const t of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'])
  addEventListener(t, () => { if (!audio.unlocked()) audio.init(); }, { capture: true, passive: true });

// Enter・スペースを押しつづけても、1回ぶんしか進めない（押しっぱなしで場面えらびやおはなしを通りすぎてしまう）
addEventListener('keydown', e => { if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault(); }, true);

// 場面をえらぶまで、下にあるゲーム画面のボタンへ Tab で抜けないようにする
$('app').inert = true;

// ---- タイトル画面 ----
// 絵が読めたらふわっと出す（読めなくても1.5秒で出す）。押す・Enter・スペースで、場面をえらぶ画面へ。
// 音は、利用者が押した瞬間にしか鳴らせない（ブラウザの決まり）ので、ここで音を起こす。
{
  const t = $('title'), img = $('title-img');
  let gone = false;
  const show = () => t.classList.add('in');
  if (img.complete && img.naturalWidth) show();
  else { img.addEventListener('load', show, { once:true }); img.addEventListener('error', show, { once:true }); }
  setTimeout(show, 1500);
  t.focus();
  const go = () => {
    if (gone) return; gone = true;
    audio.init(); audio.se('start');
    t.classList.add('go');
    openPick();                               // タイトルが消えていく下に、先に開いておく
    setTimeout(() => t.remove(), 750);
  };
  t.addEventListener('click', go);
  t.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
}

// ---- 場面をえらぶ画面（特別支援学級／保育園／保護者との面談）----
function openPick() {
  const box = $('scene-pick');
  box.classList.remove('hidden');
  quietTaps(box, 450);
  let done = false;
  const begin = (btn, D) => {
    if (done) return; done = true;
    audio.init(); audio.se('start');
    document.body.dataset.scene = D.SCENE_ID ?? 'gakkyu';
    btn.classList.add('chosen'); box.classList.add('go');
    // 3D の部屋を作るあいだ画面が一瞬止まるので、押した見た目が出てから始める
    requestAnimationFrame(() => requestAnimationFrame(() => {
      $('app').inert = false;                // おはなしが開くときは、そちらがまた止める（manga.js）
      startGame(D, audio);
      setTimeout(() => box.remove(), 450);
    }));
  };
  $('pick-gakkyu').onclick = e => begin(e.currentTarget, GAKKYU);
  $('pick-hoiku').onclick  = e => begin(e.currentTarget, HOIKU);
  // おまけの支援ずかん。開いているあいだは、下の場面えらびを押せないようにする
  const zukan = createZukan({ audio, onClose: () => { box.inert = false; } });
  $('pick-zukan').onclick = e => {
    if (done) return;
    audio.init(); audio.se('page');
    zukan.show(e.currentTarget); box.inert = true;
  };
  // 保護者との面談。教室のゲーム（game.js）は使わず、場面えらびの上に重ねて開く。閉じるとここへ戻る
  const mendan = createMendan({ audio, onClose: () => { box.inert = false; } });
  $('pick-mendan').onclick = e => {
    if (done) return;
    audio.init(); audio.se('start');
    mendan.show(e.currentTarget); box.inert = true;
  };
  $('pick-gakkyu').focus({ preventScroll:true });
}
