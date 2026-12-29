// 保護者との面談（会話ゲーム）の画面。台本は data-mendan.js、進行と採点は mendan-core.js。
// 場面えらび（#scene-pick）の上に重ねて開き、閉じると場面えらびへ戻る。
import { PARENTS, CASES, MENDAN_SOURCES, keepWords } from './data-mendan.js';
import { createTalk } from './mendan-core.js';
import { popNumbers, clearPopNumbers, quietTaps } from './ui.js';

const $ = id => document.getElementById(id);
const esc = s => keepWords(s).replace(/[&<>"']/g, m => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[m]));
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// 無地の人の影（準備中の保護者・立ち絵が読めないときの保護者の代わり）
const SILHOUETTE_SVG = `<svg class="md-sil" viewBox="0 0 300 400" aria-hidden="true" focusable="false">
  <circle cx="150" cy="108" r="56"/>
  <path d="M50 400 C56 250 86 186 150 186 C214 186 244 250 250 400 Z"/>
</svg>`;

// 先生のフォールバック（face_teacher.png を顔の位置に置き、下に肩の影を添える）
const TEACHER_FALLBACK_HTML = `<div class="md-fb md-fb-teacher" aria-hidden="true">
  <svg class="md-sil md-sil-body" viewBox="0 0 300 400" focusable="false">
    <path d="M50 400 C56 250 86 186 150 186 C214 186 244 250 250 400 Z"/>
  </svg>
  <img class="md-fb-face" src="assets/faces/face_teacher.png" alt="" draggable="false">
</div>`;

const PARENT_FALLBACK_HTML = `<div class="md-fb md-fb-parent" aria-hidden="true">${SILHOUETTE_SVG}</div>`;

// 出典1件（zukan.js の cite と同じ形）
const cite = s => `<li><a href="${s.url}" target="_blank" rel="noopener noreferrer">${esc(s.label)}</a>
  <small>${esc(s.who)}${s.year ? `（${esc(s.year)}）` : ''}「${esc(s.title)}」</small></li>`;

const CHAR_MS = 28;

// 画面の形ごとの、もとの大きさ（これより大きい画面では、文字も箱もまとめて拡大する）。
// スマホのブラウザがページを縮小して表示していても、文字が小さくならないようにするため
const SHAPES = { 'md-tall':[400, 740], 'md-low':[844, 380], 'md-wide':[1100, 640] };

export function createMendan({ audio, onClose } = {}) {
  const root = $('mendan');
  const se = n => audio?.se(n);

  let open = false;
  let from = null;       // 閉じたときにフォーカスを戻すボタン
  let view = 'pick';     // pick | intro | talk | result
  let curCase = null;
  let talk = null;

  // 会話中の状態
  let logs = [];         // { who:'teacher'|'parent'|'heart', name, text }
  let stepQueue = [];    // 進行キュー
  let curStep = null;
  let typingTimer = 0;
  let fullText = '';
  let typedLen = 0;
  let waitingChoices = null; // { list, isRepair } | null
  let logOpen = false;
  let confirmOpen = false;
  let logFrom = null;
  let confirmFrom = null;

  // 立ち絵のプリロード状態（ちらつき防止）
  const loadedPoses = { t: new Set(), p: new Set() };
  let poseImgs = { t: {}, p: {} };
  let curPose = { t: 'normal', p: 'worry' };

  function fit() {
    const w = innerWidth, h = innerHeight, touch = matchMedia('(pointer: coarse)').matches;
    const shape = h >= w ? 'md-tall' : h <= 520 || (touch && w / h >= 1.8) ? 'md-low' : 'md-wide';
    const [bw, bh] = SHAPES[shape];
    const k = CSS.supports('zoom', '2') ? Math.max(1, Math.min(w / bw, h / bh)) : 1;
    for (const c of Object.keys(SHAPES)) root.classList.toggle(c, c === shape);
    root.classList.toggle('md-short', shape === 'md-tall' && h / k < 739);
    root.style.zoom = k;
    root.style.setProperty('--md-vw', `${w / k / 100}px`);
    root.style.setProperty('--md-vh', `${h / k / 100}px`);
    root.style.setProperty('--md-vmin', `${Math.min(w, h) / k / 100}px`);
    placePops();
  }
  // 縦の画面では、数字のポップを人物の高さにそろえる
  function placePops() {
    const ui = root.querySelector('.md-ui');
    if (ui) document.body.style.setProperty('--md-pop-h', `${Math.round(ui.getBoundingClientRect().top)}px`);
  }

  function stopTyping() {
    if (typingTimer) { clearInterval(typingTimer); typingTimer = 0; }
  }

  function resetTalkState() {
    stopTyping();
    clearPopNumbers();
    logs = [];
    stepQueue = [];
    curStep = null;
    fullText = '';
    typedLen = 0;
    waitingChoices = null;
    logOpen = false;
    confirmOpen = false;
  }

  function setView(v) {
    view = v;
    root.dataset.view = v;
  }

  function updateSoundBtn() {
    const b = $('md-sound');
    if (!b) return;
    const on = audio ? audio.isEnabled() : true;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', on ? '音をオフにする' : '音をオンにする');
    b.innerHTML = on ? '&#9834;' : '&#9834;&#769;';
  }

  // ---- 画面1：保護者をえらぶ (pick) ----
  function showPick() {
    resetTalkState();
    talk = null;
    window.__mendan = { talk: null };
    setView('pick');
    root.innerHTML = `
      <div class="md-sheet md-pick">
        <div class="md-head">
          <h2 id="md-title">どの保護者と 話しますか</h2>
          <button id="md-pick-x" class="md-x" type="button" aria-label="場面えらびへもどる">&times;</button>
        </div>
        <div class="md-body">
          <p class="md-lead">保護者からの相談に、先生の言葉をえらんで答えます。信頼と合意の両方を育てましょう。</p>
          <div class="md-parents">
            ${PARENTS.map(p => `
              <button class="md-parent${p.ready ? '' : ' soon'}" type="button" data-id="${esc(p.id)}"${p.ready ? '' : ' disabled'}>
                <span class="md-p-art">
                  ${SILHOUETTE_SVG}
                  ${p.ready ? `<img class="md-p-img" src="assets/mendan/${CASES[p.id]?.imgPrefix ?? 'mother'}_normal.webp" alt="" decoding="async">` : ''}
                </span>
                <span class="md-p-info">
                  <span class="md-p-top">
                    <b>${esc(p.name)}</b>
                    ${p.ready
                      ? (p.time ? `<span class="md-tag md-tag-time">${esc(p.time)}</span>` : '')
                      : `<span class="md-tag md-tag-soon">準備中</span>`}
                  </span>
                  <small>${esc(p.note)}</small>
                </span>
              </button>`).join('')}
          </div>
          <p class="md-fiction">出てくる人と できごとは、すべて架空です。</p>
        </div>
      </div>`;
    quietTaps(root, 320);

    // 絵が読めたらシルエットと差し替え、読めなければ img を外してシルエットのまま
    root.querySelectorAll('.md-p-img').forEach(img => {
      const done = () => img.parentElement?.classList.add('has-img');
      if (img.complete && img.naturalWidth) done();
      else {
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', () => img.remove(), { once: true });
      }
    });

    $('md-pick-x').onclick = () => { se('click'); hide(); };
    root.querySelectorAll('.md-parent:not([disabled])').forEach(btn => {
      btn.onclick = () => {
        const C = CASES[btn.dataset.id];
        if (!C) return;
        se('page');
        curCase = C;
        showIntro(C);
      };
    });
    const firstBtn = root.querySelector('.md-parent:not([disabled])');
    (firstBtn ?? $('md-pick-x')).focus({ preventScroll: true });
  }

  // ---- 画面2：面談の前に (intro) ----
  function showIntro(C) {
    resetTalkState();
    curCase = C;
    setView('intro');
    root.innerHTML = `
      <div class="md-sheet md-intro">
        <div class="md-head">
          <button id="md-intro-back" class="md-back" type="button">&#8249; 保護者</button>
          <h2 id="md-title">${esc(C.intro.title)}</h2>
          <button id="md-intro-x" class="md-x" type="button" aria-label="場面えらびへもどる">&times;</button>
        </div>
        <div class="md-body">
          <div class="md-intro-card">
            <p class="md-intro-text">${esc(C.intro.text)}</p>
            <section class="md-know">
              <h3>知っていること</h3>
              <ul>${C.intro.know.map(k => `<li>${esc(k)}</li>`).join('')}</ul>
            </section>
            <section class="md-rules">
              <h3>面談の2つのゲージ</h3>
              <dl class="md-rule-list">
                <div><dt class="calm">信頼</dt><dd>話を聞いてもらえている、と感じている度合い</dd></div>
                <div><dt class="engage">合意</dt><dd>困りごとと、これからすることを、一緒に確かめられた度合い</dd></div>
              </dl>
              <p class="md-rule-key">評価は、低いほうで決まります</p>
            </section>
          </div>
        </div>
        <div class="md-foot">
          <button id="md-start" class="md-start" type="button">面談を はじめる</button>
        </div>
      </div>`;
    quietTaps(root, 320);
    $('md-intro-back').onclick = () => { se('click'); showPick(); };
    $('md-intro-x').onclick = () => { se('click'); hide(); };
    $('md-start').onclick = () => {
      se('start');
      startTalk(C);
    };
    $('md-start').focus({ preventScroll: true });
  }

  // ---- 画面3：会話 (talk) ----
  function startTalk(C) {
    resetTalkState();
    curCase = C;
    talk = createTalk(C);
    window.__mendan = { talk };
    setView('talk');

    loadedPoses.t.clear();
    loadedPoses.p.clear();
    poseImgs = { t: {}, p: {} };
    curPose = { t: 'normal', p: C.poses.p[0] };

    const pPrefix = C.imgPrefix ?? 'mother';

    root.innerHTML = `
      <div class="md-talk-wrap">
        <header class="md-top">
          <div class="md-top-row">
            <button id="md-x" class="md-icon-btn" type="button" aria-label="面談をやめる">&times;</button>
            <div id="md-scene-head" class="md-scene-head"></div>
            <div class="md-top-acts">
              <button id="md-log" class="md-top-btn" type="button">記録</button>
              <button id="md-sound" class="md-icon-btn md-sound" type="button" aria-label="音のオン・オフ" aria-pressed="true">&#9834;</button>
            </div>
          </div>
          <div class="md-gauges">
            <div class="gauge">
              <div class="ghead"><span class="glabel">信頼</span><span id="md-gnum-trust" class="gnum">${talk.s.trust}</span></div>
              <div class="gbar"><i id="md-gbar-trust" class="calm" style="width:${talk.s.trust}%"></i></div>
            </div>
            <div class="gauge">
              <div class="ghead"><span class="glabel">合意</span><span id="md-gnum-agree" class="gnum">${talk.s.agree}</span></div>
              <div class="gbar"><i id="md-gbar-agree" class="engage" style="width:${talk.s.agree}%"></i></div>
            </div>
          </div>
        </header>

        <main class="md-stage">
          <div class="md-bg" aria-hidden="true"></div>
          <div class="md-chars" aria-hidden="true">
            <div id="md-char-t" class="md-char left fallback">
              ${TEACHER_FALLBACK_HTML}
              <div class="md-poses" id="md-poses-t"></div>
            </div>
            <div id="md-char-p" class="md-char right fallback">
              ${PARENT_FALLBACK_HTML}
              <div class="md-poses" id="md-poses-p"></div>
            </div>
          </div>

          <div class="md-ui">
            <div id="md-choices-wrap" class="md-choices-wrap hidden">
              <div id="md-repair-note" class="md-repair-note hidden">言い方を 立て直せます</div>
              <div id="md-choices" class="md-choices" role="group" aria-label="返し方をえらぶ"></div>
            </div>
            <div id="md-box" class="md-box" role="button" tabindex="0" aria-live="polite">
              <div id="md-speaker" class="md-speaker"></div>
              <div id="md-text" class="md-text"></div>
              <span id="md-next-mark" class="md-next-mark hidden" aria-hidden="true">&#9660;</span>
            </div>
          </div>
        </main>

        <div id="md-log-modal" class="md-modal hidden" role="dialog" aria-modal="true" aria-labelledby="md-log-title">
          <div class="md-modal-box md-log-box">
            <div class="md-modal-head">
              <h3 id="md-log-title">これまでの会話</h3>
              <button id="md-log-x" class="md-x" type="button" aria-label="記録をとじる">&times;</button>
            </div>
            <div id="md-log-list" class="md-log-list" tabindex="-1"></div>
          </div>
        </div>

        <div id="md-confirm-modal" class="md-modal hidden" role="dialog" aria-modal="true" aria-labelledby="md-confirm-title">
          <div class="md-modal-box md-confirm-box">
            <h3 id="md-confirm-title">面談を やめますか？</h3>
            <p>いまの会話は、はじめからになります。</p>
            <div class="md-confirm-acts">
              <button id="md-confirm-stay" class="md-btn" type="button">つづける</button>
              <button id="md-confirm-quit" class="md-btn md-btn-danger" type="button">場面えらびに もどる</button>
            </div>
          </div>
        </div>
      </div>`;

    updateSoundBtn();
    placePops();
    preloadStandingArt(C, pPrefix);

    $('md-x').onclick = () => { se('click'); openConfirm($('md-x')); };
    $('md-log').onclick = () => { se('click'); openLog($('md-log')); };
    $('md-sound').onclick = () => {
      if (!audio) return;
      const next = !audio.isEnabled();
      audio.setEnabled(next);
      updateSoundBtn();
      if (next) se('click');
    };
    const stageEl = root.querySelector('.md-stage');
    stageEl.onclick = e => {
      if (e.target.closest('#md-choices-wrap, button, a')) return;
      handleBoxTap();
    };
    $('md-log-x').onclick = () => { se('click'); closeLog(); };
    $('md-log-modal').onclick = e => { if (e.target === $('md-log-modal')) { se('click'); closeLog(); } };
    $('md-confirm-stay').onclick = () => { se('click'); closeConfirm(); };
    $('md-confirm-quit').onclick = () => { se('click'); closeConfirm(false); hide(); };
    $('md-confirm-modal').onclick = e => { if (e.target === $('md-confirm-modal')) { se('click'); closeConfirm(); } };

    startScene();
  }

  function preloadStandingArt(C, pPrefix) {
    const tBox = $('md-poses-t'), pBox = $('md-poses-p');
    const mount = (side, box, poses, prefix) => {
      for (const pose of poses) {
        const img = document.createElement('img');
        img.className = 'md-pose';
        img.alt = '';
        img.draggable = false;
        img.decoding = 'async';
        img.addEventListener('load', () => {
          loadedPoses[side].add(pose);
          poseImgs[side][pose] = img;
          applyPoses();
        }, { once: true });
        img.addEventListener('error', () => {
          img.remove();
        }, { once: true });
        img.src = `assets/mendan/${prefix}_${pose}.webp`;
        box.appendChild(img);
      }
    };
    mount('t', tBox, C.poses.t, 'teacher');
    mount('p', pBox, C.poses.p, pPrefix);
  }

  function applyPoses() {
    for (const side of ['t', 'p']) {
      const charEl = $(`md-char-${side}`);
      if (!charEl) continue;
      const hasAny = loadedPoses[side].size > 0;
      charEl.classList.toggle('fallback', !hasAny);
      if (!hasAny) continue;
      let target = curPose[side];
      if (!loadedPoses[side].has(target)) {
        target = loadedPoses[side].has('normal') ? 'normal' : [...loadedPoses[side]][0];
      }
      for (const [k, img] of Object.entries(poseImgs[side])) {
        img.classList.toggle('on', k === target);
      }
    }
  }

  function setFocusChar(who, { zoomParent = false } = {}) {
    const tEl = $('md-char-t'), pEl = $('md-char-p');
    if (!tEl || !pEl) return;
    tEl.classList.toggle('speaking', who === 'teacher');
    tEl.classList.toggle('dim', who !== 'teacher');
    pEl.classList.toggle('speaking', who === 'parent' || who === 'heart');
    pEl.classList.toggle('dim', who === 'teacher');
    pEl.classList.toggle('zoom', zoomParent);
  }

  function updateGauges() {
    if (!talk) return;
    const t = talk.s.trust, a = talk.s.agree;
    const gt = $('md-gnum-trust'), bt = $('md-gbar-trust');
    const ga = $('md-gnum-agree'), ba = $('md-gbar-agree');
    if (gt) gt.textContent = t;
    if (bt) bt.style.width = `${t}%`;
    if (ga) ga.textContent = a;
    if (ba) ba.style.width = `${a}%`;
  }

  function startScene() {
    const sc = talk.scene();
    const head = $('md-scene-head');
    if (head) head.textContent = `${sc.no} / ${sc.total} ${sc.title}`;
    curPose.t = 'normal';
    applyPoses();
    hideChoices();
    stepQueue = sc.lines.map(([who, pose, text]) => ({
      type: 'line',
      who: who === 't' ? 'teacher' : 'parent',
      pose,
      text,
      instant: false,
    }));
    stepQueue.push({ type: 'choices', list: sc.choices, isRepair: false });
    advanceQueue();
  }

  function hideChoices() {
    waitingChoices = null;
    const wrap = $('md-choices-wrap');
    const box = $('md-choices');
    const note = $('md-repair-note');
    if (wrap) wrap.classList.add('hidden');
    if (note) note.classList.add('hidden');
    if (box) box.replaceChildren();
    root.querySelector('.md-talk-wrap')?.classList.remove('has-choices');
  }

  function showChoices(list, isRepair, trap) {
    waitingChoices = { list, isRepair };
    const wrap = $('md-choices-wrap');
    const box = $('md-choices');
    const note = $('md-repair-note');
    const nextMark = $('md-next-mark');
    if (nextMark) nextMark.classList.add('hidden');
    if (note) {
      note.textContent = trap ? 'ひっかけ！ 言い方を 立て直せます' : '言い方を 立て直せます';
      note.classList.toggle('hidden', !isRepair);
    }
    box.replaceChildren();
    list.forEach((ch, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'md-choice';
      b.dataset.idx = String(idx);
      b.innerHTML = `<span class="md-ch-num" aria-hidden="true">${idx + 1}</span><span class="md-ch-txt">${esc(ch.say)}</span>`;
      b.onclick = () => selectChoice(idx);
      box.appendChild(b);
    });
    wrap.classList.remove('hidden');
    root.querySelector('.md-talk-wrap')?.classList.add('has-choices');
    quietTaps(box, 320);
    // 選択肢の1つ目にフォーカスを移す（キーボード操作しやすく）
    box.querySelector('button')?.focus({ preventScroll: true });
  }

  function advanceQueue() {
    stopTyping();
    if (!stepQueue.length) return;
    const next = stepQueue.shift();
    curStep = next;

    if (next.type === 'choices') {
      showChoices(next.list, next.isRepair, next.trap);
      return;
    }
    if (next.type === 'afterPick') {
      if (talk.next()) {
        startScene();
      } else {
        const r = talk.result();
        stepQueue = r.ending.map(([who, pose, text]) => ({
          type: 'line',
          who: who === 't' ? 'teacher' : 'parent',
          pose,
          text,
          instant: false,
        }));
        stepQueue.push({ type: 'result', data: r });
        advanceQueue();
      }
      return;
    }
    if (next.type === 'result') {
      se('result');
      showResult(next.data);
      return;
    }

    // type: 'line' | 'heart'
    hideChoices();
    const isHeart = next.type === 'heart';
    const isTeacher = next.who === 'teacher';
    const boxEl = $('md-box');
    const spEl = $('md-speaker');
    const txtEl = $('md-text');
    const markEl = $('md-next-mark');

    if (isTeacher && next.pose) curPose.t = next.pose;
    if (!isTeacher && next.pose) curPose.p = next.pose;
    applyPoses();
    setFocusChar(isHeart ? 'heart' : next.who, { zoomParent: isHeart });

    const speakerName = isHeart
      ? `${curCase.short}の 心の声`
      : isTeacher ? '先生' : curCase.short;

    boxEl.classList.toggle('is-teacher', isTeacher);
    boxEl.classList.toggle('is-parent', !isTeacher && !isHeart);
    boxEl.classList.toggle('is-heart', isHeart);
    spEl.textContent = speakerName;

    const displayText = isHeart ? `（${next.text}）` : next.text;
    logs.push({ who: isHeart ? 'heart' : next.who, name: speakerName, text: displayText });

    fullText = keepWords(displayText);
    markEl.classList.add('hidden');

    if (next.instant || reducedMotion()) {
      typedLen = fullText.length;
      showTyped();
      onTextComplete();
    } else {
      typedLen = 0;
      showTyped();
      startTypingTimer();
    }
    const stageEl = root.querySelector('.md-stage');
    if (stageEl) quietTaps(stageEl, 220);
  }

  // 全文の場所をはじめから取っておき、まだの文字は透明にする。
  // （文字を足していくと、行の変わり目が途中で動き、打ちかけの言葉が次の行へ飛んで見える）
  function showTyped() {
    const txtEl = $('md-text');
    if (!txtEl) return;
    if (txtEl.textContent !== fullText || txtEl.childNodes.length !== 1) txtEl.textContent = fullText;
    const done = typedLen >= fullText.length;
    if (window.Highlight && CSS.highlights) {        // 文字列を分けずに色だけ変える。分けると区切りで改行がずれることがある
      if (done) { CSS.highlights.delete('md-yet'); return; }
      const yet = document.createRange();
      yet.setStart(txtEl.firstChild, typedLen); yet.setEnd(txtEl.firstChild, fullText.length);
      CSS.highlights.set('md-yet', new Highlight(yet));
      return;
    }
    if (done) return;                                // 古いブラウザは2つに分けて、うしろを透明にする
    txtEl.innerHTML = '<span></span><span class="md-yet" aria-hidden="true"></span>';
    txtEl.firstElementChild.textContent = fullText.slice(0, typedLen);
    txtEl.lastElementChild.textContent = fullText.slice(typedLen);
  }

  function startTypingTimer() {
    stopTyping();
    typingTimer = setInterval(() => {
      if (logOpen || confirmOpen) return;
      do typedLen++; while (fullText[typedLen] === '\u2060');   // 見えない「切らない印」では止まらない
      showTyped();
      if (typedLen >= fullText.length) {
        stopTyping();
        onTextComplete();
      }
    }, CHAR_MS);
  }

  function onTextComplete() {
    // 直後が選択肢（台本セリフの末尾／立て直し前の心の声）なら、セリフを残したまま選択肢を出す
    if (stepQueue[0]?.type === 'choices') {
      advanceQueue();
      return;
    }
    const markEl = $('md-next-mark');
    if (markEl) markEl.classList.remove('hidden');
  }

  function handleBoxTap() {
    if (view !== 'talk' || logOpen || confirmOpen || waitingChoices) return;
    if (typedLen < fullText.length) {
      stopTyping();
      typedLen = fullText.length;
      showTyped();
      onTextComplete();
      return;
    }
    se('click');
    advanceQueue();
  }

  function selectChoice(idx) {
    if (!waitingChoices || logOpen || confirmOpen) return;
    const { list, isRepair } = waitingChoices;
    const choice = list[idx];
    if (!choice) return;

    hideChoices();
    const res = talk.pick(choice);

    // 1. 先生のセリフ（一括表示）・表情
    const tPose = isRepair ? 'worry' : (res.kind === 'good' ? 'talk' : 'normal');

    // 2. 数字のポップ・ゲージ更新・効果音
    const items = [];
    if (res.trust !== 0) {
      items.push({ label: '信頼', val: res.trust, up: res.trust > 0, cls: res.trust > 0 ? 'calm-up' : 'calm-down' });
    }
    if (res.agree !== 0) {
      items.push({ label: '合意', val: res.agree, up: res.agree > 0, cls: res.agree > 0 ? 'engage-up' : 'engage-down' });
    }
    if (items.length) popNumbers([{ name: '', items }]);
    updateGauges();
    se(res.kind === 'poor' ? 'bad' : res.kind);

    // 1→3→4→5→6 の順にキューを組む
    stepQueue = [
      { type: 'line', who: 'teacher', pose: tPose, text: res.say, instant: true },
      ...res.reply.map(([who, pose, text]) => ({
        type: 'line',
        who: who === 't' ? 'teacher' : 'parent',
        pose,
        text,
        instant: false,
      })),
      { type: 'heart', who: 'parent', pose: null, text: res.heart, instant: false },
    ];
    if (res.repair) {
      stepQueue.push({ type: 'choices', list: res.repair, isRepair: true, trap: res.trap });
    } else {
      stepQueue.push({ type: 'afterPick' });
    }
    advanceQueue();
  }

  // ---- 記録窓 ----
  function openLog(btn) {
    if (logOpen || confirmOpen) return;
    logOpen = true;
    logFrom = btn ?? null;
    const listEl = $('md-log-list');
    listEl.innerHTML = logs.length
      ? logs.map(l => `
          <div class="md-log-item is-${l.who}">
            <div class="md-log-who">${esc(l.name)}</div>
            <div class="md-log-txt">${esc(l.text)}</div>
          </div>`).join('')
      : '<p class="md-log-empty">まだ会話はありません。</p>';
    $('md-log-modal').classList.remove('hidden');
    listEl.scrollTop = listEl.scrollHeight;
    $('md-log-x').focus({ preventScroll: true });
  }

  function closeLog() {
    if (!logOpen) return;
    logOpen = false;
    $('md-log-modal')?.classList.add('hidden');
    logFrom?.focus({ preventScroll: true });
    logFrom = null;
  }

  // ---- やめる確認窓 ----
  function openConfirm(btn) {
    if (confirmOpen) return;
    if (logOpen) closeLog();
    confirmOpen = true;
    confirmFrom = btn ?? null;
    $('md-confirm-modal').classList.remove('hidden');
    $('md-confirm-stay').focus({ preventScroll: true });
  }

  function closeConfirm(restoreFocus = true) {
    if (!confirmOpen) return;
    confirmOpen = false;
    $('md-confirm-modal')?.classList.add('hidden');
    if (restoreFocus) confirmFrom?.focus({ preventScroll: true });
    confirmFrom = null;
  }

  // ---- 画面4：結果 (result) ----
  function pickBadge(p) {
    if (p.kind === 'good') return { cls: 'good', label: 'よい返し方' };
    if (p.kind === 'soso') return { cls: 'soso', label: 'もう一歩' };
    if (p.fix?.kind === 'good') return { cls: 'fixed', label: '立て直した' };
    return { cls: 'bad', label: 'こじれた' };
  }

  function showResult(r) {
    stopTyping();
    clearPopNumbers();
    setView('result');

    const used = new Set(curCase.scenes.flatMap(s => s.src ?? []));
    const srcList = Object.entries(MENDAN_SOURCES).filter(([k]) => used.has(k)).map(([, s]) => s);
    const rankCls = `rank-${r.rank.toLowerCase()}`;

    root.innerHTML = `
      <div class="md-sheet md-result">
        <div class="md-head">
          <h2 id="md-title">面談の けっか</h2>
          <button id="md-res-x" class="md-x" type="button" aria-label="場面えらびへもどる">&times;</button>
        </div>
        <div id="md-res-body" class="md-body" tabindex="-1">
          <section class="md-res-hero">
            <div class="md-res-rank ${rankCls}" aria-label="評価 ${esc(r.rank)}">${esc(r.rank)}</div>
            <div class="md-res-meta">
              <div class="md-res-name">${esc(r.name)}</div>
              <p class="md-res-comment">${esc(r.comment)}</p>
              <div class="md-res-scores">
                <span class="md-score calm"><b>信頼</b><em>${r.trust}</em></span>
                <span class="md-score engage"><b>合意</b><em>${r.agree}</em></span>
              </div>
            </div>
          </section>

          <section class="md-memo">
            <h3>面談メモ</h3>
            <dl class="md-memo-list">
              ${r.memo.map(m => `
                <div>
                  <dt>${esc(m.label)}</dt>
                  <dd class="${m.text ? '' : 'empty'}">${esc(m.text ?? 'まだ決まっていない')}</dd>
                </div>`).join('')}
            </dl>
          </section>

          <section class="md-review">
            <h3>返し方の ふり返り</h3>
            <div class="md-picks">
              ${r.picks.map((p, i) => {
                const b = pickBadge(p);
                const opened = p.kind !== 'good' ? ' open' : '';
                const srcs = (p.src ?? []).map(k => MENDAN_SOURCES[k]).filter(Boolean);
                return `
                  <details class="md-pick-item is-${b.cls}"${opened}>
                    <summary>
                      <span class="md-pick-no">${i + 1}.</span>
                      <span class="md-pick-title">${esc(p.title)}${p.trap ? '<i class="md-pick-trap">ひっかけ</i>' : ''}</span>
                      <span class="md-pick-badge ${b.cls}">${b.label}</span>
                    </summary>
                    <div class="md-pick-body">
                      <div class="md-pick-row"><b>あなたの返し方</b><p>「${esc(p.say)}」</p></div>
                      <div class="md-pick-row heart"><b>${esc(curCase.short)}の 心の声</b><p>（${esc(p.heart)}）</p></div>
                      ${p.fix ? `
                        <div class="md-pick-row fix"><b>立て直し</b><p>「${esc(p.fix.say)}」</p>
                          <p class="md-pick-fix-heart">（${esc(p.fix.heart)}）</p></div>` : ''}
                      <div class="md-pick-row why"><b>ポイント</b><p>${esc(p.why)}</p></div>
                      ${p.best ? `
                        <div class="md-pick-best">
                          <b>たとえば</b>
                          <p class="md-best-say">「${esc(p.best.say)}」</p>
                          <p class="md-best-why">${esc(p.best.why)}</p>
                        </div>` : ''}
                      ${srcs.length ? `
                        <div class="md-pick-src">出典：${srcs.map(s =>
                          `<a href="${s.url}" target="_blank" rel="noopener noreferrer">${esc(s.label)}</a>`).join(' ／ ')}</div>` : ''}
                    </div>
                  </details>`;
              }).join('')}
            </div>
          </section>

          <section class="md-sources">
            <details class="md-all-src">
              <summary>出典の一覧（${srcList.length}件）</summary>
              <ul class="zk-src">${srcList.map(cite).join('')}</ul>
            </details>
            <p class="md-fiction">出てくる人と できごとは、すべて架空です。</p>
          </section>
        </div>
        <div class="md-foot md-res-foot">
          <button id="md-again" class="md-btn md-btn-main" type="button">もう一度</button>
          <button id="md-others" class="md-btn" type="button">保護者を えらぶ</button>
          <button id="md-exit" class="md-btn" type="button">場面えらびに もどる</button>
        </div>
      </div>`;

    quietTaps(root, 320);
    $('md-res-x').onclick = () => { se('click'); hide(); };
    $('md-again').onclick = () => { se('page'); showIntro(curCase); };
    $('md-others').onclick = () => { se('page'); showPick(); };
    $('md-exit').onclick = () => { se('click'); hide(); };
    $('md-res-body').scrollTop = 0;
    $('md-res-body').focus({ preventScroll: true });
  }

  // ---- 開閉・キーボード ----
  function show(btn) {
    if (open) return;
    open = true;
    from = btn ?? null;
    root.classList.remove('hidden');
    fit();
    audio?.setMode('title');
    showPick();
  }

  function hide() {
    if (!open) return;
    open = false;
    resetTalkState();
    talk = null;
    window.__mendan = { talk: null };
    root.classList.add('hidden');
    root.replaceChildren();
    audio?.setMode('off');
    onClose?.();
    from?.focus({ preventScroll: true });
  }

  addEventListener('resize', () => { if (open) fit(); });
  addEventListener('keydown', e => {
    if (!open) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (confirmOpen) { se('click'); closeConfirm(); return; }
      if (logOpen) { se('click'); closeLog(); return; }
      if (view === 'talk') { se('click'); openConfirm(document.activeElement); return; }
      if (view === 'intro') { se('click'); showPick(); return; }
      se('click'); hide();
      return;
    }
    if (view !== 'talk' || logOpen || confirmOpen) return;

    if (waitingChoices) {
      const n = Number(e.key);
      if (n >= 1 && n <= waitingChoices.list.length && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        selectChoice(n - 1);
      }
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
      if (e.target.closest('button, a, summary')) return;
      e.preventDefault();
      handleBoxTap();
    }
  });

  return { show, hide, isOpen: () => open };
}
