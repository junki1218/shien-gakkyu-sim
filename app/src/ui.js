// 画面（上部バー・右パネル・セリフ欄・結果）
import { KIDS, SUPPORTS, TIMETABLE, PREP_POINTS, TEACHER, FACES_READY, FACES_WORRIED,
         START_HOUR, START_MIN, OOGOMA } from './data.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, html) => { const o = document.createElement(tag); if (cls) o.className = cls; if (html != null) o.innerHTML = html; return o; };
const MK = { focus:'\u266a', stop:'\u2026', lost:'?', hard:'!', rest:'z',
             away:'\u2192', down:'\u25bc', panic:'!!', out:'\u2015' };
const STATE = { away:'離席中', withdraw:'ふさぎ込み', panic:'パニック',
                cool:'クールダウン中', parked:'クールダウン（終わりまで）', out:'別室' };

// ---- 顔アイコン ----
// assets/faces/face_{id}.png があればそれを使い、無ければコードで描く。
// （画像は docs/画像生成指示書_顔アイコン.md のとおりに作って置く）
const faceImg = {};
const faceKey = (id, worried) => worried && FACES_WORRIED.includes(id) ? `${id}_worried` : id;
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
// 最初に読んでおく（セリフ欄が切り替わるたびに一瞬だけ簡易な顔が出るのを防ぐ）。
// 一度に投げると簡易なローカルサーバが接続を切ることがあるので、1枚ずつ順に読む。
export function preloadFaces() {
  const q = [];
  // 大ごまも先に読んでおく（出た瞬間に絵が欠けないように）。顔のあとに順に読む。
  const og = Object.values(OOGOMA);
  const nextOg = () => { const src = og.shift(); if (!src) return;
                         const im = new Image(); im.onload = im.onerror = nextOg; im.src = src; };
  if (!FACES_READY) { nextOg(); return; }
  [...KIDS.map(k => k.id), 'teacher'].forEach(id => {
    q.push(id);
    if (FACES_WORRIED.includes(id)) q.push(`${id}_worried`);
  });
  (function next() {
    const key = q.shift();
    if (!key) { nextOg(); return; }
    if (faceImg[key] !== undefined) { next(); return; }
    faceImg[key] = null;
    const im = new Image();
    im.onload  = () => { faceImg[key] = im; next(); };
    im.onerror = () => { faceImg[key] = false; next(); };
    im.src = `assets/faces/face_${key}.png`;
  })();
}

export function paintFace(cv, id, lk, teacher = false, worried = false) {
  const key = faceKey(id, worried);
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

export function createUI(handlers) {
  const stage = $('stage');
  const spot = el('div','spot');
  Object.assign(spot.style, { position:'absolute', inset:'0', pointerEvents:'none', display:'none', transition:'background .25s' });
  stage.appendChild(spot);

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
      ? s.placed.map(id => `<span class="chip">${sim.support(id).name}</span>`).join('')
      : '<span class="chip none">なし</span>';
  }
  function setMenuOpen(open) {
    $('menu').classList.toggle('hidden', !open);
    $('menu-btn').setAttribute('aria-expanded', String(open));
    if (open) $('menu-x').focus(); else $('menu-btn').focus();
  }

  function renderPanel(sim) {
    const s = sim.s, p = $('panel'); p.replaceChildren();
    if (s.phase === 'prep') {
      // 読む順番がだいじ。だれが何を苦手とするかを見てから、カードをえらぶ。
      // カードを先に置くと、1024×700 のような狭い画面では一覧が折り返しの下に隠れてしまう。
      p.appendChild(el('div','ph','<span>まず、6人を見る</span><small>押すと くわしく</small>'));
      // 1人1行にしてある。くわしいプロフィールは押せば出るので、ここでは長い文を出さない。
      // 画面の高さが700pxくらいだと、6人ぶんの説明文だけで支援カードが折り返しの下へ落ちる。
      KIDS.forEach(k => {
        const row = el('div','kid slim',
          `<div class="kn"><span>${k.name}</span><em>${k.profile.nigate}</em></div>`);
        row.onclick = () => handlers.onKid(k.id); p.appendChild(row);
      });
      p.appendChild(el('div','hr'));
      const h = el('div','ph','<span>支援カードを置く</span>');
      h.appendChild(el('span','pts', `のこり ${sim.pointsLeft()} / ${PREP_POINTS} pt`));
      p.appendChild(h);
      SUPPORTS.forEach(sp => {
        const on = sim.has(sp.id), afford = sp.cost <= sim.pointsLeft();
        const card = el('div','card' + (on ? ' on' : afford ? '' : ' off'));
        card.innerHTML = `<div class="cn"><span>${sp.name}</span><span class="cc">${sp.cost} pt</span></div>
                          <div class="cd">${sp.desc}</div>`;
        card.onclick = () => handlers.onToggle(sp.id);
        p.appendChild(card);
      });
      p.appendChild(el('div','note',
        '置ける数には限りがあります。だれの、どの苦手に備えるかを選んでください。<br>' +
        '用意しておくと、その場で対応するより<b>先生の体力が減りません</b>。'));
      // 始めるボタンはパネルの下に貼り付ける。
      // 画面が低いと、一覧とカードでボタンが折り返しの下へ落ちて、先に進めなくなる。
      const go = el('button','go stick','とうこうを むかえる');
      go.onclick = handlers.onStart; p.appendChild(go);
    } else {
      p.appendChild(el('div','ph','<span>子どもたち</span><small>安心感 / 参加度</small>'));
      const spotId = s.ev?.event.who;
      s.kids.forEach(k => {
        const row = el('div','kid' + (k.id === spotId ? ' spot' : ''));
        const st = STATE[k.status] || '';
        if (k.status) row.classList.add('st-' + k.status);
        row.innerHTML = `<div class="kn"><span>${k.name}${st ? `<small>（${st}）</small>` : ''}</span><span class="mark">${MK[k.mark] || ''}</span></div>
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

  // late：他の子に対応していたあいだに起きたできごと。本文の頭に赤字で添える（読み上げにも入る）
  function setTalk({ name, id, look, title, text, sub, teacher, worried, late }) {
    $('speaker-name').textContent = name || '　';
    paintFace($('face'), id, look, teacher, worried);
    $('talk').innerHTML = (title ? `【${title}】\n` : '')
                        + (late ? '<b class="late">他の子に対応していた間に、</b>' : '')
                        + text + (sub ? `<span class="sub">${sub}</span>` : '');
  }

  function setChoices(list) {
    const box = $('choices'); box.replaceChildren();
    list.forEach(c => {
      const tag = c.tag ? `<span class="tag${c.tagGray ? ' gray' : ''}">${c.tag}</span>` : '';
      const min = c.min ? `<span class="tag gray">${c.min}分</span>` : '';
      const b = el('button', c.next ? 'next' : c.disabled ? 'off' : '', tag + min + c.label);
      if (c.disabled) {                  // 見えるが押せない。なぜ押せないかは読み上げと吹き出しで伝える
        b.disabled = true; b.title = c.why || '';
        if (c.why) b.setAttribute('aria-label', `${c.label}（${c.why}）`);
      } else b.onclick = c.onClick;
      box.appendChild(b);
    });
  }

  function setSpot(pos) {
    if (!pos) { spot.style.display = 'none'; return; }
    spot.style.display = 'block';
    spot.style.background = `radial-gradient(circle 140px at ${pos.x}px ${pos.y}px, rgba(255,226,160,.12) 0 38%, rgba(10,14,24,.72) 100%)`;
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
    // 別室へ出した子と、終わりまでクールダウンにいた子は、教室の平均に入っていない。
    // 数字だけ見ると「悪化した」ように読めるので、どこにいたのかを添える。
    const WHERE = { out:'別室（T2が付きそった）', parked:'クールダウン（終わりまで）' };
    const kidRows = s.kids.map(k => {
      const w = WHERE[k.status];
      return `<tr><td>${k.name}${w ? `<br><small style="color:#9FB3D0">${w}</small>` : ''}</td>`
           + `<td>${Math.round(k.calm)}</td>`
           + `<td>${w ? '<span style="color:#9FB3D0">—</span>' : Math.round(k.engage)}</td></tr>`;
    }).join('');
    const hints = r.hints.length
      ? `<h3>この結果になった理由</h3><ul class="hints">${r.hints.map(t => `<li>${t}</li>`).join('')}</ul>`
      : '';
    $('overlay-box').innerHTML = `
      ${r.over ? `<img class="og-over" src="${OOGOMA.over}" alt="打つ手が尽きて、立ちつくす先生">` : ''}
      <h2 class="${r.over ? 'over' : ''}">${r.over ? 'ゲームオーバー' : r.cleared ? 'クリア' : '1日のおわり'}：安心感 ${r.calm} ／ 参加度 ${r.engage} ／ 先生の体力 ${r.stamina}</h2>
      <div class="rank">${r.over ? '' : r.rank + `（クリアは安心感・参加度の両方が ${r.line} 以上）<br>`}${r.note}</div>
      <div class="tally">
        <div>予防が効いた<b>${r.tally.prevent}</b>回</div>
        <div>その場でしのいだ<b>${r.tally.onsite}</b>回</div>
        <div>つらくさせた<b>${r.tally.bad}</b>回</div>
      </div>
      ${hints}
      <h3>置いた支援</h3>
      <div class="placed">${s.placed.length ? s.placed.map(id=>`<span class="chip">${sim.support(id).name}</span>`).join('') : '<span class="chip none">なし</span>'}</div>
      <h3>一人ひとりの終わりの状態</h3>
      <table class="rt"><tr><th>名前</th><th>安心感</th><th>参加度</th></tr>${kidRows}</table>
      <p class="rnote">教室の平均には、別室とクールダウン（終わりまで）の子は入れていません。</p>
      <h3>選んだ対応（${s.log.length}件）</h3>
      <table class="rt"><tr><th>時刻</th><th>対象</th><th>できごと</th><th>選んだ対応</th><th>結果</th><th>体力</th></tr>${rows}</table>
      <div class="hr"></div>
      <button class="go" id="again">もう一度、準備からやる</button>`;
    $('overlay').classList.remove('hidden');
    $('again').onclick = () => { $('overlay').classList.add('hidden'); onRestart(); };
  }

  return { renderTop, renderPanel, setTalk, setChoices, setSpot, setSound, showResult, flash, cutin, oogoma, popNums,
           renderMenu, setMenuOpen, TEACHER };
}
