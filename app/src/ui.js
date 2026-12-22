// 画面（上部バー・右パネル・セリフ欄・結果）
import { KIDS, SUPPORTS, TIMETABLE, PREP_POINTS, TEACHER, FACES_READY, FACES_WORRIED,
         START_HOUR, START_MIN, OOGOMA, CARDS_READY, TRAIT_LABEL, GRADES } from './data.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, html) => { const o = document.createElement(tag); if (cls) o.className = cls; if (html != null) o.innerHTML = html; return o; };
// 崩れた状態だけ記号を出す。安心感の高い・低いは札の枠（黄色・ピンク）と小さな言葉で出す
const MK = { rest:'z', away:'\u2192', down:'\u25bc', panic:'!!', out:'\u2015' };
const RING_WORD = { yellow:'ようすを見て', pink:'おちついている' };
const STATE = { away:'離席中', withdraw:'ふさぎ込み', panic:'パニック',
                cool:'クールダウン中', parked:'クールダウン（終わりまで）', out:'別室' };

// ---- 顔アイコン ----
// assets/faces/face_{id}.png があればそれを使い、無ければコードで描く。
// （画像は docs/画像生成指示書_顔アイコン.md のとおりに作って置く）
const faceImg = {};
const faceKey = (id, worried, surprised = false) =>
  id === 'teacher' && surprised ? 'teacher_surprised'
  : worried && FACES_WORRIED.includes(id) ? `${id}_worried` : id;
function loadFace(key, cb) {
  if (!key || !FACES_READY) return;
  if (faceImg[key] !== undefined) { if (faceImg[key]) cb(faceImg[key]); return; }
  faceImg[key] = null;
  const im = new Image();
  im.onload = () => { faceImg[key] = im; cb(im); };
  im.onerror = () => {                      // 1回だけ取り直す（取れなければ簡易な顔のまま）
    const re = new Image();
    re.onload = () => { faceImg[key] = re; cb(re); };
    re.onerror = () => { faceImg[key] = false; };
    setTimeout(() => { re.src = `assets/faces/face_${key}.png?r=1`; }, 400);
  };
  im.src = `assets/faces/face_${key}.png`;
}
// ---- 支援カードの絵 ----
// CARDS_READY のときだけ、assets/cards/ の絵を1枚ずつ1回だけ読む。無かった絵は false を覚えて、二度と取りに行かない。
// 読めていない絵は、名前の頭文字の丸で代わりに描く（同じ頭文字の支援があるので、色も変える）。
const cardImg = {};                       // id → Image（読めた）| null（読み込み中）| false（無い）
const INI_COLOR = ['#5AA9E6','#8CC084','#E58FB1','#F2A541','#9AA8B8','#C9A0DC',
                   '#E07A7A','#6FA3D8','#D9A441','#5FAE6E','#B88A5A','#3E73A0'];
const supportOf = id => SUPPORTS.find(x => x.id === id);
export function cardPic(id, cls = '') {
  const sp = supportOf(id); if (!sp) return '';
  if (cardImg[id]) return `<img class="cpic ${cls}" src="${cardImg[id].src}" alt="" draggable="false">`;
  const c = INI_COLOR[SUPPORTS.indexOf(sp) % INI_COLOR.length];
  return `<span class="cpic ini ${cls}" style="--c:${c}" aria-hidden="true">${sp.name[0]}</span>`;
}
function loadCards(done, onCard) {
  if (!CARDS_READY) { done(); return; }
  const q = SUPPORTS.map(x => x.id);
  (function next() {
    const id = q.shift();
    if (!id) { done(); return; }
    if (cardImg[id] !== undefined) { next(); return; }
    cardImg[id] = null;
    const im = new Image();
    im.onload  = () => { cardImg[id] = im; if (onCard) onCard(id); next(); };
    im.onerror = () => { cardImg[id] = false; next(); };
    im.src = `assets/cards/${supportOf(id).img}`;
  })();
}

// 最初に読んでおく（セリフ欄が切り替わるたびに一瞬だけ簡易な顔が出るのを防ぐ）。
// 一度に投げると簡易なローカルサーバが接続を切ることがあるので、1枚ずつ順に読む（顔 → カードの絵 → 大ごま）。
// onCard：カードの絵が1枚読めるたびに呼ぶ（一覧の頭文字の丸を絵に替える）
export function preloadFaces(onCard) {
  const q = [];
  // 大ごまも先に読んでおく（出た瞬間に絵が欠けないように）。顔のあとに順に読む。
  const og = Object.values(OOGOMA);
  const nextOg = () => { const src = og.shift(); if (!src) return;
                         const im = new Image(); im.onload = im.onerror = nextOg; im.src = src; };
  if (!FACES_READY) { loadCards(nextOg, onCard); return; }
  [...KIDS.map(k => k.id), 'teacher'].forEach(id => {
    q.push(id);
    if (FACES_WORRIED.includes(id)) q.push(`${id}_worried`);
  });
  q.push('teacher_surprised');
  (function next() {
    const key = q.shift();
    if (!key) { loadCards(nextOg, onCard); return; }
    if (faceImg[key] !== undefined) { next(); return; }
    faceImg[key] = null;
    const im = new Image();
    im.onload  = () => { faceImg[key] = im; next(); };
    im.onerror = () => { faceImg[key] = false; next(); };
    im.src = `assets/faces/face_${key}.png`;
  })();
}

export function paintFace(cv, id, lk, teacher = false, worried = false, surprised = false) {
  const key = faceKey(id, worried, surprised);
  const c = cv.getContext('2d'), W = cv.width, H = cv.height;
  const draw = im => { c.clearRect(0,0,W,H); c.fillStyle = '#D9E6F5'; c.fillRect(0,0,W,H); c.drawImage(im, 0, 0, W, H); };
  c.clearRect(0,0,W,H);
  c.fillStyle = '#D9E6F5'; c.fillRect(0,0,W,H);
  if (!lk) return;
  if (faceImg[key]) { draw(faceImg[key]); return; }
  const cx = W/2, cy = H*0.52, r = W*0.30;
  c.fillStyle = lk.shirt;
  c.beginPath(); c.ellipse(cx, H*1.02, W*0.40, H*0.26, 0, Math.PI, 0); c.fill();
  c.fillStyle = lk.skin;
  c.beginPath(); c.ellipse(cx, cy, r, r*1.04, 0, 0, Math.PI*2); c.fill();
  c.fillStyle = lk.hair;
  c.beginPath(); c.ellipse(cx, cy-r*0.12, r*1.04, r*0.95, 0, Math.PI, 0); c.fill();
  if (lk.style === 'twin') [-1,1].forEach(s=>{ c.beginPath(); c.arc(cx+s*r*0.98, cy, r*0.3, 0, 7); c.fill(); });
  if (lk.style === 'long') { c.beginPath(); c.ellipse(cx, cy+r*0.3, r*1.06, r*1.1, 0, 0, Math.PI); c.fill(); }
  if (lk.style === 'bob')  [-1,1].forEach(s=>{ c.beginPath(); c.ellipse(cx+s*r*0.92, cy+r*0.15, r*0.26, r*0.5, 0, 0, 7); c.fill(); });
  if (lk.style === 'spike') for (let i=-1;i<2;i++){ c.beginPath(); c.arc(cx+i*r*0.42, cy-r*0.92, r*0.22, 0, 7); c.fill(); }
  if (lk.style === 'pony') { c.beginPath(); c.arc(cx-r*1.05, cy-r*0.1, r*0.3, 0, 7); c.fill(); }
  c.fillStyle = '#2A2430';
  [-1,1].forEach(s=>{ c.beginPath(); c.ellipse(cx+s*r*0.36, cy+r*0.08, r*0.1, r*0.13, 0, 0, 7); c.fill(); });
  c.beginPath(); c.ellipse(cx, cy+r*0.52, r*0.17, r*0.07, 0, 0, 7); c.fill();
  if (teacher || lk.glasses) { c.strokeStyle='#2A2430'; c.lineWidth=2;
    [-1,1].forEach(s=>{ c.beginPath(); c.arc(cx+s*r*0.36, cy+r*0.08, r*0.22, 0, 7); c.stroke(); }); }
  loadFace(key, draw);                      // 画像が後から来たら描き替える
}

// 開いているダイアログの中だけを Tab で回る（外のボタンへ抜けると、閉じ方が分からなくなる）
// ダイアログの中の文字を押したあとでも抜けないよう、document で受ける。外へ移ったフォーカスは中へ戻す
function trapFocus(root) {
  const open = () => !root.classList.contains('hidden');
  const focusables = () => [...root.querySelectorAll('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')]
                           .filter(x => !x.disabled && x.getClientRects().length);
  document.addEventListener('keydown', e => {
    if (e.key !== 'Tab' || !open()) return;
    const f = focusables(); if (!f.length) return;
    const i = f.indexOf(document.activeElement);
    e.preventDefault();
    f[e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i < 0 || i === f.length - 1 ? 0 : i + 1)].focus();
  }, true);
  document.addEventListener('focusin', e => { if (open() && !root.contains(e.target)) focusables()[0]?.focus(); }, true);
}

export function createUI(handlers) {
  const stage = $('stage');
  const spot = el('div','spot');
  Object.assign(spot.style, { position:'absolute', inset:'0', pointerEvents:'none', display:'none', transition:'background .25s' });
  stage.appendChild(spot);

  // ---- 支援カードの一覧（準備のあいだ、教室の場所に出す）----
  // 一度だけ組み立てて、あとは印だけ付け替える（描き直すと、キーボードの位置と絵の読み込みが毎回とぶ）
  const cardsBox = $('cards'), viewBtn = $('view-toggle'), grid = $('card-grid');
  const prevBtn = $('card-prev'), nextBtn = $('card-next'), dotsBox = $('card-dots'), posEl = $('card-pos');
  const cells = {}, dots = {}, unsuppress = [];
  let activeIdx = 0, lastPick = null;

  const isCarousel = () => matchMedia('(orientation: portrait)').matches;
  function goCard(idx, smooth = true) {
    const i = Math.max(0, Math.min(SUPPORTS.length - 1, idx));
    const cell = cells[SUPPORTS[i].id]?.cell;
    if (!cell) return;
    activeIdx = i;
    const target = cell.offsetLeft - (grid.clientWidth - cell.offsetWidth) / 2;
    grid.scrollTo({ left: Math.max(0, target), behavior: smooth ? 'smooth' : 'auto' });
    updatePager();
  }
  function syncActiveFromScroll() {
    if (!isCarousel() || !grid.clientWidth) return;
    const center = grid.scrollLeft + grid.clientWidth / 2;
    let best = 0, bestDist = Infinity;
    SUPPORTS.forEach((sp, i) => {
      const c = cells[sp.id].cell;
      const d = Math.abs((c.offsetLeft + c.offsetWidth / 2) - center);
      if (d < bestDist) { bestDist = d; best = i; }
    });
    if (best !== activeIdx) { activeIdx = best; updatePager(); }
  }
  function updatePager() {
    if (posEl) posEl.textContent = `${activeIdx + 1} / ${SUPPORTS.length}`;
    if (prevBtn) prevBtn.disabled = activeIdx <= 0;
    if (nextBtn) nextBtn.disabled = activeIdx >= SUPPORTS.length - 1;
    SUPPORTS.forEach((sp, i) => {
      const d = dots[sp.id];
      if (!d) return;
      d.classList.toggle('cur', i === activeIdx);
      d.setAttribute('aria-current', i === activeIdx ? 'true' : 'false');
    });
  }

  SUPPORTS.forEach((sp, idx) => {
    const cell = el('div', 'scell');
    const btn = el('button', 'scard');
    btn.type = 'button';
    btn.innerHTML = `<span class="sc-pic">${cardPic(sp.id)}</span>`
      + `<span class="sc-name">${sp.name}</span>`
      + `<span class="sc-short">${sp.short}</span>`
      + `<span class="sc-meta"><span class="sc-pt">${sp.cost} pt</span>`
      + sp.tags.map(t => `<span class="sc-tag">${TRAIT_LABEL[t] ?? t}</span>`).join('') + `</span>`
      + `<span class="sc-state"></span><span class="sc-fit"></span>`;
    const check = el('span', 'sc-check', '\u2713'); check.setAttribute('aria-hidden', 'true');
    const info = el('button', 'sc-info', '\u24d8');
    info.type = 'button'; info.setAttribute('aria-label', `${sp.name}の くわしい説明`);
    info.onclick = () => openInfo(sp.id, info);
    // 長押しでも くわしい説明を出す（指で使う人向け）。スワイプ中や長押しのあとの「押した」は置く／外すにしない
    let lpT = 0, suppress = false, sx = 0, sy = 0;
    btn.addEventListener('pointerdown', e => {
      suppress = false; clearTimeout(lpT);
      if (!e.isPrimary || e.button !== 0) return;
      sx = e.clientX; sy = e.clientY;
      lpT = setTimeout(() => { suppress = true; openInfo(sp.id, btn); }, 550);
    });
    btn.addEventListener('pointermove', e => {
      if (lpT && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) { clearTimeout(lpT); lpT = 0; }
    });
    for (const t of ['pointerup', 'pointerleave', 'pointercancel']) btn.addEventListener(t, () => { clearTimeout(lpT); lpT = 0; });
    btn.addEventListener('contextmenu', e => e.preventDefault());
    btn.addEventListener('keydown', () => { suppress = false; });    // キーで押したときは長押しの名残を持ち越さない
    unsuppress.push(() => { suppress = false; });
    btn.onclick = () => { if (suppress) { suppress = false; return; } handlers.onToggle(sp.id); };
    cell.append(btn, check, info);
    grid.appendChild(cell);
    cells[sp.id] = { cell, btn, pic: btn.querySelector('.sc-pic'),
                     state: btn.querySelector('.sc-state'), fit: btn.querySelector('.sc-fit') };
    if (dotsBox) {
      const dot = el('button', 'cdot');
      dot.type = 'button';
      dot.setAttribute('aria-label', `${idx + 1}枚目 ${sp.name}`);
      dot.onclick = () => goCard(idx, true);
      dotsBox.appendChild(dot);
      dots[sp.id] = dot;
    }
  });
  if (prevBtn) prevBtn.onclick = () => goCard(activeIdx - 1, true);
  if (nextBtn) nextBtn.onclick = () => goCard(activeIdx + 1, true);
  let scrollRaf = 0;
  grid.addEventListener('scroll', () => {
    if (scrollRaf) return;
    scrollRaf = requestAnimationFrame(() => { scrollRaf = 0; syncActiveFromScroll(); });
  }, { passive: true });
  addEventListener('resize', () => { if (isCarousel()) syncActiveFromScroll(); });
  updatePager();
  // 絵が後から読めたら、頭文字の丸を絵に替える
  function cardLoaded(id) { if (cells[id]) cells[id].pic.innerHTML = cardPic(id); }

  // 「教室で見る」：一覧を引っこめて、置いた小物が並んだ教室を見せる
  let peek = false;
  function applyPeek() {
    cardsBox.classList.toggle('hidden', peek);
    stage.classList.toggle('list', !peek);
    viewBtn.setAttribute('aria-pressed', String(peek));
    viewBtn.textContent = peek ? 'カードの一覧に もどる' : '教室で見る';
  }
  viewBtn.onclick = () => { peek = !peek; applyPeek(); };
  applyPeek();

  // 押した子（pick）に合うカードを光らせる。合わないことがある子なら、そう書く（色だけに頼らない）
  function renderCards(sim, pick) {
    const left = sim.pointsLeft(), kid = pick ? KIDS.find(k => k.id === pick) : null;
    $('cards-pts').textContent = `のこり ${left} / ${PREP_POINTS} pt`;
    $('cards-cap').textContent = kid ? `${kid.name}さんに 合うカードが 光っています（もう一度 押すと やめる）`
                                     : '6人の名前を押すと、その子に合うカードが光ります。ⓘ（長押し）で くわしく';
    let firstFit = -1;
    SUPPORTS.forEach((sp, i) => {
      const c = cells[sp.id], on = sim.has(sp.id), poor = !on && sp.cost > left;
      const harm = !!kid && !!sp.harm?.includes(kid.id);
      const fit = !!kid && !harm && sp.tags.some(t => kid.traits.includes(t));
      if (fit && firstFit < 0) firstFit = i;
      c.cell.className = 'scell' + (on ? ' on' : '') + (poor ? ' poor' : '') + (fit ? ' glow' : '') + (harm ? ' harm' : '');
      c.btn.setAttribute('aria-pressed', String(on));
      c.state.textContent = on ? '置いた' : poor ? 'pt が たりない' : '';
      c.fit.textContent = harm ? `${kid.name}さんには 合わないことがある` : fit ? `${kid.name}さんに 合う` : '';
      if (dots[sp.id]) {
        dots[sp.id].classList.toggle('on', on);
        dots[sp.id].classList.toggle('glow', fit);
      }
    });
    if (pick && pick !== lastPick && firstFit >= 0 && isCarousel()) {
      goCard(firstFit, true);
    }
    lastPick = pick || null;
    updatePager();
  }

  // ⓘ：説明文の全文と、この支援が効く子・合わないことがある子
  const infoBox = $('card-info');
  let infoFrom = null;
  function openInfo(id, from) {
    const sp = supportOf(id);
    const fits = KIDS.filter(k => sp.tags.some(t => k.traits.includes(t)));
    const harms = KIDS.filter(k => sp.harm?.includes(k.id));
    $('ci-body').innerHTML = `
      <div class="ci-head">${cardPic(id, 'lg')}<h3 id="ci-name">${sp.name}</h3><span class="sc-pt">${sp.cost} pt</span></div>
      <p class="ci-desc">${sp.desc}</p>
      <div class="ci-row"><b>効く苦手</b>${sp.tags.map(t => `<span class="sc-tag">${TRAIT_LABEL[t] ?? t}</span>`).join(' ')}</div>
      <div class="ci-row"><b>効く子</b>${fits.length ? fits.map(k => k.name + 'さん').join('・') : 'この6人には いない'}</div>
      ${harms.map(k => `<div class="ci-row ci-harm">${k.name}さんには 合わないことがある</div>`).join('')}`;
    infoBox.classList.remove('hidden');
    infoFrom = from; $('ci-x').focus();
  }
  function closeInfo() {
    if (infoBox.classList.contains('hidden')) return;
    infoBox.classList.add('hidden');
    unsuppress.forEach(f => f());              // 長押しのあと「押した」が来ないまま閉じても、次の1回を食べない
    if (infoFrom) infoFrom.focus();
  }
  $('ci-x').onclick = closeInfo;
  trapFocus(infoBox);
  trapFocus($('menu'));
  infoBox.onclick = e => { if (e.target === infoBox) closeInfo(); };     // 外側を押しても閉じる
  addEventListener('keydown', e => { if (e.key === 'Escape' && !infoBox.classList.contains('hidden')) { closeInfo(); e.preventDefault(); } });

  const ttWrap = $('timetable');
  TIMETABLE.forEach(t => ttWrap.appendChild(el('div','tt', t.label)));
  // 1日ぶん（10コマ）は狭い帯に並びきらないので、入る数だけ、いまのコマのまわりを出す
  const TT_MIN_W = 72;

  $('speed').addEventListener('click', e => {
    const b = e.target.closest('button'); if (b) handlers.onSpeed(+b.dataset.speed);
  });
  $('sound').addEventListener('click', handlers.onSound);

  function renderTop(sim) {
    const s = sim.s;
    $('clock').textContent = sim.timeLabel();
    const cur = sim.seg();
    const fit = Math.max(1, Math.min(TIMETABLE.length, Math.floor((ttWrap.clientWidth + 4) / TT_MIN_W)));
    const ci = TIMETABLE.indexOf(cur);
    const from = Math.max(0, Math.min(TIMETABLE.length - fit, ci - Math.floor((fit - 1) / 2)));
    [...ttWrap.children].forEach((n,i) => {
      const t = TIMETABLE[i];
      n.className = 'tt' + (t === cur && s.phase !== 'prep' ? ' now' : s.clock >= t.to ? ' done' : '')
                  + (i < from || i >= from + fit ? ' out' : '')
                  + (i === from && from > 0 ? ' more-l' : '')
                  + (i === from + fit - 1 && from + fit < TIMETABLE.length ? ' more-r' : '');
    });
    const c = sim.avg('calm'), e = sim.avg('engage'), st = Math.round(s.stamina);
    $('gauge-calm').style.width = c + '%';   $('gnum-calm').textContent = c;
    $('gauge-engage').style.width = e + '%'; $('gnum-engage').textContent = e;
    const g = $('gauge-stamina');
    g.style.width = st + '%'; g.className = st < 35 ? 'low' : 'stamina';
    $('gnum-stamina').textContent = st;
    [...$('speed').children].forEach(b => b.classList.toggle('on', +b.dataset.speed === s.speed));
    $('speed').style.opacity = s.phase === 'play' ? 1 : .45;
    const badge = $('paused-badge');
    if (sim.skipping()) { badge.classList.remove('hidden'); badge.classList.add('skip'); badge.textContent = '対応中… 時間が進んでいます'; }
    else {
      badge.classList.remove('skip'); badge.textContent = '一時停止中';
      badge.classList.toggle('hidden', !(s.phase === 'event' || (s.phase === 'play' && s.speed === 0)));
    }
    $('phase-badge').textContent =
      s.phase === 'prep' ? '準備フェーズ' : s.phase === 'result' ? '1日のおわり' : cur.label;
    // スマホでは時間割の帯を出さないので、いまの時間だけを時計の横に出す
    $('now-seg').textContent = s.phase === 'prep' ? '準備' : s.phase === 'result' ? 'おわり' : cur.label;
    // CSS がスマホで並べ方を変えるための印（prep / play / event / result）
    if ($('app').dataset.phase !== s.phase) $('app').dataset.phase = s.phase;
    const evStage = s.phase === 'event' ? (s.ev?.stage || '') : '';
    if (evStage) $('app').dataset.evstage = evStage; else delete $('app').dataset.evstage;
    const isCrisis = s.phase === 'event' && (s.ev?.event?.kind === 'away' || s.ev?.event?.kind === 'panic');
    if (isCrisis) $('app').dataset.crisis = '1'; else delete $('app').dataset.crisis;
  }

  // ---- 時間割のカットイン ----
  // 「とうこう」「朝の会」「1 こくご」…「帰りの会」に切り替わった瞬間を、文字の動きで知らせる。
  // 飾りではなく、場面が変わった（＝負担のかかり方が変わった）ことを伝えるためのもの。
  // 押す操作のじゃまをしないよう、ここは見るだけ（pointer-events:none）。
  let cutT = 0;
  function cutin(label, sub = '') {
    const c = $('cutin');
    c.innerHTML = `<div class="ci-band"><b class="ci-title">${label}</b>${sub ? `<span class="ci-sub">${sub}</span>` : ''}</div>`;
    c.classList.remove('show'); void c.offsetWidth;          // 続けて起きても、頭から動かし直す
    c.classList.add('show');
    clearTimeout(cutT); cutT = setTimeout(() => c.classList.remove('show'), 2300);
  }

  // 大ごま：崩れた瞬間を、教室の上に大きく見せる。見るだけで、押す操作はじゃましない。
  // 一時停止や早送りとは関係なく、約2秒で消える。
  let ogT = 0;
  function oogoma(kind, name = '') {
    const src = OOGOMA[kind], c = $('oogoma');
    if (!src || !c) return;
    const label = { away:'離席', withdraw:'ふさぎ込み', panic:'パニック' }[kind] || '';
    c.innerHTML = `<img src="${src}" alt="${name ? name + 'さん ' : ''}${label}">`
                + (name ? `<span class="og-name">${name}さん</span>` : '');
    c.className = `oogoma og-${kind}`; void c.offsetWidth;   // 続けて起きても、頭から出し直す
    c.classList.add('show');
    clearTimeout(ogT); ogT = setTimeout(() => c.classList.remove('show'), 2100);
  }

  // 数値の変化を、教室のその子の上に丸文字でふわっと出す（見るだけ。押す操作はじゃましない）。
  // items: [{ text, cls }]。cls は engage-up / engage-down / calm-up / calm-down / stamina-down
  function popNums(x, y, items) {
    const box = $('pops'), st = $('stage');
    if (!box || !items.length) return;
    const W = st.clientWidth, H = st.clientHeight;
    const lineH = 34, top = Math.max(24, Math.min(H - items.length * lineH - 10, y - items.length * lineH - 8));
    const left = Math.max(70, Math.min(W - 70, x));
    items.forEach((it, i) => {
      const n = el('div', `pop ${it.cls}`, it.text);
      n.style.left = `${left}px`; n.style.top = `${top + i * lineH}px`;
      n.style.animationDelay = `${i * 0.14}s`;
      box.appendChild(n);
      setTimeout(() => n.remove(), 2300 + i * 140);
    });
  }

  // ---- スマホのメニュー ----
  function renderMenu(sim, soundOn) {
    const s = sim.s, cur = sim.seg();
    $('menu-sound-st').textContent = soundOn ? 'オン' : 'オフ';
    $('menu-tt').innerHTML = TIMETABLE.map(t => {
      const h = START_HOUR*60 + START_MIN + t.from, hm = `${Math.floor(h/60)}:${String(h%60).padStart(2,'0')}`;
      const cls = s.phase === 'prep' ? '' : t === cur ? 'now' : s.clock >= t.to ? 'done' : '';
      return `<li class="${cls}"><span>${hm}</span>${t.label}</li>`;
    }).join('');
    $('menu-placed').innerHTML = s.placed.length
      ? s.placed.map(id => `<span class="chip">${cardPic(id, 'sm')}${sim.support(id).name}</span>`).join('')
      : '<span class="chip none">なし</span>';
  }
  function setMenuOpen(open) {
    $('menu').classList.toggle('hidden', !open);
    $('menu-btn').setAttribute('aria-expanded', String(open));
    if (open) $('menu-x').focus(); else $('menu-btn').focus();
  }

  // pick：準備のあいだに押した子（その子に合うカードを光らせている）
  function renderPanel(sim, pick = null) {
    const s = sim.s, p = $('panel');
    const keepX = p.querySelector('.kids-prep')?.scrollLeft ?? 0;   // スマホの横並びは描き直しても位置を保つ
    p.replaceChildren();
    if (s.phase === 'prep') {
      // 支援カードは教室の場所に一覧で出す。ここは6人と、のこり pt と、始めるボタンだけ。
      p.appendChild(el('div','ph','<span>まず、6人を見る</span><small>押すと 合うカードが光る</small>'));
      // 1人1行にしてある。くわしいプロフィールは押せば出るので、ここでは長い文を出さない。
      const list = el('div','kids-prep');
      KIDS.forEach(k => {
        const row = el('div','kid slim' + (k.id === pick ? ' picked' : ''),
          `<div class="kn"><span>${k.name}</span><em>${k.profile.nigate}</em></div>`);
        row.onclick = () => handlers.onKid(k.id); list.appendChild(row);
      });
      p.appendChild(list);
      if (keepX) list.scrollLeft = keepX;
      // のこり pt と始めるボタンはパネルの下に貼り付ける。
      // 画面が低いと、一覧でボタンが折り返しの下へ落ちて、先に進めなくなる。
      const foot = el('div','prep-foot');
      foot.appendChild(el('div','pts big', `のこり ${sim.pointsLeft()} / ${PREP_POINTS} pt`));
      foot.appendChild(el('div','note',
        '置ける数には限りがあります。だれの、どの苦手に備えるかを選んでください。<br>' +
        '用意しておくと、その場で対応するより<b>先生の体力が減りません</b>。'));
      const go = el('button','go','とうこうを むかえる');
      go.onclick = handlers.onStart; foot.appendChild(go);
      p.appendChild(foot);
    } else {
      p.appendChild(el('div','ph','<span>子どもたち</span><small>安心感 / 参加度</small>'));
      const spotIds = s.ev ? s.ev.event.whos ?? [s.ev.event.who] : [];
      // 交流学級に行っている子は教室にいないので、札も出さない（3D の体も world.setVisible で消している）
      s.kids.filter(k => !k.kouryu).forEach(k => {
        const row = el('div','kid' + (spotIds.includes(k.id) ? ' spot' : ''));
        const st = k.kouryu ? 'こうりゅう' : STATE[k.status] || '';
        // 崩れていない子は、安心感で札を枠で囲む（黄色＝ようすを見て／ピンク＝おちついている）。崩れた子は状態を出す
        const word = st ? '' : RING_WORD[k.mark] || '';
        if (k.kouryu) row.classList.add('st-kouryu');
        else if (k.status) row.classList.add('st-' + k.status);
        else if (word) row.classList.add('ring-' + k.mark);
        row.innerHTML = `<div class="kn"><span>${k.name}${st ? `<small>（${st}）</small>` : word ? `<small class="rw">${word}</small>` : ''}</span><span class="mark">${MK[k.mark] || ''}</span></div>
          <div class="bars">
            <div class="row"><b>安心</b><span class="mini"><i style="width:${k.calm}%;background:var(--calm)"></i></span>${Math.round(k.calm)}</div>
            <div class="row"><b>参加</b><span class="mini"><i style="width:${k.engage}%;background:var(--engage)"></i></span>${Math.round(k.engage)}</div>
          </div>`;
        row.onclick = () => handlers.onKid(k.id);
        p.appendChild(row);
      });
      p.appendChild(el('div','hr'));
      p.appendChild(el('div','ph','<span>置いた支援</span>'));
      const box = el('div','placed');
      if (s.placed.length) s.placed.forEach(id => box.appendChild(el('span','chip', sim.support(id).name)));
      else box.appendChild(el('span','chip none','なし'));
      p.appendChild(box);
    }
  }

  function renderResPanel(resData) {
    const box = $('ev-res');
    if (!box) return;
    if (!resData) { box.classList.add('hidden'); box.replaceChildren(); return; }
    const fmt = v => v > 0 ? `+${v}` : v < 0 ? `\u2212${Math.abs(v)}` : '\u00b10';
    const ticks = [40, 50, 60, 70].map(t => `<i class="er-tick${t === 60 ? ' main' : ''}" style="left:${t}%"></i>`).join('');
    const barRow = (label, type, m) => {
      const dir = m.diff > 0 ? 'up' : m.diff < 0 ? 'down' : 'flat';
      const lo = Math.min(m.prev, m.now), hi = Math.max(m.prev, m.now), span = hi - lo;
      return `
        <div class="er-row ${type} ${dir}">
          <div class="er-left">
            <div class="er-lhead">
              <span class="er-label">${label}</span>
              <span class="er-vals">${m.prev} <em>\u2192</em> <b>${m.now}</b></span>
            </div>
            <div class="er-bar" role="img" aria-label="${label} ${m.prev}から${m.now}（${fmt(m.diff)}）">
              <span class="er-base" style="--p:${m.prev}%;--n:${m.now}%;--lo:${lo}%"></span>
              ${span > 0 ? `<span class="er-delta" style="--lo:${lo}%;--w:${span}%"></span>` : ''}
              ${ticks}
            </div>
          </div>
          <div class="er-num ${dir}">${fmt(m.diff)}</div>
        </div>`;
    };
    const kidsHtml = resData.kids.map(k => `
      <div class="er-card">
        <div class="er-kname">${k.name}</div>
        ${barRow('安心感', 'calm', k.calm)}
        ${barRow('参加度', 'engage', k.engage)}
      </div>`).join('');
    const st = resData.stamina;
    const stDiff = -st.cost;
    const stSpan = Math.max(0, st.prev - st.now);
    const stamHtml = `
      <div class="er-stam">
        <div class="er-sleft">
          <div class="er-lhead">
            <span class="er-label">先生の体力</span>
            <span class="er-vals">${st.prev} <em>\u2192</em> <b>${st.now}</b></span>
          </div>
          <div class="er-bar sm">
            <span class="er-base" style="--p:${st.prev}%;--n:${st.now}%;--lo:${st.now}%"></span>
            ${stSpan > 0 ? `<span class="er-delta" style="--lo:${st.now}%;--w:${stSpan}%"></span>` : ''}
          </div>
        </div>
        <div class="er-snum${st.cost > 0 ? ' down' : ''}">${st.cost > 0 ? `\u2212${st.cost}` : '\u00b10'}</div>
      </div>`;
    const tagsHtml = resData.tags?.length
      ? `<div class="er-tags">${resData.tags.map(t => `<span class="er-tag">${t}</span>`).join('')}</div>`
      : '';
    box.innerHTML = `<div class="er-kids${resData.kids.length > 1 ? ' two' : ''}">${kidsHtml}</div><div class="er-meta">${stamHtml}${tagsHtml}</div>`;
    box.classList.remove('hidden', 'er-anim');
    // 前の値 → 今の値 へ 0.5 秒で伸び縮みさせる
    requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('er-anim')));
  }

  // late：他の子に対応していたあいだに起きたできごと。本文の頭に赤字で添える（読み上げにも入る）
  // whos：できごと画面で右側に並べる子どもたち（1人または2人）。teacherSurprised：左側の先生の表情
  function setTalk({ name, id, look, title, text, sub, teacher, worried, late, whos, teacherSurprised, resData }) {
    $('speaker-name').textContent = name || '　';
    paintFace($('face'), id, look, teacher, worried);
    const evT = $('ev-face-teacher'), evKids = $('ev-kids');
    if (evT && evKids && whos?.length) {
      paintFace(evT, 'teacher', TEACHER, true, false, !!teacherSurprised);
      evKids.classList.toggle('two', whos.length > 1);
      evKids.replaceChildren();
      whos.forEach(w => {
        const box = el('div', 'ev-person ev-kid');
        const cv = document.createElement('canvas');
        cv.width = 256; cv.height = 256;
        paintFace(cv, w.id, w.look, false, !!w.worried);
        box.appendChild(cv);
        box.appendChild(el('div', 'ev-name', w.name));
        evKids.appendChild(box);
      });
    }
    renderResPanel(resData);
    $('talk').innerHTML = (title ? `【${title}】\n` : '')
                        + (late ? '<b class="late">他の子に対応していた間に、</b>' : '')
                        + text + (sub ? `<span class="sub">${sub}</span>` : '');
  }

  function setChoices(list) {
    const box = $('choices'); box.replaceChildren();
    list.forEach(c => {
      const tag = c.tag ? `<span class="tag${c.tagGray ? ' gray' : ''}">${c.tag}</span>` : '';
      const min = c.min ? `<span class="tag gray">${c.min}分</span>` : '';
      const b = el('button', c.next ? 'next' : c.disabled ? 'off' : '', (c.pic || '') + tag + min + c.label);
      if (c.disabled) {                  // 見えるが押せない。なぜ押せないかは読み上げと吹き出しで伝える
        b.disabled = true; b.title = c.why || '';
        if (c.why) b.setAttribute('aria-label', `${c.label}（${c.why}）`);
      } else b.onclick = c.onClick;
      box.appendChild(b);
    });
  }

  // pos は1点でも、2人のできごとの点の並びでもよい。2人なら真ん中を中心に、2人とも入る大きさにする
  function setSpot(pos) {
    const ps = [].concat(pos ?? []).filter(Boolean);
    if (!ps.length) { spot.style.display = 'none'; return; }
    const x = ps.reduce((a, p) => a + p.x, 0) / ps.length, y = ps.reduce((a, p) => a + p.y, 0) / ps.length;
    const scale = Math.min(1, (stage.clientWidth || 800) / 800);
    const r = Math.max(Math.round(140 * scale), ...ps.map(p => Math.hypot(p.x - x, p.y - y) + Math.round(90 * scale)));
    spot.style.display = 'block';
    spot.style.background = `radial-gradient(circle ${Math.round(r)}px at ${x}px ${y}px, rgba(255,226,160,.12) 0 38%, rgba(10,14,24,.72) 100%)`;
  }

  // そっと出る知らせ（ふさぎ込みなど、手を止めさせないもの）
  let flashT = 0;
  function flash(text) {
    const n = $('notice'); n.textContent = text; n.classList.remove('hidden');
    clearTimeout(flashT); flashT = setTimeout(() => n.classList.add('hidden'), 4200);
  }

  function setSound(on) { $('sound').classList.toggle('on', on); $('sound').innerHTML = on ? '&#9834;' : '&#9834;&#769;'; }

  function showResult(sim, onRestart) {
    const r = sim.result(), s = sim.s;
    const rows = s.log.map(l => {
      const badge = l.kind === 'prevent' ? '<span style="color:#7FD6A8">予防が効いた</span>'
                  : l.kind === 'onsite'  ? '<span style="color:#BFD6F7">その場でしのいだ</span>'
                  :                        '<span style="color:#E07A7A">つらくさせた</span>';
      return `<tr><td>${l.at}</td><td>${l.who}</td><td>${l.title}</td><td>${l.text}${l.min ? `<br><small style="color:#9FB3D0">${l.min}分かかった</small>` : ''}</td>
              <td>${badge}</td><td>-${l.st}</td></tr>`;
    }).join('');
    // 別室へ出した子・終わりまでクールダウンにいた子・交流学級にいた子は、教室の平均に入っていない。
    // 数字だけ見ると「悪化した」ように読めるので、どこにいたのかを添える。
    const WHERE = { out:'別室（T2が付きそった）', parked:'クールダウン（終わりまで）' };
    const whereOf = k => k.kouryu ? '交流学級（交流学級の先生が見ていた）' : WHERE[k.status];
    const outside = s.kids.filter(whereOf);
    const kidRows = s.kids.map(k => {
      const w = whereOf(k);
      return `<tr><td>${k.name}${w ? `<br><small style="color:#9FB3D0">${w}</small>` : ''}</td>`
           + `<td>${Math.round(k.calm)}</td>`
           + `<td>${w ? '<span style="color:#9FB3D0">—</span>' : Math.round(k.engage)}</td></tr>`;
    }).join('');
    const chips = (ids, cls = '') => ids.map(id => `<span class="chip${cls ? ' ' + cls : ''}">${cardPic(id, 'sm' + (cls ? ' gray' : ''))}${sim.support(id).name}`
                                                  + (cls ? `（${s.missed[id]}回）` : '') + '</span>').join('');
    const missed = Object.keys(s.missed).filter(id => !s.placed.includes(id)).sort((a, b) => s.missed[b] - s.missed[a]);
    const hints = r.hints.length
      ? `<h3>この結果になった理由</h3><ul class="hints">${r.hints.map(t => `<li>${t}</li>`).join('')}</ul>`
      : '';
    const gradeRule = GRADES.map(x => `${x.g} ${x.line}`).join(' ／ ') + ' 以上（安心感・参加度の両方とも）';
    const box = $('overlay-box');
    box.className = 'res-mode-simple';
    box.innerHTML = `
      <div class="res-simple" id="res-simple">
        ${r.over ? `<img class="og-over" src="${OOGOMA.over}" alt="打つ手が尽きて、立ちつくす先生">` : ''}
        <div class="res-grade-cap">1日の結果</div>
        <div class="res-grade g-${r.grade}" aria-label="ランク ${r.grade}">${r.grade}</div>
        <div class="res-rank${r.over ? ' over' : ''}">${r.rank}</div>
        <p class="res-note">${r.note}</p>
        <div class="res-acts">
          <button class="go" id="again" type="button">もう一度あそぶ</button>
          <button class="res-btn" id="res-detail-btn" type="button">くわしく見る</button>
        </div>
      </div>
      <div class="res-detail hidden" id="res-detail">
        <div class="res-dhead">
          <h2>くわしい結果（ランク ${r.grade}）</h2>
          <button class="res-close" id="res-detail-close" type="button">とじる</button>
        </div>
        <div class="res-nums">
          <div><span>安心感</span><b>${r.calm}</b></div>
          <div><span>参加度</span><b>${r.engage}</b></div>
          <div><span>先生の体力</span><b>${r.stamina}</b></div>
        </div>
        <p class="res-rule">ランクの基準：${gradeRule}</p>
        <div class="tally">
          <div>予防が効いた<b>${r.tally.prevent}</b>回</div>
          <div>その場でしのいだ<b>${r.tally.onsite}</b>回</div>
          <div>つらくさせた<b>${r.tally.bad}</b>回</div>
        </div>
        ${hints}
        <h3>置いた支援</h3>
        <div class="placed">${s.placed.length ? chips(s.placed) : '<span class="chip none">なし</span>'}</div>
        ${missed.length ? `<h3>あれば選べた支援（その対応が出た回数）</h3><div class="placed">${chips(missed, 'miss')}</div>` : ''}
        <h3>一人ひとりの終わりの状態</h3>
        <table class="rt"><tr><th>名前</th><th>安心感</th><th>参加度</th></tr>${kidRows}</table>
        <p class="rnote">${outside.length
          ? `教室の平均には、${outside.map(k => `${k.name}さん（${whereOf(k).replace(/（.*$/, '')}）`).join('・')}を入れていません。教室にいなかったためです。`
          : '教室の平均には、別室・クールダウン（終わりまで）・交流学級にいる子は入れません。'}</p>
        <h3>選んだ対応（${s.log.length}件）</h3>
        <table class="rt"><tr><th>時刻</th><th>対象</th><th>できごと</th><th>選んだ対応</th><th>結果</th><th>体力</th></tr>${rows}</table>
        <div class="hr"></div>
        <button class="res-btn wide" id="res-detail-close-b" type="button">とじる</button>
      </div>`;
    $('overlay').classList.remove('hidden');
    box.scrollTop = 0;
    const setDetail = show => {
      $('res-simple').classList.toggle('hidden', show);
      $('res-detail').classList.toggle('hidden', !show);
      box.className = show ? 'res-mode-detail' : 'res-mode-simple';
      box.scrollTop = 0;
      (show ? $('res-detail-close') : $('res-detail-btn'))?.focus();
    };
    $('res-detail-btn').onclick = () => setDetail(true);
    $('res-detail-close').onclick = () => setDetail(false);
    $('res-detail-close-b').onclick = () => setDetail(false);
    $('again').onclick = () => { $('overlay').classList.add('hidden'); onRestart(); };
  }

  return { renderTop, renderPanel, renderCards, cardLoaded, setTalk, setChoices, setSpot, setSound, showResult, flash, cutin, oogoma, popNums,
           renderMenu, setMenuOpen, TEACHER };
}
