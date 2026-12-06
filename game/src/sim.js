// ゲームの進行と、安心度・参加度の計算。
import { KIDS, SUPPORTS, EVENTS, TIMETABLE, DAY_MINUTES, PREP_POINTS, CLEAR_LINE,
         START_HOUR, START_MIN } from './data.js';

const clamp = v => Math.max(0, Math.min(100, v));

export function createSim() {
  const s = {
    phase: 'prep',          // prep | play | event | result
    clock: 0,               // 開始からの分
    speed: 1,               // 0=一時停止 1=ふつう 2=2倍速
    placed: [],             // 配置した支援ID
    kids: KIDS.map(k => ({ id:k.id, name:k.name, calm:k.calm, engage:k.engage,
                           traits:k.traits, mark:'', resting:false })),
    fired: [],
    log: [],
    ev: null,               // 進行中のイベント {event, choice, phase:'ask'|'res'}
  };

  const kid = id => s.kids.find(k => k.id === id);
  const support = id => SUPPORTS.find(x => x.id === id);
  const pointsUsed = () => s.placed.reduce((a,id) => a + support(id).cost, 0);
  const pointsLeft = () => PREP_POINTS - pointsUsed();
  const has = id => s.placed.includes(id);

  function toggle(id) {
    if (s.phase !== 'prep') return;
    const i = s.placed.indexOf(id);
    if (i >= 0) s.placed.splice(i,1);
    else if (support(id).cost <= pointsLeft()) s.placed.push(id);
  }

  // 置いた支援が、その子の苦手に合っているか
  const fitCount = k => s.placed.filter(id => support(id).tags.some(t => k.traits.includes(t))).length;

  const segAt = t => TIMETABLE.find(x => t >= x.from && t < x.to) || TIMETABLE[TIMETABLE.length-1];
  const seg = () => segAt(s.clock);

  function timeLabel() {
    const total = START_HOUR*60 + START_MIN + Math.floor(s.clock);
    return `${Math.floor(total/60)}:${String(total%60).padStart(2,'0')}`;
  }

  // ---- 毎フレームの変化（dt = ゲーム内の分）----
  function drift(dt) {
    const k2 = seg().kind;
    for (const k of s.kids) {
      const fit = fitCount(k);
      let dc = 0, de = 0;

      dc -= 0.035;                                          // 1日ぶんの疲れ
      if (k2 === 'study') {
        de -= 0.07;                                         // 席に座り続ける負荷
        if (k.traits.includes('difficult')) de -= has('taskbox') ? 0.02 : 0.13;
        if (k.traits.includes('sound'))     dc -= has('earmuff') || has('seat') ? 0.02 : 0.09;
      } else if (k2 === 'break') {
        de += 0.07;                                         // 遊びで参加度は上がる
        if (k.traits.includes('crowd') || k.traits.includes('sound'))
          dc -= has('cooldown') || has('seat') ? 0.04 : 0.16;   // にぎやかさが効く
      } else if (k2 === 'jiritsu') {
        de += 0.03;
        if (k.traits.includes('transition')) dc -= has('timer') || has('schedule') ? 0.02 : 0.10;
      } else if (k2 === 'prep' || k2 === 'kai') {
        if (k.traits.includes('change')) dc -= has('schedule') ? 0.02 : 0.09;
      }

      dc += fit * 0.022;                                    // 合った支援がある安心感
      de += fit * 0.016;

      // クールダウンへの自主避難（置いてある場合だけ）
      if (has('cooldown')) {
        if (!k.resting && k.calm < 36) k.resting = true;
        if (k.resting) { dc += 0.9; de -= 0.05; if (k.calm >= 58) k.resting = false; }
      } else k.resting = false;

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
    const dt = realDt * (s.speed === 2 ? 0.833 : 0.4167) ; // ふつう=8分で200分
    if (s.speed === 0) return;
    s.clock = Math.min(DAY_MINUTES, s.clock + dt);
    drift(dt);
    const due = EVENTS.find(e => !s.fired.includes(e.id ?? e.at) && s.clock >= e.at);
    if (due) { s.fired.push(due.id ?? due.at); s.ev = { event:due, choice:null, stage:'ask' }; s.phase = 'event'; return; }
    if (s.clock >= DAY_MINUTES) finish();
  }

  function choose(idx) {
    if (s.phase !== 'event' || s.ev.stage !== 'ask') return;
    const e = s.ev.event, c = e.choices[idx];
    const weakened = !!(c.needs && !has(c.needs));
    const f = weakened ? 0.5 : 1;
    const target = kid(e.who);
    target.calm   = clamp(target.calm   + c.eff.calm   * (c.eff.calm   > 0 ? f : 1));
    target.engage = clamp(target.engage + c.eff.engage * (c.eff.engage > 0 ? f : 1));
    for (const k of s.kids) {                 // まわりの子への波及は本人より小さい
      if (k.id !== target.id) {
        k.calm   = clamp(k.calm   + (c.cls?.calm   ?? 0) * 0.6 * (c.cls?.calm   > 0 ? f : 1));
        k.engage = clamp(k.engage + (c.cls?.engage ?? 0) * 0.6 * (c.cls?.engage > 0 ? f : 1));
      }
      k.mark = markOf(k);
    }
    s.log.push({ at:timeLabel(), title:e.title, who:target.name, text:c.text,
                 kind:weakened ? 'weak' : c.kind, needs:c.needs, weakened });
    s.ev.choice = { ...c, weakened };
    s.ev.stage = 'res';
  }

  function resume() {
    s.ev = null;
    if (s.clock >= DAY_MINUTES) finish();
    else { s.phase = 'play'; if (s.speed === 0) s.speed = 1; }
  }

  function finish() {
    s.phase = 'result'; s.speed = 0;
  }

  function start() { s.phase = 'play'; s.speed = 1; }

  function result() {
    const calm = avg('calm'), engage = avg('engage');
    const cleared = calm >= CLEAR_LINE && engage >= CLEAR_LINE;
    const score = (calm + engage) / 2;
    const rank = score >= 78 ? 'よく整った教室' : score >= 64 ? 'おおむね安心して過ごせた'
               : score >= 52 ? 'ところどころ立て直しが必要' : '立て直しが必要';
    const t = { prevent:0, onsite:0, bad:0, weak:0 };
    for (const l of s.log) t[l.kind === 'weak' ? 'weak' : l.kind]++;
    return { calm, engage, cleared, rank, tally:t, line:CLEAR_LINE };
  }

  return { s, kid, support, SUPPORTS, KIDS, EVENTS, TIMETABLE,
           toggle, pointsLeft, pointsUsed, has, seg, segAt, timeLabel,
           avg, tick, choose, resume, start, finish, result, fitCount };
}
