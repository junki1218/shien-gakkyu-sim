// 進行役：シミュレーション・3D・画面・音をつなぐ
import { KIDS, SUPPORTS, TEACHER, DAY_MINUTES, COOL_MINS} from './data.js';
import { createSim } from './sim.js';
import { createWorld } from './world.js';
import { createUI, preloadFaces } from './ui.js';
import { createAudio } from './audio.js';
import { createTutorial } from './tutorial.js';

const sim = createSim();
const world = createWorld(document.getElementById('canvas-wrap'), KIDS, SUPPORTS);
const audio = createAudio();
const COOLDOWN = SUPPORTS.find(s => s.id === 'cooldown').spot;
const DOOR = [0.8, 6.0];                       // 離席した子が向かう、教室のドア
const SEATPOS  = SUPPORTS.find(s => s.id === 'seat').spot;

const ui = createUI({
  onToggle: id => { sim.toggle(id); audio.se(sim.has(id) ? 'place' : 'off'); applyHomes(); dirty.panel = true; },
  onStart:  () => { audio.se('click'); sim.start(); dirty.panel = true; talkTeacher(); },
  onSpeed:  v  => { if (sim.s.phase === 'play') { audio.se('click'); sim.s.speed = v; dirty.top = true; } },
  onKid:    id => { audio.se('click'); showProfile(id); },
  onSound:  () => { audio.init(); audio.setEnabled(!audio.isEnabled()); ui.setSound(audio.isEnabled()); },
});

addEventListener('pointerdown', () => audio.init(), { once: true });
preloadFaces();

const dirty = { panel:true, top:true };
const pose = {};
const wander = {};
let lastPhase = null, lastEvent = null;

// ---- チュートリアル ----
// 開いているあいだは時間を止める（準備フェーズは元から止まっているので、途中で開いたとき用）。
let speedBeforeHelp = 1;
const tut = createTutorial({
  onOpen:  () => { speedBeforeHelp = sim.s.speed; if (sim.s.phase === 'play') sim.s.speed = 0; dirty.top = true; },
  onClose: () => { if (sim.s.phase === 'play') sim.s.speed = speedBeforeHelp || 1; dirty.top = true; },
});
document.getElementById('help').onclick = () => { audio.se('click'); tut.show(0); };
if (!tut.seenBefore) tut.show(0);

function applyHomes() {                       // 座席の変更を置いたら、メイさんの席を窓側へ
  const mei = world.people['mei'];
  if (mei) mei.home = sim.has('seat') ? [SEATPOS[0], SEATPOS[1] - .78] : [5.1, 5.0 - .78];
}

function setPose(id, p) { if (pose[id] !== p) { pose[id] = p; world.setPose(id, p); } }

function syncWorld(dt) {
  const s = sim.s, kind = sim.seg().kind;
  world.setProps(s.placed);
  const evWho = s.phase === 'event' ? s.ev.event.who : null;
  const seated = s.phase === 'prep' || kind === 'kai' || kind === 'study';
  for (const k of s.kids) {
    const kd = KIDS.find(x => x.id === k.id);
    world.setVisible(k.id, k.status !== 'out');        // 別室へ行った子は、もう教室にいない
    if (k.status === 'out') { world.setMark(k.id, 'out', '#9FB3D0'); continue; }
    if (k.status === 'panic') {                        // 耳をふさいでうずくまる
      setPose(k.id, 'ears');
    } else if (k.status === 'away') {                  // ドアのほうへ出ていこうとする
      setPose(k.id, 'idle');
      world.walkTo(k.id, DOOR[0], DOOR[1]);
    } else if (k.status === 'withdraw') {              // 席で机に伏せる
      const h = world.people[k.id].home;
      if (world.atHome(k.id)) { world.placeAt(k.id, h[0], h[1]); setPose(k.id, 'down'); }
      else { setPose(k.id, 'idle'); world.walkTo(k.id, h[0], h[1]); }
    } else if (k.status === 'cool' || k.status === 'parked') {   // クールダウンスペースで休む
      setPose(k.id, 'idle');
      const n = sim.s.kids.filter(o => o.status === 'cool' || o.status === 'parked')
                          .findIndex(o => o.id === k.id);     // 3人まで入るので ずらして置く
      world.walkTo(k.id, COOLDOWN[0] + .25, COOLDOWN[1] - .6 + n * .6);  // 仕切りの中に収まる3か所
    } else if (k.id === evWho) {
      setPose(k.id, kd.traits.includes('sound') ? 'ears' : 'idle');
    } else if (seated) {
      const h = world.people[k.id].home;
      if (world.atHome(k.id)) { world.placeAt(k.id, h[0], h[1]); setPose(k.id, 'sit'); }
      else { setPose(k.id, 'idle'); world.walkTo(k.id, h[0], h[1]); }
    } else {                                           // とうこう：荷物を置きに動きまわる
      setPose(k.id, 'idle');
      wander[k.id] = (wander[k.id] ?? Math.random()*3) - dt;
      if (wander[k.id] <= 0) {
        wander[k.id] = 2.5 + Math.random()*3.5;
        world.walkTo(k.id, 1.4 + Math.random()*7.2, 1.6 + Math.random()*4.4);
      }
    }
    world.setMark(k.id, k.mark,
      ['hard','panic','away'].includes(k.mark) ? '#E07A7A'
      : k.mark === 'down' ? '#D7A8E0' : k.mark === 'focus' ? '#7FD6A8' : '#8FB7EE');
  }
  world.setHelper(!s.kids.some(k => k.status === 'out'));   // T2が付き添って出たら、教室からいなくなる
}

function audioMode() {
  const s = sim.s;
  if (s.phase === 'result') return 'off';
  if (s.phase === 'event') return 'event';
  if (s.phase === 'play' && (sim.skipping() || s.speed === 2)) return 'fast';
  return 'normal';
}

function talkTeacher() {
  ui.setTalk({ name:TEACHER.name, id:'teacher', look:TEACHER.look, teacher:true,
    text:'子どもたちが登校してきた。時間は自動で進み、できごとが起きると止まる。',
    sub:'右の一覧で一人ひとりの安心度・参加度が見られる。名前を押すとプロフィールが出る。<br>上のバーの「先生の体力」は、こまかく個別に動くほど減っていく。' });
  ui.setChoices([]);
}

function showProfile(id) {
  const k = KIDS.find(x => x.id === id), st = sim.kid(id);
  const left = Math.max(0, Math.ceil(st.coolUntil - sim.s.clock));
  const where = st.status === 'out'      ? '別室にいる。'
              : st.status === 'cool'     ? `クールダウンスペースにいる（あと ${left}分）。`
              : st.status === 'parked'   ? 'クールダウンスペースで、終わりまで過ごす。'
              : st.status === 'panic'    ? 'パニックになっている。'
              : st.status === 'away'     ? '席を立っている。'
              : st.status === 'withdraw' ? '机に伏せたまま、声を上げない。' : '';
  ui.setTalk({ name:k.name, id:k.id, look:k.look, worried:!!st.status,
    text:`すきなこと：${k.profile.suki}\nにがてなこと：${k.profile.nigate}\n落ち着ける方法：${k.profile.ochitsuku}\n伝え方：${k.profile.tsutae}`,
    sub: sim.s.phase === 'prep'
      ? `この子に合う支援は、いま ${sim.fitCount(st)} 個置いてある。`
      : `${where}安心度 ${Math.round(st.calm)} ／ 参加度 ${Math.round(st.engage)}（合う支援 ${sim.fitCount(st)} 個）` });
  // 待っているだけでは、1分に1ずつ落ちる安心度に追いつかない。こちらから行ける唯一の手。
  ui.setChoices(sim.callable(id)
    ? [{ label: st.status === 'withdraw' ? `${k.name}さんに 声をかける`
               : st.status === 'cool'     ? `${k.name}さんの ところへ行く`
               : `${k.name}さんの ようすを見に行く`,
         next:true, onClick: () => { audio.se('click'); if (sim.callOn(id)) enterEvent(); } }]
    : []);
}
function enterPrep() {
  world.setProps(sim.s.placed); applyHomes();
  ui.setTalk({ name:TEACHER.name, id:'teacher', look:TEACHER.look, teacher:true,
    text:'子どもたちが登校してくる前の時間。プロフィールを見て、教室に支援を用意しておこう。',
    sub:'その場の声かけよりも、先に用意しておいた支援のほうが強く効き、先生の体力も減らない。6ポイントぶんしか置けない。' });
  ui.setChoices([]);
}

function enterEvent() {
  const e = sim.s.ev.event, k = KIDS.find(x => x.id === e.who);
  audio.se(e.kind === 'panic' ? 'bad' : e.title.includes('チャイム') ? 'chime' : 'event');
  ui.setTalk({ name:k.name, id:k.id, look:k.look, worried:true, text:`【${e.title}】\n${e.text}` });
  ui.setChoices(e.choices.map((c, i) => {
    const ready = c.needs && sim.has(c.needs);
    const missing = c.needs && !sim.has(c.needs);
    return {
      label: c.text, min: c.min,
      tag: ready ? '準備した支援' : missing ? '用意していない' : null,
      tagGray: !!missing,
      onClick: () => { audio.se('click'); sim.choose(i);
                       if (sim.s.ev.stage === 'mins') showMins(); else showChoiceResult(); },
    };
  }));
  dirty.panel = true;
}

// 「クールダウンで休ませる」を選んだあと、何分いてもらうかを決める。
// 長いほど落ち着くが、そのあいだ参加度は落ちつづける。
function showMins() {
  const e = sim.s.ev.event, k = KIDS.find(x => x.id === e.who);
  ui.setTalk({ name:k.name, id:k.id, look:k.look, worried:true,
    text:`${k.name}さんを クールダウンスペースで 休ませる。\n何分 いてもらいますか。`,
    sub:'決めた時間は、そこにいてもらう。長いほど落ち着くが、そのあいだ参加度は落ちつづける。<br>早く戻したくなったら、一覧の名前を押して声をかける（本人の安心度は少し下がる）。' });
  ui.setChoices(COOL_MINS.map(min => ({
    label:`${min}分 休ませる`,          // 「〇分」のタグは時計が進む印なので、ここでは付けない
    onClick: () => { audio.se('click'); sim.chooseMins(min); showChoiceResult(); },
  })));
  dirty.panel = true;
}

function showChoiceResult() {
  const { event:e, choice:c } = sim.s.ev;
  const k = KIDS.find(x => x.id === e.who);
  audio.se(c.kind === 'bad' ? 'bad' : c.kind === 'prevent' && !c.weakened ? 'good' : 'soso');
  const sign = v => (v > 0 ? '+' : '') + Math.round(v);
  const extra = [
    `${k.name}：安心度 ${sign(c.dc)} ／ 参加度 ${sign(c.de)}`,
    `先生の体力 -${c.cost}`,
    c.min ? `この対応に ${c.min}分 かかった` : null,
    c.cool ? `${c.mins}分 クールダウンスペースにいる` : null,
  ].filter(Boolean).join('　／　');
  ui.setTalk({ name:k.name, id:k.id, look:k.look, worried:c.kind === 'bad', text:c.res,
    sub:(c.weakened ? '用意していなかったので、その場でなんとかするしかなかった。効果は半分。<br>' : '') + extra });
  ui.setChoices([{ label: sim.s.clock >= DAY_MINUTES ? 'ふりかえる' : 'つづける', next:true,
    onClick: () => { audio.se('click'); sim.resume(); dirty.panel = true; if (sim.s.phase === 'play') talkTeacher(); } }]);
  dirty.panel = true;
}

// ---------- ループ ----------
let last = performance.now(), accTop = 0, accPanel = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  const s = sim.s;

  // できごとが続けて起きることがあるので、場面だけでなく「どのできごとか」も見る
  const evNow = s.phase === 'event' ? s.ev.event : null;
  if (s.phase !== lastPhase || evNow !== lastEvent) {
    if (s.phase === 'prep' && s.phase !== lastPhase) enterPrep();
    if (s.phase === 'event') enterEvent();
    if (s.phase === 'result' && s.phase !== lastPhase) {
      audio.se(sim.result().over ? 'bad' : sim.result().stamina < 20 ? 'tired' : 'result');
      ui.showResult(sim, () => location.reload());
    }
    lastPhase = s.phase; lastEvent = evNow; dirty.panel = dirty.top = true;
  }

  sim.tick(dt);
  syncWorld(dt);
  world.step(dt);
  world.render();
  ui.setSpot(s.phase === 'event' ? world.screenOf(s.ev.event.who) : null);
  if (s.notice) { ui.flash(s.notice.text); s.notice = null; }
  audio.setMode(audioMode());

  if ((accTop += dt) > .1) { accTop = 0; ui.renderTop(sim); }
  if (dirty.panel || (accPanel += dt) > .25) { accPanel = 0; dirty.panel = false; ui.renderPanel(sim); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__sim = sim; window.__world = world; window.__audio = audio;   // 動作確認用
