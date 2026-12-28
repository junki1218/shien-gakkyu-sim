// 画面（上部バー・右パネル・セリフ欄・結果）
// 場面（支援学級／保育園）のデータは createUI(D) で受け取る。ここの変数は、その場面のもの
let KIDS, SUPPORTS, TIMETABLE, DAY_MINUTES, PREP_POINTS, TEACHER, FACES_READY, FACES_WORRIED,
    START_HOUR, START_MIN, OOGOMA, OOGOMA_LABEL, CARDS_READY, TRAIT_LABEL, GRADES, REQUESTS, REQUEST_LOSS, W;
function useScene(D) {
  ({ KIDS, SUPPORTS, TIMETABLE, DAY_MINUTES, PREP_POINTS, TEACHER, FACES_READY, FACES_WORRIED,
     START_HOUR, START_MIN, OOGOMA, OOGOMA_LABEL, CARDS_READY, TRAIT_LABEL, GRADES, REQUESTS = [], REQUEST_LOSS = 0, WORDS: W } = D);
  // 保護者から申請のあった支援を、一覧のはじめに並べる
  SUPPORTS = [...SUPPORTS].sort((a, b) => !!requestOf(b.id) - !!requestOf(a.id));
}

const $ = id => document.getElementById(id);
const el = (tag, cls, html) => { const o = document.createElement(tag); if (cls) o.className = cls; if (html != null) o.innerHTML = html; return o; };
// 崩れた状態だけ記号を出す。安心感の高い・低いは札の枠（黄色・ピンク）と小さな言葉で出す
const MK = { rest:'z', away:'\u2192', down:'\u25bc', panic:'!!', out:'\u2015' };
const RING_WORD = { yellow:'ようすを見て', pink:'おちついている' };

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
const requestOf = id => REQUESTS.find(x => x.id === id);
const nameOf = id => KIDS.find(k => k.id === id).name;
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
  if (faceImg[key] === false && key !== id && faceImg[id]) { draw(faceImg[id]); return; }   // こまった顔が無ければ、ふつうの顔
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

// 一覧の小さな顔。絵がまだ無い子は、描いた顔を絵にして使う（いちど作ったら使い回す）
const drawn = {};
export function faceTag(id, worried = false, cls = 'kface') {
  const key = faceKey(id, worried);
  let src = `assets/faces/face_${key}.png`;
  if (faceImg[key] === false) {
    if (worried && faceImg[id]) src = `assets/faces/face_${id}.png`;
    else {
      if (!drawn[id]) {
        const cv = document.createElement('canvas'); cv.width = cv.height = 128;
        paintFace(cv, id, KIDS.find(k => k.id === id)?.look);
        drawn[id] = cv.toDataURL();
      }
      src = drawn[id];
    }
  }
  return `<img class="${cls}" src="${src}" alt="" draggable="false">`;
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

// 画面が切り替わった直後の押しまちがいを受けない。2度押しの2回目が、下から出てきたボタンに当たるのを防ぐ。
// 押した時刻（timeStamp）で見るので、画面を作るあいだ止まっていても効く。プログラムからの click は通す
export function quietTaps(root, ms = 350) {
  if (!root.quietUntil) root.addEventListener('click', e => {
    if (e.isTrusted && e.timeStamp < root.quietUntil) { e.stopPropagation(); e.preventDefault(); }
  }, true);
  root.quietUntil = performance.now() + ms;
}

// ---- 数値のポップ（本編と、保護者との面談で共通）----
// 数値の変化を画面全体のまんなかに大きな丸文字でポップに出す（見るだけ。押す操作はじゃましない）。
// 項目ごとに 0.12秒ずらし、ぜんぶで約 1.4秒で消える。上がったときだけ星・丸が10個はじける。
// groups：[{ name, items:[{ label, val, up, cls }] }]／stam：下に小さく出す1項目／names：だれの数かを名前の札で出す
const BP_SPARKS = [
  { tx:'-2.05em', ty:'-0.78em', s:'0.22em', r:'-40deg', star:1, sd:0.00 },
  { tx:'-1.15em', ty:'-0.98em', s:'0.15em', r:'20deg',  star:0, sd:0.03 },
  { tx:'0.10em',  ty:'-1.02em', s:'0.20em', r:'35deg',  star:1, sd:0.01 },
  { tx:'1.25em',  ty:'-0.92em', s:'0.16em', r:'-25deg', star:0, sd:0.04 },
  { tx:'2.10em',  ty:'-0.70em', s:'0.23em', r:'48deg',  star:1, sd:0.02 },
  { tx:'2.25em',  ty:'0.12em',  s:'0.14em', r:'15deg',  star:0, sd:0.05 },
  { tx:'1.85em',  ty:'0.82em',  s:'0.21em', r:'-35deg', star:1, sd:0.01 },
  { tx:'0.55em',  ty:'0.95em',  s:'0.15em', r:'28deg',  star:0, sd:0.04 },
  { tx:'-0.85em', ty:'0.92em',  s:'0.20em', r:'42deg',  star:1, sd:0.02 },
  { tx:'-2.15em', ty:'0.62em',  s:'0.15em', r:'-20deg', star:0, sd:0.03 },
];
let bigPopT = 0;
export function clearPopNumbers() {
  clearTimeout(bigPopT); bigPopT = 0;
  const box = $('bigpops');
  if (box) box.replaceChildren();
}
export function popNumbers(groups, { stam = null, names = false } = {}) {
  clearPopNumbers();
  const box = $('bigpops');
  const total = groups.reduce((n, g) => n + g.items.length, 0) + (stam ? 1 : 0);
  if (!box || !total) return;

  const step = 0.12;
  const dur = Math.max(0.92, +(1.4 - (total - 1) * step).toFixed(2));
  const fmt = v => v > 0 ? `+${v}` : `\u2212${Math.abs(v)}`;
  let idx = 0;

  const makeItem = it => {
    const d = +(idx++ * step).toFixed(2);
    const sparks = it.up
      ? `<span class="bp-sparks">${BP_SPARKS.map((sp, i) =>
          `<i class="bp-spark ${sp.star ? 'star' : 'dot'} c${i % 3}" style="--tx:${sp.tx};--ty:${sp.ty};--s:${sp.s};--rot:${sp.r};--sd:${sp.sd}s"></i>`
        ).join('')}</span>`
      : '';
    const node = el('div', `bp-item ${it.cls} ${it.up ? 'bp-up' : 'bp-down'}${it.stam ? ' bp-stam' : ''}`,
      `${sparks}<span class="bp-lbl">${it.label}</span><span class="bp-num">${fmt(it.val)}</span>`);
    node.style.setProperty('--d', `${d}s`);
    node.style.setProperty('--dur', `${dur}s`);
    return node;
  };

  const stageEl = el('div', 'bp-stage');
  if (groups.length) {
    const kidsWrap = el('div', `bp-kids${groups.length > 1 ? ' two' : ''}`);
    for (const g of groups) {
      const gEl = el('div', 'bp-kid');
      const startIdx = idx;
      if (names) {
        const nm = el('div', 'bp-kname', g.name);
        nm.style.setProperty('--d', `${+(startIdx * step).toFixed(2)}s`);
        nm.style.setProperty('--ndur', `${+(dur + (g.items.length - 1) * step).toFixed(2)}s`);
        gEl.appendChild(nm);
      }
      g.items.forEach(it => gEl.appendChild(makeItem(it)));
      kidsWrap.appendChild(gEl);
    }
    stageEl.appendChild(kidsWrap);
  }
  if (stam) stageEl.appendChild(makeItem(stam));
  box.appendChild(stageEl);
  bigPopT = setTimeout(clearPopNumbers, Math.round((dur + (total - 1) * step + 0.12) * 1000));
}

export function createUI(D, handlers) {
  useScene(D);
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
    const ask = requestOf(sp.id);
    btn.innerHTML = `<span class="sc-pic">${cardPic(sp.id)}</span>`
      + (ask ? `<span class="sc-req"><i>${nameOf(ask.who)}さんの</i>保護者から申請</span>` : '')
      + `<span class="sc-name">${sp.name}</span>`
      + `<span class="sc-short">${sp.short}</span>`
      + `<span class="sc-meta"><span class="sc-pt">${sp.cost} pt</span></span>`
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
      dot.classList.toggle('ask', !!ask);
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
    viewBtn.textContent = peek ? 'カードの一覧に もどる' : W.peek;
  }
  viewBtn.onclick = () => { peek = !peek; applyPeek(); };
  applyPeek();

  // 押した子（pick）に合うカードを光らせる。合わないことがある子なら、そう書く（色だけに頼らない）
  function renderCards(sim, pick) {
    const left = sim.pointsLeft(), kid = pick ? KIDS.find(k => k.id === pick) : null;
    let firstFit = -1;
    SUPPORTS.forEach((sp, i) => {
      const c = cells[sp.id], on = sim.has(sp.id), poor = !on && sp.cost > left;
      const harm = !!kid && !!sp.harm?.includes(kid.id);
      const fit = !!kid && !harm && sp.tags.some(t => kid.traits.includes(t));
      if (fit && firstFit < 0) firstFit = i;
      c.cell.className = 'scell' + (requestOf(sp.id) ? ' ask' : '') + (on ? ' on' : '') + (poor ? ' poor' : '') + (fit ? ' glow' : '') + (harm ? ' harm' : '');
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
    const harms = KIDS.filter(k => sp.harm?.includes(k.id)), ask = requestOf(id);
    $('ci-body').innerHTML = `
      <div class="ci-head">${cardPic(id, 'lg')}<h3 id="ci-name">${sp.name}</h3><span class="sc-pt">${sp.cost} pt</span></div>
      <p class="ci-desc">${sp.desc}</p>
      ${ask ? `<div class="ci-ask"><b>${nameOf(ask.who)}さんの 保護者からの申請</b><p>「${ask.text}」</p><small>本人・保護者と話し合って、用意すると決めたもの。用意しないと、おわりの成績で −${REQUEST_LOSS}点</small></div>` : ''}
      <div class="ci-row"><b>効く苦手</b>${sp.tags.map(t => `<span class="sc-tag">${TRAIT_LABEL[t] ?? t}</span>`).join(' ')}</div>
      <div class="ci-row"><b>効く子</b>${fits.length ? fits.map(k => k.name + 'さん').join('・') : W.noFit}</div>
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

  $('btn-pause')?.addEventListener('click', () => handlers.onPause());
  $('btn-fast')?.addEventListener('click', () => handlers.onFast());
  $('sound').addEventListener('click', handlers.onSound);

  function renderTop(sim) {
    const s = sim.s;
    $('clock').textContent = sim.timeLabel();
    const cur = sim.seg();
    const prog = $('day-progress-bar');
    if (prog) {
      const pct = s.phase === 'prep' ? 0 : Math.max(0, Math.min(100, (s.clock / DAY_MINUTES) * 100));
      prog.style.width = pct.toFixed(1) + '%';
    }
    const c = sim.avg('calm'), e = sim.avg('engage'), st = Math.round(s.stamina);
    $('gauge-calm').style.width = c + '%';   $('gnum-calm').textContent = c;
    $('gauge-engage').style.width = e + '%'; $('gnum-engage').textContent = e;
    const g = $('gauge-stamina');
    g.style.width = st + '%'; g.className = st < 35 ? 'low' : 'stamina';
    $('gnum-stamina').textContent = st;
    const bp = $('btn-pause'), bf = $('btn-fast');
    if (bp) {
      const paused = s.speed === 0;
      bp.innerHTML = paused ? '&#9654;' : '&#10073;&#10073;';
      bp.title = paused ? '再生' : '一時停止';
      bp.setAttribute('aria-label', paused ? '再生' : '一時停止');
      bp.classList.toggle('on', paused);
    }
    if (bf) {
      const fast = s.speed === 2;
      bf.classList.toggle('on', fast);
      bf.setAttribute('aria-pressed', String(fast));
    }
    const badge = $('paused-badge');
    if (sim.skipping()) { badge.classList.remove('hidden'); badge.classList.add('skip'); badge.textContent = '対応中… 時間が進んでいます'; }
    else {
      badge.classList.remove('skip'); badge.textContent = '一時停止中';
      badge.classList.toggle('hidden', !(s.phase === 'event' || (s.phase === 'play' && s.speed === 0)));
    }
    $('now-seg').textContent = s.phase === 'prep' ? '準備' : s.phase === 'result' ? 'おわり' : cur.label;
    // CSS が画面の段階ごとに並べ方を変えるための印（prep / play / event / result）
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

  // できごとの前ぶれ：画面を暗くして「イベント」の看板をおろす。かくれているあいだに onOpen で中身を入れ替え、明るくする。
  // 押すと すぐ始まる。時間割のカットインと重なるときは、delay だけ待ってから出す。
  function eventBoard({ delay = 0, onDrop, onOpen }) {
    const b = $('evboard');
    let opened = false;
    const open = () => {
      if (opened) return; opened = true;
      clearTimeout(t1); clearTimeout(t2);
      removeEventListener('keydown', key, true); b.onclick = null;
      onOpen();
      b.classList.add('out');
      setTimeout(() => { b.classList.add('hidden'); b.classList.remove('show', 'out'); }, 260);
    };
    // 下にかくれている古いボタンに、キーが届かないようにする
    const key = e => { e.preventDefault(); e.stopPropagation(); if (['Enter', ' ', 'Escape'].includes(e.key) && !e.repeat) open(); };
    b.classList.remove('hidden', 'show', 'out');
    const t1 = setTimeout(() => { b.classList.add('show'); onDrop && onDrop(); }, delay);
    const t2 = setTimeout(open, delay + 1350);
    b.onclick = open;
    addEventListener('keydown', key, true);
  }

  // 大ごま：崩れた瞬間を、教室の上に大きく見せる。見るだけで、押す操作はじゃましない。
  // 一時停止や早送りとは関係なく、約2秒で消える。
  let ogT = 0;
  function oogoma(kind, name = '') {
    const src = OOGOMA[kind], c = $('oogoma');
    if (!src || !c) return;
    const label = (OOGOMA_LABEL ?? { away:'離席', withdraw:'ふさぎ込み', panic:'パニック' })[kind] || '';
    c.innerHTML = `<img src="${src}" alt="${name ? name + 'さん ' : ''}${label}">`
                + (OOGOMA_LABEL ? `<b class="og-word">${label}</b>` : '')          // 絵に文字が入っていない場面は、画面で重ねる
                + (name ? `<span class="og-name">${name}さん</span>` : '');
    c.querySelector('img').onerror = e => e.target.remove();                    // 絵が無くても、ことばだけは出す
    c.className = `oogoma og-${kind}`; void c.offsetWidth;   // 続けて起きても、頭から出し直す
    c.classList.add('show');
    clearTimeout(ogT); ogT = setTimeout(() => c.classList.remove('show'), 2100);
  }

  const clearBigPop = clearPopNumbers;
  function bigPop(resData) {
    if (!resData) { clearBigPop(); return; }
    const groups = [];
    for (const k of resData.kids) {
      const items = [];
      if (k.calm.diff !== 0) items.push({
        label:'安心感', val:k.calm.diff, up:k.calm.diff > 0,
        cls:k.calm.diff > 0 ? 'calm-up' : 'calm-down',
      });
      if (k.engage.diff !== 0) items.push({
        label:'参加度', val:k.engage.diff, up:k.engage.diff > 0,
        cls:k.engage.diff > 0 ? 'engage-up' : 'engage-down',
      });
      if (items.length) groups.push({ name:k.name, items });
    }
    const stam = resData.stamina?.cost > 0
      ? { label:'体力', val:-resData.stamina.cost, up:false, cls:'stamina-down', stam:true }
      : null;
    popNumbers(groups, { stam, names: resData.kids.length > 1 });
  }

  // ---- スマホのメニュー ----
  function renderMenu(sim, soundOn) {
    const s = sim.s, cur = sim.seg();
    $('menu-sound-st').textContent = soundOn ? 'オン' : 'オフ';
    $('menu-tt').previousElementSibling.textContent = W.timetable;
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
  const eight = KIDS.length > 6;
  const kidCls = k => !eight ? '' : k.quiet ? ' mini' : ' main';
  $('app').classList.toggle('eight', eight);
  function renderPanel(sim, pick = null) {
    const s = sim.s, p = $('panel');
    const keepX = p.querySelector('.kids-prep')?.scrollLeft ?? 0;   // 横スクロール時は位置を保つ
    p.replaceChildren();
    if (s.phase === 'prep') {
      // 支援カードは教室の場所に一覧で出す。ここは6人と、のこり pt と、始めるボタンだけ。
      p.appendChild(el('div','ph','<span>'+W.roster+'</span>'));
      const list = el('div','kids-prep');
      KIDS.forEach(k => {
        const row = el('button','kid slim' + kidCls(k) + (k.id === pick ? ' picked' : ''),
          `${faceTag(k.id)}<span class="kname">${k.name}</span>`);
        row.type = 'button';
        row.setAttribute('aria-pressed', String(k.id === pick));
        row.onclick = () => handlers.onKid(k.id); list.appendChild(row);
      });
      p.appendChild(list);
      if (keepX) list.scrollLeft = keepX;
      const foot = el('div','prep-foot');
      const asked = sim.requests(), got = asked.filter(r => r.ok).length;
      foot.appendChild(el('div','pts big', `<span>のこり ${sim.pointsLeft()} / ${PREP_POINTS} pt</span>`
        + (asked.length ? `<span class="pt-ask${got === asked.length ? ' done' : ''}">申請 ${got} / ${asked.length}${got === asked.length ? ' ✓' : ''}</span>` : '')));
      const go = el('button','go prep-go',W.start);
      go.type = 'button';
      go.onclick = handlers.onStart; foot.appendChild(go);
      p.appendChild(foot);
    } else {
      p.appendChild(el('div','ph','<span>'+W.kids+'</span>'));
      const spotIds = s.ev ? s.ev.event.whos ?? [s.ev.event.who] : [];
      // 交流学級に行っている子は教室にいないので、札も出さない（3D の体も world.setVisible で消している）
      s.kids.filter(k => !k.kouryu).forEach(k => {
        const row = el('button','kid play-kid' + kidCls(k) + (spotIds.includes(k.id) ? ' spot' : ''));
        row.type = 'button';
        const st = k.kouryu ? 'こうりゅう' : W.state[k.status] || '';
        // 崩れていない子は、安心感で札を枠で囲む（黄色＝ようすを見て／ピンク＝おちついている）。崩れた子は状態を出す
        const ring = st ? '' : RING_WORD[k.mark] || '';
        const word = !ring || !eight ? ring : k.mark === 'yellow' ? '見て！' : '';   // 8人のときは札が小さいので、見に行ってほしいときだけ短く
        if (k.kouryu) row.classList.add('st-kouryu');
        else if (k.status) row.classList.add('st-' + k.status);
        else if (ring) row.classList.add('ring-' + k.mark);
        const badgeHtml = st ? `<span class="kstat st">${MK[k.mark] ? MK[k.mark] + ' ' : ''}${st}</span>`
                        : word ? `<span class="kstat rw">${word}</span>` : '';
        row.setAttribute('aria-label', `${k.name}${st ? ' ' + st : word ? ' ' + word : ''}`);
        row.innerHTML = `
          <div class="ktop">
            ${faceTag(k.id, !!k.status)}
            <div class="kinfo">
              <div class="kname">${k.name}</div>
              ${badgeHtml}
            </div>
          </div>
          <div class="kbar" aria-hidden="true"><i style="width:${Math.round(k.calm)}%"></i></div>`
          + (eight && !k.quiet ? `<div class="kbar eng" aria-hidden="true"><i style="width:${Math.round(k.engage)}%"></i></div>` : '');
        row.onclick = () => handlers.onKid(k.id);
        p.appendChild(row);
      });
    }
  }

  function renderResPanel(resData) {
    const box = $('ev-res');
    if (!box) return;
    if (!resData) { clearBigPop(); box.classList.add('hidden'); box.replaceChildren(); return; }
    const fmt = v => v > 0 ? `+${v}` : v < 0 ? `\u2212${Math.abs(v)}` : '\u00b10';
    const barRow = (label, type, m) => {
      const dir = m.diff > 0 ? 'up' : m.diff < 0 ? 'down' : 'flat';
      const lo = Math.min(m.prev, m.now), hi = Math.max(m.prev, m.now), span = hi - lo;
      return `
        <div class="er-row ${type} ${dir}">
          <div class="er-left">
            <div class="er-lhead">
              <span class="er-label">${label}</span>
            </div>
            <div class="er-bar" role="img" aria-label="${label} ${fmt(m.diff)}">
              <span class="er-base" style="--p:${m.prev}%;--n:${m.now}%;--lo:${lo}%"></span>
              ${span > 0 ? `<span class="er-delta" style="--lo:${lo}%;--w:${span}%"></span>` : ''}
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
    const stSpan = Math.max(0, st.prev - st.now);
    const stamHtml = `
      <div class="er-stam">
        <div class="er-sleft">
          <div class="er-lhead">
            <span class="er-label">先生の体力</span>
          </div>
          <div class="er-bar sm" role="img" aria-label="先生の体力 ${st.cost > 0 ? `\u2212${st.cost}` : '\u00b10'}">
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
  function setTalk({ name, id, look, title, text, sub, teacher, worried, late, whos, teacherSurprised, resData, profile }) {
    $('speaker-name').textContent = name || '　';
    paintFace($('face'), id, look, teacher, worried);
    const dlg = $('dialogue');
    if (dlg) dlg.classList.toggle('is-profile', !!profile);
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
    const talk = $('talk');
    if (profile) {
      const barsHtml = profile.showBars ? `
        <div class="prof-bars">
          <div class="pbar-row"><span class="pbar-lbl">安心感</span><span class="pbar"><i class="calm" style="width:${profile.calm}%"></i></span><b class="pbar-num">${profile.calm}</b></div>
          <div class="pbar-row"><span class="pbar-lbl">参加度</span><span class="pbar"><i class="engage" style="width:${profile.engage}%"></i></span><b class="pbar-num">${profile.engage}</b></div>
        </div>` : '';
      talk.innerHTML = `
        <div class="prof">
          ${profile.where ? `<div class="prof-where">${profile.where}</div>` : ''}
          <div class="prof-main">
            <div><b>にがて：</b>${profile.nigate}</div>
            <div><b>落ち着ける方法：</b>${profile.ochitsuku}</div>
            ${profile.ask ? `<div class="prof-ask"><b>保護者からの申請：</b>${profile.ask}</div>` : ''}
          </div>
          ${barsHtml}
          <div class="prof-more-wrap">
            <button type="button" class="prof-more-btn" aria-expanded="false">くわしく見る</button>
            <div class="prof-more-body hidden">
              <div><b>すきなこと：</b>${profile.suki}</div>
              <div><b>伝え方：</b>${profile.tsutae}</div>
              <div><b>合う支援：</b>いま ${profile.fitCount} 個</div>
            </div>
          </div>
          ${profile.why ? `<div class="prof-why">${profile.why}</div>` : ''}
        </div>`;
      const moreBtn = talk.querySelector('.prof-more-btn');
      const moreBody = talk.querySelector('.prof-more-body');
      if (moreBtn && moreBody) {
        moreBtn.onclick = () => {
          const open = moreBody.classList.contains('hidden');
          moreBody.classList.toggle('hidden', !open);
          moreBtn.setAttribute('aria-expanded', String(open));
          moreBtn.textContent = open ? 'とじる' : 'くわしく見る';
          if (handlers.onLayoutChange) handlers.onLayoutChange();
        };
      }
      return;
    }
    talk.innerHTML = (title ? `<div class="talk-title">${title}</div>` : '')
                   + `<div class="talk-body">`
                   + (late ? '<b class="late">他の子に対応していた間に、</b>' : '')
                   + text + `</div>`
                   + (sub ? `<span class="sub">${sub}</span>` : '');
  }

  function setChoices(list, locked = []) {
    const box = $('choices'); box.replaceChildren(); quietTaps(box);
    list.forEach(c => {
      const tag = c.tag ? `<span class="tag${c.tagGray ? ' gray' : ''}">${c.tag}</span>` : '';
      const min = c.min ? `<span class="tag gray">${c.min}分</span>` : '';
      const cls = c.subBtn ? 'sub-btn' : c.next ? 'next' : c.disabled ? 'off' : '';
      const b = el('button', cls, (c.pic || '') + tag + min + c.label);
      b.type = 'button';
      if (c.disabled) {
        b.disabled = true; b.title = c.why || '';
        if (c.why) b.setAttribute('aria-label', `${c.label}（${c.why}）`);
      } else b.onclick = c.onClick;
      box.appendChild(b);
    });
    if (locked.length) {
      const wrap = el('div', 'ev-locked');
      locked.forEach(row => {
        const line = el('div', 'ev-locked-line');
        const itemsHtml = row.items.map(it => `<span class="ev-locked-item">${it.pic || ''}${it.name}</span>`).join('<span class="ev-locked-sep">・</span>');
        line.innerHTML = `<span class="ev-locked-pre">${row.prefix}</span>${itemsHtml}`;
        wrap.appendChild(line);
      });
      box.appendChild(wrap);
    }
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
    clearBigPop();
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
    const WHERE = { out:W.outBy, parked:W.parkedBy };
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
    const gradeRule = GRADES.map(x => `${x.g} ${x.line}`).join(' ／ ') + ' 以上（安心感・参加度の両方とも）'
                    + (r.loss ? `。申請の減点 −${r.loss} を引いた数で決まる` : '');
    const got = r.asked.filter(q => q.ok).length;
    const askLine = !r.asked.length ? '' : r.loss
      ? `<p class="res-ask ng">保護者からの申請：${got ? `${r.asked.length}つのうち ${got}つだけ 用意した` : '1つも 用意しなかった'}<b>−${r.loss}点</b></p>`
      : `<p class="res-ask">保護者からの申請は、${r.asked.length}つとも 用意した</p>`;
    const askRows = r.asked.map(q => `<li class="${q.ok ? 'ok' : 'ng'}">${cardPic(q.id, 'sm' + (q.ok ? '' : ' gray'))}<span>${sim.support(q.id).name}<small>${nameOf(q.who)}さん</small></span>`
                                      + `<em>${q.ok ? '✓ 用意した' : `用意しなかった −${REQUEST_LOSS}`}</em></li>`).join('');
    const box = $('overlay-box');
    box.className = 'res-mode-simple';
    box.innerHTML = `
      <div class="res-simple" id="res-simple">
        ${r.over ? `<img class="og-over" src="${OOGOMA.over}" alt="打つ手が尽きて、立ちつくす先生">` : ''}
        <div class="res-grade-cap">1時間目までの結果</div>
        <div class="res-grade g-${r.grade}" aria-label="ランク ${r.grade}">${r.grade}</div>
        <div class="res-rank${r.over ? ' over' : ''}">${r.rank}</div>
        ${D.ending ? `<p class="res-end">${D.ending(s.kids, r.room)}</p>` : ''}
        ${askLine}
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
        <div class="res-nums${r.loss ? ' four' : ''}">
          <div><span>安心感</span><b>${r.calm}</b></div>
          <div><span>参加度</span><b>${r.engage}</b></div>
          <div><span>先生の体力</span><b>${r.stamina}</b></div>
          ${r.loss ? `<div class="loss"><span>申請の減点</span><b>−${r.loss}</b></div>` : ''}
        </div>
        <p class="res-rule">ランクの基準：${gradeRule}</p>
        <div class="tally">
          <div>予防が効いた<b>${r.tally.prevent}</b>回</div>
          <div>その場でしのいだ<b>${r.tally.onsite}</b>回</div>
          <div>つらくさせた<b>${r.tally.bad}</b>回</div>
        </div>
        ${hints}
        ${askRows ? `<h3>保護者からの申請（合理的配慮）</h3><ul class="ask-list">${askRows}</ul>` : ''}
        <h3>置いた支援</h3>
        <div class="placed">${s.placed.length ? chips(s.placed) : '<span class="chip none">なし</span>'}</div>
        ${missed.length ? `<h3>あれば選べた支援（その対応が出た回数）</h3><div class="placed">${chips(missed, 'miss')}</div>` : ''}
        <h3>一人ひとりの終わりの状態</h3>
        <table class="rt"><tr><th>名前</th><th>安心感</th><th>参加度</th></tr>${kidRows}</table>
        <p class="rnote">${outside.length
          ? `${W.avgOf}には、${outside.map(k => `${k.name}さん（${whereOf(k).replace(/（.*$/, '')}）`).join('・')}を入れていません。${W.room}にいなかったためです。`
          : W.avgNote}</p>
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

  return { renderTop, renderPanel, renderCards, cardLoaded, setTalk, setChoices, setSpot, setSound, showResult, flash, cutin, eventBoard, oogoma, bigPop, clearBigPop,
           renderMenu, setMenuOpen, TEACHER };
}
