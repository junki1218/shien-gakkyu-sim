// 進行役：シミュレーション・3D・画面をつなぐ
import { KIDS, SUPPORTS, DAY_MINUTES } from './data.js';
import { createSim } from './sim.js';
import { createWorld } from './world.js';
import { createUI } from './ui.js';

const sim = createSim();
const world = createWorld(document.getElementById('canvas-wrap'), KIDS, SUPPORTS);
const TEACHER = { skin:'#F2C9A0', hair:'#2E2A28', style:'bob', shirt:'#4C7A93' };
const COOLDOWN = SUPPORTS.find(s => s.id === 'cooldown').spot;
const SEATPOS  = SUPPORTS.find(s => s.id === 'seat').spot;

const ui = createUI({
  onToggle: id => { sim.toggle(id); world.setProps(sim.s.placed); applyHomes(); dirty.panel = true; },
  onStart:  () => { sim.start(); dirty.panel = true; talkTeacher(); },
  onSpeed:  v  => { if (sim.s.phase === 'play') { sim.s.speed = v; dirty.top = true; } },
  onKid:    id => showProfile(id),
});

const dirty = { panel:true, top:true };
const pose = {};            // 直前のポーズ
let wander = {};            // 歩き回る目標の再抽選タイマー
let lastPhase = null;

function applyHomes() {                       // 座席の変更を置いたら、メイさんの席を窓側へ
  const mei = world.people['mei'];
  if (!mei) return;
  mei.home = sim.has('seat') ? [SEATPOS[0], SEATPOS[1] - .78] : [5.1, 5.0 - .78];
}

function setPose(id, p) { if (pose[id] !== p) { pose[id] = p; world.setPose(id, p); } }

function syncWorld(dt) {
  const s = sim.s, kind = sim.seg().kind;
  world.setProps(s.placed);
  const evWho = s.phase === 'event' ? s.ev.event.who : null;
  for (const k of s.kids) {
    const kd = KIDS.find(x => x.id === k.id);
    if (k.resting && sim.has('cooldown')) {
      setPose(k.id, 'idle');
      world.walkTo(k.id, COOLDOWN[0] + .2, COOLDOWN[1] - .2);
    } else if (k.id === evWho) {
      setPose(k.id, kd.traits.includes('sound') ? 'ears' : 'idle');
    } else if (s.phase === 'prep' || kind === 'study' || kind === 'kai') {
      const h = world.people[k.id].home;
      if (world.atHome(k.id)) { world.placeAt(k.id, h[0], h[1]); setPose(k.id, 'sit'); }
      else { setPose(k.id, 'idle'); world.walkTo(k.id, h[0], h[1]); }
    } else {
      setPose(k.id, 'idle');
      wander[k.id] = (wander[k.id] ?? Math.random()*4) - dt;
      if (wander[k.id] <= 0) {
        wander[k.id] = 3 + Math.random()*4;
        world.walkTo(k.id, 1.2 + Math.random()*7.6, 1.6 + Math.random()*4.4);
      }
    }
    world.setMark(k.id, k.mark, k.mark === 'hard' ? '#E07A7A' : k.mark === 'focus' ? '#7FD6A8' : '#8FB7EE');
  }
}

function talkTeacher() {
  ui.setTalk('担任（あなた）', TEACHER,
    '子どもたちが動きはじめた。時間は自動で進み、できごとが起きると止まる。',
    '右の一覧で一人ひとりの安心度・参加度が見られる。名前を押すとプロフィールが出る。', true);
  ui.setChoices([]);
}

function showProfile(id) {
  const k = KIDS.find(x => x.id === id), st = sim.kid(id);
  const fit = sim.fitCount(st);
  ui.setTalk(k.name, k.look,
    `すきなこと：${k.profile.suki}\nにがてなこと：${k.profile.nigate}\n落ち着ける方法：${k.profile.ochitsuku}\n伝え方：${k.profile.tsutae}`,
    sim.s.phase === 'prep'
      ? `この子に合う支援は、いま ${fit} 個置いてある。`
      : `安心度 ${Math.round(st.calm)} ／ 参加度 ${Math.round(st.engage)}（合う支援 ${fit} 個）`);
  ui.setChoices([]);
}

function enterPrep() {
  world.setProps(sim.s.placed); applyHomes();
  ui.setTalk('担任（あなた）', TEACHER,
    '授業がはじまる前の時間。子どもたちのプロフィールを見て、教室に支援を用意しておこう。',
    'その場の声かけよりも、先に用意しておいた支援のほうが強く効く。6ポイントぶんしか置けない。', true);
  ui.setChoices([]);
}

function enterEvent() {
  const e = sim.s.ev.event, k = KIDS.find(x => x.id === e.who);
  ui.setTalk(k.name, k.look, `【${e.title}】\n${e.text}`);
  ui.setChoices(e.choices.map((c, i) => {
    const ready = c.needs && sim.has(c.needs);
    const missing = c.needs && !sim.has(c.needs);
    return {
      label: c.text,
      tag: ready ? '準備した支援' : missing ? '用意していない' : null,
      tagGray: !!missing,
      onClick: () => { sim.choose(i); showChoiceResult(); },
    };
  }));
  dirty.panel = true;
}

function showChoiceResult() {
  const { event:e, choice:c } = sim.s.ev;
  const k = KIDS.find(x => x.id === e.who);
  const f = c.weakened ? .5 : 1;
  const sign = v => (v > 0 ? '+' : '') + Math.round(v);
  const num = `${k.name}：安心度 ${sign(c.eff.calm * (c.eff.calm > 0 ? f : 1))} ／ 参加度 ${sign(c.eff.engage * (c.eff.engage > 0 ? f : 1))}`;
  ui.setTalk(k.name, k.look, c.res,
    (c.weakened ? '用意していなかったので、その場でなんとかするしかなかった。効果は半分。<br>' : '') + num);
  ui.setChoices([{ label: sim.s.clock >= DAY_MINUTES ? '1日をふりかえる' : 'つづける', next:true,
                   onClick: () => { sim.resume(); dirty.panel = true; if (sim.s.phase === 'play') talkTeacher(); } }]);
  dirty.panel = true;
}

// ---------- ループ ----------
let last = performance.now(), accTop = 0, accPanel = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  const s = sim.s;

  if (s.phase !== lastPhase) {
    if (s.phase === 'prep') enterPrep();
    if (s.phase === 'event') enterEvent();
    if (s.phase === 'result') ui.showResult(sim, () => location.reload());
    lastPhase = s.phase; dirty.panel = dirty.top = true;
  }

  sim.tick(dt);
  syncWorld(dt);
  world.step(dt);
  world.render();
  ui.setSpot(s.phase === 'event' ? world.screenOf(s.ev.event.who) : null);

  if ((accTop += dt) > .1) { accTop = 0; ui.renderTop(sim); }
  if (dirty.panel || (accPanel += dt) > .25) {
    accPanel = 0; dirty.panel = false; ui.renderPanel(sim);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__sim = sim; window.__world = world;   // 動作確認用
