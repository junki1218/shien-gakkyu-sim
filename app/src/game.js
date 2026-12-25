// ゲーム1回ぶん：シミュレーション・3D・画面・音をつなぐ進行役。
// D は場面のデータ（data.js＝支援学級／data-hoiku.js＝保育園）。どちらを始めるかは main.js のえらぶ画面で決まる。
import { createSim } from './sim.js';
import { createWorld } from './world.js';
import { createUI, preloadFaces, cardPic } from './ui.js';
import { createTutorial } from './tutorial.js';
import { createManga } from './manga.js';

export function startGame(D, audio) {
  const { KIDS, SUPPORTS, EVENTS, TEACHER, DAY_MINUTES, COOL_MINS, CALL_COOL, AWAY_RECALL, AWAY_EVENT, PREP_POINTS, YELLOW_BELOW, WORDS: W } = D;
  const sim = createSim(D);
  // できごとの当事者（2人のできごとは2人）。顔とスポットの中心は1人目
  const evWhos = () => sim.s.ev.event.whos ?? [sim.s.ev.event.who];
  const evNames = (sep = '・') => evWhos().map(id => sim.kid(id).name).join(sep);
  const world = createWorld(document.getElementById('canvas-wrap'), KIDS, SUPPORTS, D.ROOM);
  const syncRoom = D.createRoomSync?.(world, sim);      // 部屋が入れ替わる場面（保育園）の、子どもの動かし方
  const COOLDOWN = SUPPORTS.find(s => s.id === 'cooldown').spot;
  // 離席した子が向かうドアの前。3人が同時に出ようとしても重ならないよう、3か所に分ける。
  const DOOR = [[0.8, 6.0], [1.5, 6.5], [0.9, 5.1]];
  // とうこうの時間に荷物を置きに行く先。机・いす・教師机・棚をよけた、床の空いているところだけ。
  const SPOTS = [[1.6,1.6],[2.2,2.5],[1.4,3.6],[2.0,4.6],[4.2,1.5],[5.6,1.5],
                 [7.0,1.6],[8.4,1.8],[8.8,2.6],[4.2,3.9],[6.0,3.9],[7.9,3.9],[4.2,6.2],[6.2,6.3]];
  const SEATPOS  = SUPPORTS.find(s => s.id === 'seat')?.spot;
  // 朝の会で日直が立つところ。先生（前を左右に歩く。x 1.65〜4.15）のすぐ右どなり。
  const DUTY_SPOT = [4.75, 6.1];
  let duty = null, dutyDone = false;   // 日直の子の id（朝の会に入ったときに1人決める）

  let runSpeed = 1;
  const ui = createUI(D, {
    onToggle: id => {
      const had = sim.has(id);
      sim.toggle(id);
      if (!had && !sim.has(id)) {                 // pt が足りなくて置けなかった。黙っていると押せないように見える
        audio.se('off');
        ui.flash(`pt が たりない（のこり ${sim.pointsLeft()} pt）。置いた カードを はずすと 置ける。`);
        return;
      }
      audio.se(sim.has(id) ? 'place' : 'off'); applyHomes(); dirty.panel = dirty.cards = true;
    },
    onStart:  () => { audio.se('click'); sim.start(); runSpeed = 1; pickKid = null; dirty.panel = dirty.top = true; talkTeacher(); },
    onPause:  () => {
      if (sim.s.phase !== 'play') return;
      audio.se('click');
      if (sim.s.speed === 0) sim.s.speed = runSpeed || 1;
      else { runSpeed = sim.s.speed; sim.s.speed = 0; }
      dirty.top = true;
    },
    onFast:   () => {
      if (sim.s.phase !== 'play') return;
      audio.se('click');
      if (sim.s.speed === 2) { sim.s.speed = 1; runSpeed = 1; }
      else { sim.s.speed = 2; runSpeed = 2; }
      dirty.top = true;
    },
    onLayoutChange: () => { requestAnimationFrame(() => world.resize()); },
    onKid,
    onSound:  () => { audio.init(); audio.setEnabled(!audio.isEnabled()); ui.setSound(audio.isEnabled()); },
  });

  // 子どもを押したとき（右の一覧からでも、教室の中の子からでも）。
  // できごとの最中に子どもを押せると、出ているダイアログが置き換わって先に進めなくなる。
  // 黙って無視すると「押せない＝固まった」に見えるので、いまは何の最中かを知らせる。
  function onKid(id) {
    if (sim.s.phase === 'result') return;
    if (sim.s.phase === 'event') {
      ui.flash(`いまは ${evNames('さん・')}さんの対応中。下の選択肢から えらんでください。`);
      return;
    }
    // 準備のあいだは、その子に合うカードを光らせる（もう一度押すと やめる）。プロフィールはいつもどおり出す
    if (sim.s.phase === 'prep') { pickKid = pickKid === id ? null : id; dirty.cards = dirty.panel = true; }
    audio.se('click'); showProfile(id);
  }

  const dirty = { panel:true, top:true, cards:true };
  let pickKid = null;          // 準備のあいだに押した子（その子に合うカードを光らせる）
  preloadFaces(id => ui.cardLoaded(id));
  const pose = {};
  const wander = {};
  let lastPhase = null, lastEvent = null, lastSeg = null;
  // 「イベント」の看板：むこうから起きたできごとの前にだけ出す。自分から見に行ったとき（visitEv）は出さない
  let boardEv = null, boardOpen = true, visitEv = null, cutAt = -1e9;

  // ---- 時間を止めて開くもの（チュートリアル・スマホのメニュー）----
  // 開いているあいだは時間を止め、閉じたら開く前の速さに戻す（一時停止中だったなら止まったまま）。
  // 2つが重なって開いても、最初に止めたときの速さに戻す。
  let held = 0, speedBefore = 1;
  function hold(on) {
    if (on) { if (held++ === 0) { speedBefore = sim.s.speed; if (sim.s.phase === 'play') sim.s.speed = 0; } }
    else if (held > 0 && --held === 0) { if (sim.s.phase === 'play') sim.s.speed = speedBefore; }
    sim.s.held = held > 0;                       // 早送り（skipTo）は speed 0 では止まらないので、別に止める
    dirty.top = true;
  }

  // ---- チュートリアル ----
  const tut = createTutorial(D, { onOpen: () => hold(true), onClose: () => hold(false) });
  document.getElementById('help').onclick = () => { audio.se('click'); tut.show(0); };

  // ---- OP のあとの漫画。読み終わるかスキップすると「詳しいルールを見ますか？」と聞き、見るなら上のあそびかたを開く ----
  const manga = createManga(D, { onOpen: () => hold(true), onClose: () => hold(false), onRules: () => tut.show(0), se: n => audio.se(n) });

  // ---- スマホのメニュー（☰）----
  const $id = id => document.getElementById(id);
  let menuOpen = false;
  function openMenu(open) {
    if (open === menuOpen) return;
    menuOpen = open;
    if (open) { hold(true); ui.renderMenu(sim, audio.isEnabled()); }
    ui.setMenuOpen(open);
    if (!open) hold(false);
  }
  $id('menu-btn').onclick   = () => { audio.se('click'); openMenu(!menuOpen); };
  $id('menu-x').onclick     = () => openMenu(false);
  $id('menu').onclick       = e => { if (e.target === $id('menu')) openMenu(false); };   // 外側を押しても閉じる
  $id('menu-sound').onclick = () => { $id('sound').click(); ui.renderMenu(sim, audio.isEnabled()); };
  $id('menu-manga').onclick = () => { openMenu(false); audio.se('click'); manga.show(); };
  $id('menu-manga').firstElementChild.textContent = W.story;
  $id('menu-help').onclick  = () => { openMenu(false); audio.se('click'); tut.show(0); };
  // タイトルに もどる：うっかり押しで1日ぶんが消えないように、もう一度押したときだけ戻る
  $id('menu-title').onclick = () => {
    const b = $id('menu-title');
    if (b.dataset.sure) { location.reload(); return; }
    audio.se('click'); b.dataset.sure = '1'; b.firstElementChild.textContent = 'もう一度 押すと もどる';
    setTimeout(() => { delete b.dataset.sure; b.firstElementChild.textContent = 'タイトルに もどる'; }, 3500);
  };
  addEventListener('keydown', e => { if (menuOpen && e.key === 'Escape') { openMenu(false); e.preventDefault(); } });

  // ---- 教室の子どもを、指（マウス）で直接押す ----
  // スマホでは一覧の行が小さいので、3D の教室の中の子を押して開けるようにする。
  // 指でなぞっただけ（画面を動かそうとしただけ）のときは拾わない。
  {
    const wrap = $id('canvas-wrap');
    let down = null;
    wrap.addEventListener('pointerdown', e => { down = { x:e.clientX, y:e.clientY }; });
    wrap.addEventListener('pointerup', e => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12) { down = null; return; }
      down = null;
      const r = wrap.getBoundingClientRect();
      const id = world.pick(e.clientX - r.left, e.clientY - r.top);
      if (id) onKid(id);
    });
  }

  function applyHomes() {                       // 座席の変更を置いたら、メイさんの席を窓側へ
    const mei = world.people['mei'];
    if (mei && SEATPOS) mei.home = sim.has('seat') ? [SEATPOS[0], SEATPOS[1] - .78] : [5.1, 5.0 - .78];
  }

  function setPose(id, p) { if (pose[id] !== p) { pose[id] = p; world.setPose(id, p); } }

  // 朝の会の日直を決める。この時間に台本のできごとがない子のうち、いま崩れていない、
  // いちばん落ち着いている子。できごとのある子を前に立たせると、席で起きるはずのことと食い違うため。
  function pickDuty() {
    const seg = sim.seg();
    const busy = new Set(EVENTS.filter(e => e.at >= seg.from && e.at < seg.to).flatMap(e => [].concat(e.who)));
    const c = sim.s.kids.filter(k => !k.status && !busy.has(k.id)).sort((a, b) => b.calm - a.calm)[0];
    return c ? c.id : null;
  }

  function syncWorld(dt) {
    const s = sim.s, kind = sim.seg().kind;
    const evWho = new Set(s.phase === 'event' ? evWhos() : []);
    if (syncRoom) { syncRoom(dt, evWho, s.ev?.event); s.kids.forEach(markKid); return; }
    if (kind === 'kai' && !duty && !dutyDone && s.phase !== 'prep') {
      duty = pickDuty(); dutyDone = true;
      if (duty) ui.flash(`日直の ${KIDS.find(k => k.id === duty).name}さんが、前に出て 先生の となりに立った。`);
    }
    // 朝の会が終わったら席へ。とちゅうで崩れた子も、日直をおりる（崩れ方の動きを優先する）
    if (duty && (kind !== 'kai' || s.kids.find(k => k.id === duty).status)) { world.setFace(duty, null); duty = null; }
    world.setProps(s.placed);
    const seated = s.phase === 'prep' || kind !== 'arrive';   // 動きまわるのは とうこうだけ（体育などの場面はまだ無い）
    for (const k of s.kids) {
      const kd = KIDS.find(x => x.id === k.id);
      world.setVisible(k.id, k.status !== 'out' && !k.kouryu);   // 別室・交流学級へ行った子は、教室にいない（席が空く）
      if (k.status === 'out') { world.setMark(k.id, 'out', '#9FB3D0'); continue; }
      if (k.kouryu) { world.setRing(k.id, null); continue; }
      if (k.status === 'panic') {                        // 耳をふさいでうずくまる
        setPose(k.id, 'ears');
      } else if (k.status === 'away') {                  // ドアのほうへ出ていこうとする
        setPose(k.id, 'idle');
        const a = sim.s.kids.filter(o => o.status === 'away').findIndex(o => o.id === k.id);
        const d = DOOR[Math.max(0, a) % DOOR.length];
        world.walkTo(k.id, d[0], d[1]);
      } else if (k.status === 'withdraw') {              // 席で机に伏せる
        const h = world.people[k.id].home;
        if (world.atHome(k.id)) { world.placeAt(k.id, h[0], h[1]); setPose(k.id, 'down'); }
        else { setPose(k.id, 'idle'); world.walkTo(k.id, h[0], h[1]); }
      } else if (k.status === 'cool' || k.status === 'parked') {   // クールダウンスペースで休む
        setPose(k.id, 'idle');
        const n = sim.s.kids.filter(o => o.status === 'cool' || o.status === 'parked')
                            .findIndex(o => o.id === k.id);     // 3人まで入るので ずらして置く
        world.walkTo(k.id, COOLDOWN[0] + .25, COOLDOWN[1] - .6 + n * .6);  // 仕切りの中に収まる3か所
      } else if (evWho.has(k.id)) {
        setPose(k.id, kd.traits.includes('sound') ? 'ears' : 'idle');
      } else if (k.id === duty) {                        // 朝の会の日直：先生のとなりで、みんなのほうを向く
        setPose(k.id, 'idle');
        world.setFace(k.id, Math.PI);
        world.walkTo(k.id, DUTY_SPOT[0], DUTY_SPOT[1]);
      } else if (seated) {
        const h = world.people[k.id].home;
        if (world.atHome(k.id)) { world.placeAt(k.id, h[0], h[1]); setPose(k.id, 'sit'); }
        else { setPose(k.id, 'idle'); world.walkTo(k.id, h[0], h[1]); }
      } else {                                           // とうこう：荷物を置きに動きまわる
        setPose(k.id, 'idle');
        wander[k.id] = (wander[k.id] ?? Math.random()*3) - dt;
        if (wander[k.id] <= 0) {
          wander[k.id] = 2.5 + Math.random()*3.5;
          const sp = SPOTS[Math.floor(Math.random() * SPOTS.length)];
          world.walkTo(k.id, sp[0], sp[1]);
        }
      }
      markKid(k);
    }
    world.setHelper(!s.kids.some(k => k.status === 'out'));   // T2が付き添って出たら、教室からいなくなる
  }

  // 名前の札の枠は、右の一覧と同じ色（黄色＝安心感50未満／ピンク＝75以上）。足元にも同じ色の輪
  function markKid(k) {
    world.setMark(k.id, k.mark,
      ['panic','away'].includes(k.mark) ? '#E07A7A'
      : k.mark === 'down' ? '#D7A8E0' : k.mark === 'yellow' ? '#F2D53C' : k.mark === 'pink' ? '#F29BC4' : '#8FB7EE');
    world.setRing(k.id, k.mark === 'yellow' || k.mark === 'pink' ? k.mark : null);
  }

  function audioMode() {
    const s = sim.s;
    if (s.phase === 'result') return 'off';
    if (s.phase === 'prep') return 'title';                            // タイトル〜チュートリアル〜準備。登校で切り替わる
    if (s.phase === 'event') return ['away', 'panic'].includes(s.ev?.event.kind) ? 'crisis' : 'event';
    if (s.phase === 'play' && (sim.skipping() || s.speed === 2)) return 'fast';
    return 'normal';
  }

  function talkTeacher() {
    ui.setTalk({ name:TEACHER.name, id:'teacher', look:TEACHER.look, teacher:true,
      text:W.playTalk });
    ui.setChoices([]);
    requestAnimationFrame(() => world.resize());
  }

  function showProfile(id) {
    const k = KIDS.find(x => x.id === id), st = sim.kid(id);
    const left = Math.max(0, Math.ceil(st.coolUntil - sim.s.clock));
    const where = st.kouryu               ? '交流学級に行っている（交流学級の先生が見ている）。'
                : st.status === 'out'      ? W.whereOut
                : st.status === 'cool'     ? W.whereCool(left)
                : st.status === 'parked'   ? W.whereParked
                : st.status === 'panic'    ? 'パニックになっている。'
                : st.status === 'away'     ? W.whereAway
                : st.status === 'withdraw' ? W.whereWithdraw : '';
    const canGo = sim.callable(id);
    ui.setTalk({ name:k.name, id:k.id, look:k.look, worried:!!st.status,
      profile: {
        nigate: k.profile.nigate,
        ochitsuku: k.profile.ochitsuku,
        suki: k.profile.suki,
        tsutae: k.profile.tsutae,
        where,
        calm: Math.round(st.calm),
        engage: Math.round(st.engage),
        showBars: sim.s.phase !== 'prep',
        fitCount: sim.fitCount(st),
        ask: sim.s.phase === 'prep' ? sim.requests().filter(r => r.who === id).map(r => sim.support(r.id).name).join('・') : '',
        why: canGo ? '' : whyNot(st),
      },
    });
    const back = () => {
      audio.se('click');
      if (sim.s.phase === 'prep') enterPrep();
      else talkTeacher();
    };
    // 待っているだけでは、1分ごとに落ちる安心感に追いつかない。こちらから行ける唯一の手。
    ui.setChoices(canGo
      ? [{ label: st.status === 'withdraw' ? `${k.name}さんに 声をかける`
                 : st.status === 'away'     ? W.awayGo(k.name)
                 : st.status === 'cool'     ? `${k.name}さんの ところへ行く`
                 : `${k.name}さんの ようすを見に行く`,
           next:true, onClick: () => {
             audio.se('click');
             if (sim.callOn(id)) { visitEv = sim.s.ev.event; return; }   // 画面は次のフレームで切り替わる
             // 押すまでのあいだに様子が変わった（パニックになった・別室へ行った等）。
             // 押せないボタンを残すと固まって見えるので、いまの様子で出し直す。
             ui.flash(`${k.name}さんの ようすが変わった。`);
             showProfile(id);
           } },
         { label: 'もどる', subBtn: true, onClick: back }]
      : [{ label: 'もどる', next:true, onClick: back }]);
    requestAnimationFrame(() => world.resize());
  }

  // 「見に行く」が出せないとき、短い1行の理由を返す。
  function whyNot(st) {
    const s = sim.s;
    if (s.phase === 'prep')                 return '';
    if (st.kouryu)                         return '交流学級に行っている。';
    if (st.status === 'out')                return W.whyOut;
    if (st.status === 'parked')             return '終わりまで休んでいる。';
    if (st.status === 'panic')              return 'パニックの対応を待っている。';
    if (sim.skipping())                     return 'いまは手がふさがっている。';
    if (!st.status && st.calm >= YELLOW_BELOW) return 'いまは おちついている。';
    if (st.status !== 'away' && s.stamina < 3) return '先生の体力が残っていない。';
    const wait = Math.max(1, Math.ceil((st.status === 'away' ? AWAY_RECALL : CALL_COOL) - (s.clock - st.calledAt)));
    return `さっき行ったばかり（あと ${wait}分）。`;
  }
  function enterPrep() {
    world.setProps(sim.s.placed); applyHomes();
    ui.setTalk({ name:TEACHER.name, id:'teacher', look:TEACHER.look, teacher:true,
      text:W.prepTalk(PREP_POINTS, sim.requests().length) });
    ui.setChoices([]);
    requestAnimationFrame(() => world.resize());
  }

  function evKidsList(worriedFn) {
    return evWhos().map(id => {
      const k = KIDS.find(x => x.id === id);
      return { id: k.id, name: k.name, look: k.look, worried: worriedFn(k) };
    });
  }

  function enterEvent() {
    const e = sim.s.ev.event, k = KIDS.find(x => x.id === e.who);
    // 看板を出したできごとは、看板の音がもう鳴っているので、いつもの音は重ねない
    audio.se(e.kind === 'panic' ? 'bad' : e.title.includes('チャイム') ? 'chime' : e === boardEv ? '' : 'event');
    // 崩れた瞬間だけ大ごまを出す。こちらから見に行った「まだ 席に戻れない」では出さない
    if (e.kind === 'panic' || (e.kind === 'away' && e.title === AWAY_EVENT.title)) ui.oogoma(e.kind, k.name);
    ui.setTalk({ name:evNames(), id:k.id, look:k.look, worried:true, title:e.title, text:e.text, late:!!e.late,
      whos:evKidsList(() => true), teacherSurprised:true });
    const active = [], missingIds = [];
    let hasFullCool = false;
    e.choices.forEach((c, i) => {
      const missing = c.needs && !sim.has(c.needs);
      const full = !missing && c.cool && sim.coolFree() <= 0;
      if (!sim.canPick(c)) {
        if (missing && !missingIds.includes(c.needs)) missingIds.push(c.needs);
        else if (full) hasFullCool = true;
        return;
      }
      const ready = c.needs && !missing && !full;
      active.push({
        label: c.text, min: c.min,
        pic: c.needs ? cardPic(c.needs, 'sm') : '',
        tag: ready ? '準備した支援' : null,
        onClick: () => {
          // 画面に残った古いボタンを押しても、何も起こさない（できごとが替わっていたら出し直す）
          if (sim.s.phase !== 'event' || sim.s.ev?.event !== e || sim.s.ev.stage !== 'ask') { resync(); return; }
          audio.se('click'); sim.choose(i);
          if (sim.s.ev.stage === 'mins') showMins(); else showChoiceResult();
        },
      });
    });
    const locked = [];
    if (missingIds.length) {
      locked.push({
        prefix: '用意していれば 選べた：',
        items: missingIds.map(id => ({ pic: cardPic(id, 'sm gray'), name: sim.support(id).name })),
      });
    }
    if (hasFullCool) {
      locked.push({
        prefix: 'いまは満員：',
        items: [{ pic: cardPic('cooldown', 'sm gray'), name: sim.support('cooldown').name }],
      });
    }
    ui.setChoices(active, locked);
    dirty.panel = true;
  }

  // 「クールダウンで休ませる」を選んだあと、何分いてもらうかを決める。
  // 長いほど落ち着くが、そのあいだ参加度は落ちつづける。
  function showMins() {
    const e = sim.s.ev.event, k = KIDS.find(x => x.id === e.who);
    ui.setTalk({ name:k.name, id:k.id, look:k.look, worried:true,
      whos:evKidsList(() => true), teacherSurprised:true,
      text:W.coolAsk(k.name),
      sub:'長いほど落ち着く。でも 参加度は下がる。' });
    ui.setChoices(COOL_MINS.map(min => ({
      label:`${min}分 休ませる`,          // 「〇分」のタグは時計が進む印なので、ここでは付けない
      onClick: () => {
        if (sim.s.phase !== 'event' || sim.s.ev?.stage !== 'mins') { resync(); return; }
        audio.se('click'); sim.chooseMins(min); showChoiceResult();
      },
    })));
    dirty.panel = true;
  }

  let lastPopEv = null;
  function showChoiceResult() {
    const { event:e, choice:c } = sim.s.ev;
    const k = KIDS.find(x => x.id === e.who);
    audio.se(c.kind === 'bad' ? 'bad' : c.kind === 'prevent' ? 'good' : 'soso');
    const ds = c.deltas?.length ? c.deltas : [{ id:e.who, name:k.name, dc:c.dc, de:c.de }];
    const clamp = v => Math.max(0, Math.min(100, Math.round(v)));
    const resKids = ds.map(d => {
      const kid = sim.kid(d.id);
      const dc = Math.round(d.dc), de = Math.round(d.de);
      const cNow = Math.round(kid.calm), eNow = Math.round(kid.engage);
      return {
        id: d.id, name: d.name,
        calm:   { prev: clamp(cNow - dc), now: cNow, diff: dc },
        engage: { prev: clamp(eNow - de), now: eNow, diff: de },
      };
    });
    const stNow = Math.round(sim.s.stamina), stCost = Math.round(c.cost);
    const tags = [
      c.min ? `この対応に ${c.min}分 かかった` : null,
      c.cool ? W.coolIn(c.mins) : null,
    ].filter(Boolean);
    const resData = { kids: resKids, stamina: { prev: clamp(stNow + stCost), now: stNow, cost: stCost }, tags };
    ui.setTalk({ name:evNames(), id:k.id, look:k.look, worried:c.kind === 'bad', text:c.res,
      resData,
      whos:evKidsList(kid => {
        const d = ds.find(x => x.id === kid.id) || ds[0];
        return !(d && d.dc > 0);
      }),
      teacherSurprised: c.kind === 'bad' });
    if (lastPopEv !== sim.s.ev) { lastPopEv = sim.s.ev; ui.bigPop(resData); }
    ui.setChoices([{ label: sim.s.clock >= DAY_MINUTES ? 'ふりかえる' : 'つづける', next:true,
      onClick: () => {
        if (sim.s.phase !== 'event' || sim.s.ev?.stage !== 'res') { resync(); return; }
        ui.clearBigPop();
        audio.se('click'); sim.resume(); dirty.panel = true; if (sim.s.phase === 'play') talkTeacher();
      } }]);
    dirty.panel = true;
  }

  // 画面とシミュレーションがずれたときに、いまの状態で下の欄を出し直す。
  // （古いボタンが残って「押しても何も起きない」＝固まって見える、を起こさないための保険）
  function resync() {
    const s = sim.s;
    if (s.phase === 'event') {
      if (s.ev.stage === 'mins') showMins();
      else if (s.ev.stage === 'res') showChoiceResult();
      else enterEvent();
    } else if (s.phase === 'play') talkTeacher();
    else if (s.phase === 'prep') enterPrep();
    dirty.panel = true;
  }

  // ---------- ループ ----------
  let last = performance.now(), accTop = 0, accPanel = 0;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const s = sim.s;

    // 時間割が切り替わった瞬間（始めた直後の「とうこう」も含む）にカットインを出す
    if (s.phase === 'play' || s.phase === 'event') {
      const segNow = sim.seg();
      if (segNow !== lastSeg) { lastSeg = segNow; cutAt = now; ui.cutin(segNow.label, segNow.cut); audio.se('cutin'); }
    }

    // できごとが続けて起きることがあるので、場面だけでなく「どのできごとか」も見る
    const evNow = s.phase === 'event' ? s.ev.event : null;
    // メニューなどを開いているあいだは、看板を落とさずに待つ（閉じたら落ちる）
    let due = !!evNow && evNow !== lastEvent && evNow !== visitEv && evNow !== boardEv;
    if (due && held === 0) {
      due = false; boardEv = evNow; boardOpen = false;
      ui.eventBoard({ delay: Math.max(0, 1200 - (now - cutAt)), onDrop: () => audio.se('board'), onOpen: () => { boardOpen = true; } });
    }
    const waiting = evNow && (due || !boardOpen);      // 看板が出ているあいだは、できごとの画面をまだ出さない（時間はもう止まっている）
    if (!waiting && (s.phase !== lastPhase || evNow !== lastEvent)) {
      if (s.phase === 'prep' && s.phase !== lastPhase) enterPrep();
      if (s.phase === 'event') enterEvent();
      if (s.phase === 'play' && (lastPhase === 'event' || lastPhase === 'prep')) talkTeacher();
      if (s.phase === 'result' && s.phase !== lastPhase) {
        audio.se(sim.result().over ? 'bad' : sim.result().stamina < 20 ? 'tired' : 'result');
        ui.showResult(sim, () => location.reload());
      }
      const wasEvent = lastPhase === 'event';
      lastPhase = s.phase; lastEvent = evNow; dirty.panel = dirty.top = true;
      if (s.phase === 'event' || wasEvent) {
        ui.renderTop(sim);
        requestAnimationFrame(() => world.resize());
        setTimeout(() => world.resize(), 280);
      }
    }

    sim.tick(dt);
    syncWorld(dt);
    world.step(dt);
    world.render();
    ui.setSpot(s.phase === 'event' && !waiting ? evWhos().map(id => world.screenOf(id)) : null);
    if (s.notice) {
      ui.flash(s.notice.text);
      if (s.notice.kind === 'withdraw') ui.oogoma('withdraw', KIDS.find(x => x.id === s.notice.who)?.name);
      s.notice = null;
    }
    audio.setMode(audioMode());

    // 看板のあいだと、いまの tick でできごとが起きた瞬間は、下の画面を切り替えない（看板で暗くなってから替える）
    if (waiting || (s.phase === 'event' && s.ev.event !== lastEvent)) { requestAnimationFrame(frame); return; }
    if ((accTop += dt) > .1) { accTop = 0; ui.renderTop(sim); }
    if (dirty.panel || (accPanel += dt) > .25) { accPanel = 0; dirty.panel = false; ui.renderPanel(sim, pickKid); }
    if (dirty.cards && s.phase === 'prep') { dirty.cards = false; ui.renderCards(sim, pickKid); }
    requestAnimationFrame(frame);
  }
  ui.renderTop(sim); ui.renderPanel(sim, pickKid); ui.renderCards(sim, pickKid);   // 最初の1枚から準備の画面で出す
  requestAnimationFrame(frame);
  window.__sim = sim; window.__world = world;   // 動作確認用
  if (!manga.off) manga.show({ op:true });       // えらぶ画面が消えていく下に、先に開いておく
}
