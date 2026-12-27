// OP のあとに出す漫画（12ページ）。タイトル → 漫画 →「詳しいルールを見ますか？」→ あそびかた or 準備。
// 1ページずつ出し、「次へ」でめくる。☰ の「まんが」から、いつでも読み直せる。
// 絵は横長 16:9 で、セリフも絵の中に入っている。たて画面では小さくなるので、よこ向きに回して大きく見るボタンを付ける。
import { cardPic, faceTag, quietTaps } from './ui.js';
const SRC = n => `assets/manga/manga_${String(n + 1).padStart(2, '0')}.webp`;

// 絵が見えない人・読みこめなかったときのための、ページごとのあらすじ
const ALT = [
  '特別支援学級の朝。苦手なことは、ひとりひとりちがう。先生は、安心してすごせる1日にしたいと願う。',
  '頭の上の緑色の帯は「安心感」。学校にいるだけで気を張り、少しずつ削られていく。',
  '朝の準備で使えるのは8ポイントだけ。全員ぶんは足りないので、だれの、どの苦手に備えるかをえらぶ。',
  '時間は進み、突発的な「できごと」で止まる。大きな音に、ソウが耳をふさぐ。',
  '朝に支援を用意していたから、強い対応がえらべた。イヤーマフをつけて、ソウがほっとする。',
  '困っていても、言葉で呼んでくれない子がいる。黄色の枠は「ようすを見て」の合図。',
  '先生がケイを見に行く。動くたびに先生の体力も減るので、大事に使う。',
  '予定の急な変更。安心感が下がりきると、離席やふさぎこみが起きる。',
  'ひとりのつらさは、まわりの子にも広がっていく。',
  '押さえつけず、しかりつけず。完璧に防ぐことより、崩れたあと立て直せるように。',
  '帰りの会。安心感と参加度、両方が高いほどいい評価になる。でも、正解はひとつじゃない。',
  '備えと気づきで守り、何度でも立て直せる。さあ、きょうの1日をはじめよう。',
];

// 場面のデータに STORY（文字のおはなし）があれば、漫画のかわりにそれを1ページずつ出す（保育園）
export function createManga(D, { onOpen, onClose, onRules, se = () => {} } = {}) {
  const STORY = D.STORY;
  const SKIP = STORY ? 'shien-sim-app.story-hoiku-skip' : 'shien-sim-trial.manga-skip';   // 「次からは出さない」にした印
  const $ = id => document.getElementById(id);
  const root = $('manga');
  const last = (STORY ?? ALT).length - 1;
  const imgs = [];
  let i = 0, open = false, asking = false, turn = false, token = 0;

  root.innerHTML = `
    <div class="mg-top">
      <span class="mg-step" id="mg-step"></span>
      <button class="mg-btn" id="mg-skip" type="button">スキップ</button>
    </div>
    <div class="mg-stage" id="mg-stage"></div>
    <div class="mg-foot">
      <button class="mg-btn" id="mg-prev" type="button">もどる</button>
      <button class="mg-btn mg-turn" id="mg-turn" type="button"></button>
      <button class="mg-btn main" id="mg-next" type="button">次へ</button>
    </div>
    <div class="mg-ask" id="mg-ask">
      <h2 id="mg-ask-t">詳しいルールを見ますか？</h2>
      <button class="mg-btn main" id="mg-yes" type="button">ルールを見る</button>
      <button class="mg-btn" id="mg-no" type="button"></button>
      <label class="mg-never" id="mg-never-l"><input type="checkbox" id="mg-never"> 次から ${D.WORDS.story}を出さない</label>
    </div>`;
  const stage = $('mg-stage');

  // 文字のおはなしの1ページ。絵が読めなかったら、絵の場所ごと消す
  function storyPage(n) {
    const s = STORY[n], p = document.createElement('div');
    p.className = 'mg-page mg-story'; p.complete = true; p.ready = Promise.resolve();
    p.innerHTML = (s.img ? `<img class="ms-img" src="${s.img}" alt="" draggable="false">` : '')
      + (s.faces ? `<div class="ms-faces n${s.faces.length}">${s.faces.map(id => `<figure>${faceTag(id, false, 'ms-face')}<figcaption>${D.KIDS.find(k => k.id === id).name}</figcaption></figure>`).join('')}</div>` : '')
      + (s.cards ? `<div class="ms-cards">${s.cards.map(id => cardPic(id)).join('')}</div>` : '')
      + `<h2>${s.title}</h2><p>${s.text}</p>`;
    p.querySelector('.ms-img')?.addEventListener('error', e => e.target.remove());
    return p;
  }

  function img(n) {
    if (STORY) return storyPage(n);
    if (!imgs[n]) {
      const m = imgs[n] = new Image();
      m.className = 'mg-page'; m.alt = ALT[n]; m.draggable = false; m.decoding = 'async';
      m.ready = new Promise(ok => { m.onload = ok; m.onerror = () => { m.failed = true; ok(); }; });
      m.src = SRC(n);
    }
    return imgs[n];
  }

  // 前のページがさっと抜けて、次のページがさっと入る。漫画は右から左に読むので、次のページは左から入る。
  async function go(n) {
    n = Math.max(0, Math.min(last, n));
    const my = ++token, first = !stage.querySelector('.mg-page:not(.out)'), dir = n < i ? 'back' : 'fwd';
    i = n;
    $('mg-step').textContent = `${n + 1} / ${last + 1}`;
    $('mg-prev').disabled = n === 0;
    const m = img(n);
    if (!m.complete) { stage.classList.add('wait'); await m.ready; }
    if (my !== token) return;                         // 読みこみを待つあいだに、さらにめくられた
    stage.classList.remove('wait');
    if (m.failed) {                                   // 読めなかったページは、あらすじを文字で出す（次に開いたら読み直す）
      imgs[n] = null;
      const p = document.createElement('p');
      p.className = 'mg-page mg-text'; p.textContent = ALT[n];
      swap(p, first, dir);
    } else swap(m, first, dir);
    if (n < last) img(n + 1).ready.then(() => { if (open && n + 2 <= last) img(n + 2); });
  }
  function swap(next, first, dir) {
    const old = stage.querySelector('.mg-page:not(.out)');
    stage.querySelectorAll('.mg-page.out').forEach(e => { if (e !== next) e.remove(); });
    if (old === next) return;
    next.classList.remove('in', 'out', 'back', 'fwd');
    if (old) {
      old.classList.remove('in', 'back', 'fwd'); old.classList.add('out', dir);
      old.addEventListener('animationend', () => { if (old.classList.contains('out')) old.remove(); }, { once:true });
    }
    stage.appendChild(next);
    next.classList.add('in', dir);
    if (!first) se('page');
  }

  // たて画面では、画面ごと90度回して大きく見られるようにする。横長の低い画面では、ボタンを右に寄せて絵を大きくする。
  function layout() {
    const tall = innerHeight > innerWidth, on = turn && tall;
    root.classList.toggle('turned', on);
    root.classList.toggle('side', !STORY && (on || (!tall && innerHeight < 560)));
    $('mg-turn').classList.toggle('hidden', !tall || !!STORY);
    $('mg-turn').textContent = on ? 'たてに もどす' : 'よこ向きで大きく見る';
  }
  addEventListener('resize', layout);

  function ask() {
    asking = true; token++; turn = false; layout();   // 次に開くルールは回らないので、質問から向きを戻しておく
    root.classList.add('asking');
    $('mg-yes').focus();
  }

  function show({ op = false } = {}) {
    open = true; asking = false; turn = false; i = 0;
    quietTaps(root, 450);
    $('app').inert = true;                            // 下の画面のボタンへ Tab で抜けないように
    root.classList.remove('asking', 'hidden');
    $('mg-no').textContent = op ? '見ないで はじめる' : 'とじる';
    $('mg-never-l').classList.toggle('hidden', !op);
    $('mg-never').checked = false;
    stage.replaceChildren();
    layout(); go(0);
    $('mg-next').focus();
    onOpen && onOpen();
  }

  function hide() {
    if (!open) return;
    open = false; token++;
    if ($('mg-never').checked) { try { localStorage.setItem(SKIP, '1'); } catch (e) {} }
    root.classList.add('hidden');
    quietTaps($('app')); $('app').inert = false;
    stage.replaceChildren();
    onClose && onClose();
  }

  const next = () => (i === last ? (se('click'), ask()) : go(i + 1));
  $('mg-next').onclick = next;
  stage.onclick = next;                               // 絵を押してもめくれる
  $('mg-prev').onclick = () => go(i - 1);
  $('mg-skip').onclick = () => { se('click'); ask(); };
  $('mg-turn').onclick = () => { se('click'); turn = !turn; layout(); };
  $('mg-yes').onclick = () => { se('click'); onRules && onRules(); hide(); };   // 先にルールを開いてから閉じる（時間を動かさない）
  $('mg-no').onclick = () => { se('click'); hide(); };

  addEventListener('keydown', e => {
    if (!open) return;
    if (e.key === 'Escape') { asking ? hide() : ask(); e.preventDefault(); }
    if (asking) return;
    if (e.key === 'ArrowRight') { next(); e.preventDefault(); }
    if (e.key === 'ArrowLeft' && i > 0) { go(i - 1); e.preventDefault(); }
  });

  let off = false;
  try { off = localStorage.getItem(SKIP) === '1'; } catch (e) {}
  return { show, hide, preload: () => img(0), isOpen: () => open, off };
}
