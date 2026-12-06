// ゲームの進行と、安心度・参加度・先生の体力の計算。
import { KIDS, SUPPORTS, EVENTS, TIMETABLE, DAY_MINUTES, PREP_POINTS, CLEAR_LINE,
         STAMINA_MAX, START_HOUR, START_MIN } from './data.js';

const clamp = v => Math.max(0, Math.min(100, v));

export function createSim() {
  const s = {
    phase: 'prep',          // prep | play | event | result
    clock: 0,               // 開始からの分
    speed: 1,               // 0=一時停止 1=ふつう 2=2倍速
    skipTo: 0,              // 「〇分かかる対応」で早送りする先
    stamina: STAMINA_MAX,   // 先生の体力
    placed: [],
    kids: KIDS.map(k => ({ id:k.id, name:k.name, calm:k.calm, engage:k.engage,
                           traits:k.traits, mark:'', resting:false, restUntil:0 })),
    fired: [],
    log: [],
    ev: null,
  };

  const kid = id => s.kids.find(k => k.id === id);
  const support = id => SUPPORTS.find(x => x.id === id);
  const pointsLeft = () => PREP_POINTS - s.placed.reduce((a,id) => a + support(id).cost, 0);
  const has = id => s.placed.includes(id);
  const skipping = () => s.skipTo > s.clock;

  function toggle(id) {
    if (s.phase !== 'prep') return;
    const i = s.placed.indexOf(id);
    if (i >= 0) s.placed.splice(i,1);
    else if (support(id).cost <= pointsLeft()) s.placed.push(id);
  }

  const fitCount = k => s.placed.filter(id => support(id).tags.some(t => k.traits.includes(t))).length;
  const segAt = t => TIMETABLE.find(x => t >= x.from && t < x.to) || TIMETABLE[TIMETABLE.length-1];
  const seg = () => segAt(s.clock);

  function timeLabel() {
    const total = START_HOUR*60 + START_MIN + Math.floor(s.clock);
    return `${Math.floor(total/60)}:${String(total%60).padStart(2,'0')}`;
  }

  // 先生の体力が切れてくると、同じ対応でも効きが悪くなる
  const tired = () => s.stamina >= 35 ? 1 : s.stamina >= 18 ? 0.75 : 0.55;

  // 安心度は、何もしなければ下がりつづける。
  // 学校にいるだけで気を張っている、というのが出発点。合った支援はその下がり方をゆるめるが、
  // 時間が経つだけで安心度が「上がる」ことはない（上げられるのは対応と休けいだけ）。
  const CALM_BASE = -0.20;   // 1分あたりの、ただ過ごしているだけで減るぶん
  const CALM_EASE = 0.055;   // 合った支援1つが、下がり方をゆるめる量
  const CALM_CAP  = -0.035;  // どれだけ整えても、これより上向きにはならない

  // ---- 毎フレームの変化（dt = ゲーム内の分）----
  function drift(dt) {
    const k2 = seg().kind;
    s.stamina = Math.max(0, s.stamina - 0.12 * dt);
    for (const k of s.kids) {
      const fit = fitCount(k);
      let dc = CALM_BASE, de = 0;

      if (k2 === 'arrive') {
        if (k.traits.includes('crowd') || k.traits.includes('sound'))
          dc -= has('cooldown') || has('seat') ? 0.04 : 0.20;      // 玄関と廊下の混雑
        if (k.traits.includes('transition') || k.traits.includes('change'))
          dc -= has('schedule') || has('timer') ? 0.03 : 0.15;     // 何が始まるか分からない
      } else if (k2 === 'kai') {
        de += 0.02;
        if (k.traits.includes('change')) dc -= has('schedule') ? 0.04 : 0.19;
        if (k.traits.includes('crowd'))  dc -= has('seat') ? 0.03 : 0.11;
      } else if (k2 === 'study') {
        de -= 0.15;                                          // 席に座り続ける負荷
        if (k.traits.includes('difficult')) de -= has('taskbox') ? 0.04 : 0.28;
        if (k.traits.includes('sound'))     dc -= has('earmuff') || has('seat') ? 0.04 : 0.19;
      }

      dc = Math.min(CALM_CAP, dc + fit * CALM_EASE);         // 合った支援は下がり方をゆるめるだけ
      de += fit * 0.035;                                     // 参加度のほうは、支援で上向きになる

      // 休けい（自分で避難する／「〇分休む」対応で送られた）
      if (k.restUntil > s.clock) k.resting = true;
      else if (k.restUntil) { k.restUntil = 0; k.resting = false; }
      else if (has('cooldown')) {
        if (!k.resting && k.calm < 36) k.resting = true;
        if (k.resting && k.calm >= 58) k.resting = false;
      } else k.resting = false;
      if (k.resting) { dc += 1.6; de -= 0.08; }

      k.calm   = clamp(k.calm   + dc*dt);
      k.engage = clamp(k.engage + de*dt);
      k.mark = markOf(k);
    }
  }

  function markOf(k) {
    if (k.resting) return 'rest';
    if (k.calm < 40) return 'hard';
    if (k.engage < 45) return 'stop';
    if (k.calm < 55) return 'lost';
    if (k.calm >= 68 && k.engage >= 66) return 'focus';
    return '';
  }

  const avg = key => Math.round(s.kids.reduce((a,k) => a + k[key], 0) / s.kids.length);

  // ---- 進行 ----
  function tick(realDt) {
    if (s.phase !== 'play') return;
    if (s.speed === 0 && !skipping()) return;
    const rate = skipping() ? 1.8 : s.speed === 2 ? 1.4 : 0.7;   // ふつう＝85分を約2分
    let dt = realDt * rate;
    if (skipping()) dt = Math.min(dt, s.skipTo - s.clock);
    s.clock = Math.min(DAY_MINUTES, s.clock + dt);
    drift(dt);
    if (skipping()) return;                                       // 早送り中はイベントを出さない
    const due = EVENTS.find(e => !s.fired.includes(e.at) && s.clock >= e.at);
    if (due) { s.fired.push(due.at); s.ev = { event:due, choice:null, stage:'ask' }; s.phase = 'event'; return; }
    if (s.clock >= DAY_MINUTES) finish();
  }

  function choose(idx) {
    if (s.phase !== 'event' || s.ev.stage !== 'ask') return;
    const e = s.ev.event, c = e.choices[idx];
    const weakened = !!(c.needs && !has(c.needs));
    const f = (weakened ? 0.5 : 1) * tired();
    const target = kid(e.who);
    const dc = c.eff.calm   * (c.eff.calm   > 0 ? f : 1);
    const de = c.eff.engage * (c.eff.engage > 0 ? f : 1);
    target.calm = clamp(target.calm + dc);
    target.engage = clamp(target.engage + de);
    for (const k of s.kids) {                  // まわりの子への波及は本人より小さい
      if (k.id !== target.id) {
        k.calm   = clamp(k.calm   + (c.cls?.calm   ?? 0) * 0.6 * (c.cls?.calm   > 0 ? f : 1));
        k.engage = clamp(k.engage + (c.cls?.engage ?? 0) * 0.6 * (c.cls?.engage > 0 ? f : 1));
      }
      k.mark = markOf(k);
    }
    s.stamina = Math.max(0, s.stamina - (c.st ?? 5) - (c.min ?? 0) * 0.8);
    s.log.push({ at:timeLabel(), title:e.title, who:target.name, text:c.text,
                 kind:weakened ? 'weak' : c.kind, min:c.min ?? 0, weakened,
                 dc:Math.round(dc), de:Math.round(de), st:Math.round((c.st ?? 5) + (c.min ?? 0) * 0.8) });
    s.ev.choice = { ...c, weakened, dc, de };
    s.ev.stage = 'res';
  }

  // 「〇分かかる対応」を選んだら、その分だけ時計を早送りする
  function resume() {
    const c = s.ev?.choice;
    if (c?.min) {
      s.skipTo = Math.min(DAY_MINUTES, s.clock + c.min);
      if (c.stay === 'cooldown') kid(s.ev.event.who).restUntil = s.skipTo;
    }
    s.ev = null;
    if (s.clock >= DAY_MINUTES) finish();
    else { s.phase = 'play'; if (s.speed === 0) s.speed = 1; }
  }

  function finish() { s.phase = 'result'; s.speed = 0; s.skipTo = 0; }
  function start()  { s.phase = 'play'; s.speed = 1; }

  function result() {
    const calm = avg('calm'), engage = avg('engage'), st = Math.round(s.stamina);
    const cleared = calm >= CLEAR_LINE && engage >= CLEAR_LINE;
    let score = (calm + engage) / 2;
    if (st < 20) score -= 8; else if (st < 40) score -= 4;      // 先生が持たない日は良い日ではない
    const rank = !cleared ? '立て直しが必要'
               : score >= 78 ? 'よく整った教室'
               : score >= 64 ? 'おおむね安心して過ごせた' : 'ところどころ立て直しが必要';
    const note = st < 20 ? '先生の体力が残っていない。この日のやり方は明日は続かない。'
               : st < 40 ? '先生の体力がかなり減った。あと半日もつかどうか。'
               : '先生の体力にも余裕が残った。';
    const t = { prevent:0, onsite:0, bad:0, weak:0 };
    for (const l of s.log) t[l.kind === 'weak' ? 'weak' : l.kind]++;
    return { calm, engage, stamina:st, cleared, rank, note, tally:t, line:CLEAR_LINE };
  }

  return { s, kid, support, SUPPORTS, KIDS, EVENTS, TIMETABLE,
           toggle, pointsLeft, has, seg, segAt, timeLabel, skipping,
           avg, tick, choose, resume, start, finish, result, fitCount };
}
