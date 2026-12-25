import { createSim } from '../app/src/sim.js';
import * as D from '../app/src/data.js';
import { EVENTS, ALL_EVENTS, TODAY, CLOCK_RATE, CALM_DROP, DRIFT_RATE, COOL_SEATS, COOL_SELF, COOL_MINS, CALM_PER_MIN, AWAY_RECALL, LATE_MULT,
         HARM_PER_MIN, YELLOW_BELOW, PINK_FROM, PRETALK_EVENTS, LUNCH_HEAL,
         SUPPORTS, KIDS, TIMETABLE, DAY_MINUTES } from '../app/src/data.js';
const DT = 0.05 / CLOCK_RATE.normal;   // 1回で ゲーム内0.05分
let ng = 0;
const ok = (n,c,x='') => { console.log((c?'  OK  ':'  NG  ')+n+(x?'   '+x:'')); if(!c) ng++; };

// 台本のイベントを止めた、検査用の1日
function fresh(placed = []) {
  const sim = createSim();
  placed.forEach(id => sim.toggle(id));
  sim.start();
  EVENTS.forEach(e => sim.s.fired.push(e.id));   // 台本のできごとは出さない
  return sim;
}
const clearQueue = sim => { sim.s.queue = []; sim.s.ev = null; sim.s.phase = 'play'; };
function mins(sim, m) {                           // 割り込みは捨てて、時間だけ進める
  const end = sim.s.clock + m;
  let g = 0;
  while (sim.s.clock < end - 1e-9 && g++ < 200000) {
    if (sim.s.phase !== 'play') clearQueue(sim);
    sim.tick(DT);
  }
}

console.log('① 安心感は全員 1分に1 下がる');
{
  const sim = fresh();
  const b = sim.s.kids.map(k => k.calm);
  mins(sim, 10);
  const d = sim.s.kids.map((k,i) => +(b[i] - k.calm).toFixed(2));
  ok(`10分たった（実測 ${sim.s.clock.toFixed(1)}分）`, Math.abs(sim.s.clock - 10) < 0.1);
  // 共通の下がりは全員同じ。そのうえに「その時間ならではの負担」がのるので、
  // 苦手が2つ重なる子（リン＝切り替え＋急な変更）はいちばん多く下がる。
  ok('全員 共通の下がりぶんは下がった',
     d.every(x => x >= CALM_DROP*10 - 0.1), d.join(' '));
  ok('下がりすぎてはいない（共通ぶんの2倍まで）',
     d.every(x => x <= CALM_DROP*10 * 2), d.join(' '));
}

console.log('② 30を切ると、その子のやり方で崩れる');
{
  const sim = fresh();
  sim.s.kids.forEach(k => { k.calm = 80; });
  sim.kid('haruto').calm = 30.1;                       // hard:'away'
  mins(sim, 1);
  ok('ハルトが離席した', sim.kid('haruto').status === 'away', sim.kid('haruto').status);
  ok('離席の瞬間、全員の安心感が5下がった', Math.abs(sim.kid('yui').calm - 74) < 1.4, Math.round(sim.kid('yui').calm));
}
{
  const sim = fresh();
  sim.s.kids.forEach(k => { k.calm = 80; });
  sim.kid('yui').calm = 30.1;                          // hard:'withdraw'
  const keiBefore = sim.kid('kei').calm;
  mins(sim, 1);
  ok('ユイがふさぎ込んだ', sim.kid('yui').status === 'withdraw', sim.kid('yui').status);
  ok('本人の参加度が0になった', sim.kid('yui').engage === 0);
  ok('ほかの子は 時間ぶん以外 下がっていない', Math.abs((keiBefore - sim.kid('kei').calm) - CALM_DROP) < 0.4,
     (keiBefore - sim.kid('kei').calm).toFixed(2));
}
{
  const sim = fresh();
  sim.s.kids.forEach(k => { k.calm = 80; });
  sim.kid('sou').calm = 30.1;
  let g = 0; while (sim.s.phase === 'play' && g++ < 2000) sim.tick(DT);
  ok('離席は対応を求める（手が止まる）', sim.s.phase === 'event' && sim.s.ev.event.kind === 'away');
}
{
  const sim = fresh();
  sim.s.kids.forEach(k => { k.calm = 80; });
  sim.kid('mei').calm = 30.1;                          // withdraw 型
  let g = 0; while (sim.s.phase === 'play' && sim.s.clock < 6 && g++ < 9000) sim.tick(DT);
  ok('ふさぎ込みは 対応を求めない', sim.s.phase === 'play' && sim.kid('mei').status === 'withdraw');
}

console.log('③ 離席は連鎖する');
{
  const sim = fresh();
  sim.s.kids.forEach(k => { k.calm = 33; });           // 5下がれば巻きこまれる位置
  sim.kid('haruto').calm = 30.1;
  mins(sim, 0.6);
  const broke = sim.s.kids.filter(k => k.status).length;
  ok('1人の離席が ほかの子を巻きこんだ', broke >= 4,
     sim.s.kids.map(k => k.name + ':' + (k.status || '-')).join(' '));
}

console.log('④ 離席している子が10を切るとパニック');
{
  const sim = fresh();
  sim.s.kids.forEach(k => { k.calm = 80; });
  sim.kid('rin').calm = 29; mins(sim, 0.2); clearQueue(sim);
  ok('リンが離席している', sim.kid('rin').status === 'away');
  sim.s.kids.forEach(k => { if (k.id !== 'rin') k.calm = 80; });
  sim.kid('rin').calm = 9.5;
  sim.tick(DT);
  ok('パニックになった', sim.kid('rin').status === 'panic', sim.kid('rin').status);
  ok('本人の参加度が0', sim.kid('rin').engage === 0);
  ok('ほかの子の安心感が10下がった', Math.abs(sim.kid('kei').calm - 70) < 1.0, Math.round(sim.kid('kei').calm));
  const ev = sim.s.ev?.event;                 // tick が queue から取り出して出している
  ok('パニックの対応が割り込む', sim.s.phase === 'event' && ev?.kind === 'panic', sim.s.phase);
  ok('クールダウン未設置なら 手段は別室とまわりを動かす手',
     !!ev && ev.choices.length === 2 && !ev.choices.some(c => c.means === 'cooldown'),
     ev ? ev.choices.map(c => c.means).join(',') : '-');
}

console.log('⑤ 同じ手段は二度とれない／尽きたらゲームオーバー');
{
  const sim = fresh(['cooldown']);
  const panic = id => {
    clearQueue(sim);
    sim.s.kids.forEach(k => { if (!['out','parked','panic'].includes(k.status)) k.calm = 80; });
    const k = sim.kid(id); k.status = 'away'; k.calm = 9;
    sim.tick(DT);
  };
  panic('rin');
  let ev = sim.s.ev?.event;
  ok('手段は3つある', !!ev && ev.choices.length === 3, ev ? ev.choices.map(c=>c.means).join(',') : '-');
  sim.choose(ev.choices.findIndex(c => c.means === 't2')); sim.resume();
  ok('別室にすると 教室からいなくなる', sim.kid('rin').status === 'out', sim.kid('rin').status);
  ok('別室は もう使えない', sim.s.means.t2 === false);

  panic('sou');
  ev = sim.s.ev?.event;
  ok('2人目は 別室が消えている',
     !!ev && ev.choices.length === 2 && !ev.choices.some(c => c.means === 't2'),
     ev ? ev.choices.map(c=>c.means).join(',') : '-');
  sim.choose(ev.choices.findIndex(c => c.means === 'cooldown')); sim.resume();
  ok('クールダウンで 終わりまで過ごす', sim.kid('sou').status === 'parked', sim.kid('sou').status);
  ok('クールダウンも もう使えない', sim.s.means.cooldown === false);

  panic('mei');
  ev = sim.s.ev?.event;
  ok('3人目は まわりを動かす手だけ',
     !!ev && ev.choices.length === 1 && ev.choices[0].means === 'quiet',
     ev ? ev.choices.map(c=>c.means).join(',') : '-');
  sim.choose(0); sim.resume();
  ok('まわりを動かすと 教室に残れる', sim.kid('mei').status === '', sim.kid('mei').status);
  ok('その手も もう使えない', sim.s.means.quiet === false);

  panic('haruto');
  ok('4人目は 打つ手がなくゲームオーバー',
     sim.s.phase === 'result' && sim.result().over === 'ハルト', String(sim.result().over));
  ok('ゲームオーバーはクリアにならない', sim.result().cleared === false);
  ok('ゲームオーバーは D ランク', sim.result().grade === 'D' && sim.result().rank === 'ゲームオーバー', sim.result().grade);
}

console.log('⑤b ランク S〜D（安心感・参加度の両方が 70／60／50／40 以上）');
{
  const cases = [[72,71,'S'],[70,90,'S'],[69,90,'A'],[60,60,'A'],[59,80,'B'],[50,50,'B'],[49,99,'C'],[40,40,'C'],[39,90,'D'],[10,10,'D']];
  for (const [c, e, want] of cases) {
    const sim = fresh(D.REQUESTS.map(r => r.id)); sim.start();
    sim.s.kids.forEach(k => { k.calm = c; k.engage = e; });
    const r = sim.result();
    ok(`安心${c}・参加${e} → ${want}`, r.grade === want, r.grade);
  }
}

console.log('⑥ 同時に2人がパニックになっても 手段は増えない');
{
  const sim = fresh();              // クールダウンは置かない＝手段は別室とまわりを動かす手
  clearQueue(sim);
  // ハルトとソウを同時に離席・安心感9にして、1回の tick で2件のパニックを起こす
  sim.s.kids.forEach(k => { k.calm = 80; k.status = ''; });
  for (const id of ['haruto','sou']) { const k = sim.kid(id); k.status = 'away'; k.calm = 9; }
  sim.tick(DT);
  const first = sim.s.ev?.event;
  ok('1人目に 別室が出る', first?.kind === 'panic' && first.choices[0].means === 't2',
     first ? first.choices.map(c=>c.means).join(',') : '-');
  sim.choose(0); sim.resume();
  ok('別室を使い切った', sim.s.means.t2 === false);
  sim.tick(DT);
  // 2人目には「まわりを動かす手」が残っている。それも使い切ってから尽きる。
  const second = sim.s.ev?.event;
  ok('2人目は 別室が消えている', second?.kind === 'panic' && !second.choices.some(c => c.means === 't2'),
     second ? second.choices.map(c=>c.means).join(',') : '-');
  sim.choose(0); sim.resume();
  sim.s.means.quiet = false;        // 残り手段を尽きさせる
  clearQueue(sim);
  sim.s.kids.forEach(k => { if (!['out','parked','panic'].includes(k.status)) k.calm = 80; });
  { const k = sim.kid('rin'); k.status = 'away'; k.calm = 9; }
  sim.tick(DT);
  ok('手段が尽きるとゲームオーバー', sim.s.phase === 'result' && !!sim.result().over,
     String(sim.result().over));
}

console.log('⑦ クールダウンスペース');
{
  const sim = fresh(['cooldown']);
  sim.s.kids.forEach(k => { k.calm = 80; });
  ok(`席は ${COOL_SEATS} つ`, sim.coolFree() === COOL_SEATS, String(sim.coolFree()));
  // 自分で避難したばかり（＝しばらく自分では行かない）ことにして、離席させる
  const rin = sim.kid('rin'); rin.calm = 29.5; rin.coolAt = sim.s.clock;
  sim.tick(DT);
  const e = sim.s.ev?.event;
  const ci = e ? e.choices.findIndex(c => c.cool) : -1;
  ok('離席の対応に「クールダウンで休ませる」がある', ci >= 0);
  sim.choose(ci);
  ok('時間を決める段に進む', sim.s.ev.stage === 'mins', sim.s.ev.stage);
  ok('選べるのは 5／10／15分', COOL_MINS.join('/') === '5/10/15', COOL_MINS.join('/'));
  const e0 = rin.engage, c0 = rin.calm;
  sim.chooseMins(10); sim.resume();
  ok('クールダウンに入った', rin.status === 'cool', rin.status);
  ok('10分後に出ると決まった', Math.abs(rin.coolUntil - (sim.s.clock + 10)) < 0.2);
  mins(sim, 5);
  ok('中にいるあいだ 参加度が落ちる', rin.engage < e0 - 8, `${e0.toFixed(0)}→${rin.engage.toFixed(0)}`);
  ok('中にいるあいだ 安心感は上がる', rin.calm > c0 + 8, `${c0.toFixed(0)}→${rin.calm.toFixed(0)}`);
  ok('決めた時間までは出てこない', rin.status === 'cool', rin.status);
  mins(sim, 6);
  ok('決めた時間で自分から出てくる', rin.status === '', rin.status);
}

console.log('⑧ 定員3と、休んでいる子への声かけ');
{
  const sim = fresh(['cooldown']);
  sim.s.kids.forEach(k => { k.calm = 80; });
  for (const id of ['haruto','yui','kei']) { const k = sim.kid(id); k.status = 'cool'; k.coolUntil = sim.s.clock + 15; }
  ok('3人入ると 空きがない', sim.coolFree() === 0, String(sim.coolFree()));
  clearQueue(sim);
  const rin = sim.kid('rin'); rin.calm = 29.5; rin.brokeAt = -99; rin.coolAt = sim.s.clock;
  sim.tick(DT);
  const e = sim.s.ev?.event;
  ok('満杯のときは「休ませる」が押せない', !!e && e.choices.some(c => c.cool) && e.choices.filter(c => c.cool).every(c => !sim.canPick(c)),
     e ? e.choices.length + '択' : '-');
  clearQueue(sim);
  const h = sim.kid('haruto'); h.calledAt = -99;
  ok('休んでいる子にも声をかけられる', sim.callable('haruto') === true);
  sim.callOn('haruto');
  const ev = sim.s.ev.event;
  ok('クールダウン用の対応が出る', ev.title.includes('クールダウン'), ev.title);
  const bi = ev.choices.findIndex(c => c.back && c.kind !== 'bad');
  const before = h.calm;
  sim.choose(bi); sim.resume();
  ok('声をかけると 席に戻る', h.status === '', h.status);
  ok('切り上げたぶん 安心感は下がる', h.calm < before, `${before.toFixed(0)}→${h.calm.toFixed(0)}`);
  ok('1席 空いた', sim.coolFree() === 1, String(sim.coolFree()));
}

console.log('⑨ 自分で避難する（5分で戻る）');
{
  const sim = fresh(['cooldown']);
  sim.s.kids.forEach(k => { k.calm = 80; });
  const mei = sim.kid('mei'); mei.calm = 33;
  sim.tick(DT);
  ok('つらくなると 自分でクールダウンへ行く', mei.status === 'cool', mei.status);
  ok(`いるのは ${COOL_SELF}分`, Math.abs(mei.coolUntil - (sim.s.clock + COOL_SELF)) < 0.2);
  ok('空きは2つに減った', sim.coolFree() === 2, String(sim.coolFree()));
  mins(sim, COOL_SELF + 1);
  ok(`${COOL_SELF}分で席に戻る`, mei.status === '', mei.status);
}

console.log('⑩ 離席したまま戻れない子のところへ、もう一度行ける');
{
  const sim = fresh();
  sim.s.kids.forEach(k => { k.calm = 80; });
  const rin = sim.kid('rin'); rin.calm = 29;
  sim.tick(DT);
  ok('リンが離席して、できごとが出る', sim.s.phase === 'event' && sim.s.ev.event.kind === 'away');
  // わざと届かない対応をえらび、席に戻れないままにする
  sim.choose(sim.s.ev.event.choices.findIndex(c => c.kind === 'bad')); sim.resume();
  ok('まだ離席している', rin.status === 'away', rin.status);
  ok('答えた直後は、すぐには行けない', !sim.callable('rin'));
  mins(sim, AWAY_RECALL + 0.1);
  rin.calm = Math.max(rin.calm, 20);                 // パニックまで落ちないようにしておく
  ok(`${AWAY_RECALL}分たつと、ドアの前へ行ける`, sim.callable('rin'));
  sim.s.stamina = 1;
  ok('体力が尽きかけていても、離席の子のところへは行ける', sim.callable('rin'));
  ok('行くと「まだ席に戻れない」が出る', sim.callOn('rin') && sim.s.ev.event.title === 'まだ 席に戻れない',
     sim.s.ev?.event.title);
  ok('選択肢がある', sim.s.ev.event.choices.some(c => sim.canPick(c)), String(sim.s.ev.event.choices.length));
}

console.log('\n⑪ 置いていない支援の選択肢は、出るが押せない');
{
  const sim = fresh([]);                             // 何も置かない
  clearQueue(sim); sim.s.fired = [];                 // 台本のできごとを出す
  while (sim.s.phase !== 'event' && sim.s.clock < 85) sim.tick(DT);
  const cs = sim.s.ev.event.choices;
  const off = cs.findIndex(c => c.needs);
  ok('支援が要る選択肢も画面に出る', off >= 0, cs.map(c => c.needs ?? '-').join(','));
  ok('それは押せない', off >= 0 && !sim.canPick(cs[off]));
  const before = sim.s.log.length;
  sim.choose(off);
  ok('押しても何も起きない', sim.s.ev.stage === 'ask' && sim.s.log.length === before, sim.s.ev.stage);
  ok('ほかに押せる手が残っている', cs.some(c => sim.canPick(c)));
  sim.choose(cs.findIndex(c => sim.canPick(c)));
  ok('置いていなかった支援が数えられる', Object.values(sim.s.missed).reduce((a, n) => a + n, 0) >= 1,
     JSON.stringify(sim.s.missed));
}

console.log('\n⑫ 他の子に対応していた間に（早送りのあいだに時刻を過ぎたできごと）');
{
  // ソウ（E5・52分）とケイ（E6・70分）のできごとだけを残した1日
  const only = (...ids) => {
    const sim = createSim();
    sim.start();
    EVENTS.forEach(e => { if (!ids.includes(e.id)) sim.s.fired.push(e.id); });
    sim.s.kids.forEach(k => { k.calm = 80; });
    sim.s.clock = 50;
    return sim;
  };
  const untilEvent = sim => { let g = 0; while (sim.s.phase === 'play' && g++ < 20000) sim.tick(DT); return sim.s.ev?.event; };
  // 50分に（黄色の枠の）ケイのところへ行き、時間のかかる対応をえらぶ → 早送り。そのあいだに52分を過ぎる
  const lateSou = () => {
    const sim = only('E5', 'E6');
    sim.kid('kei').calm = YELLOW_BELOW - 5;
    sim.callOn('kei');
    sim.choose(sim.s.ev.event.choices.findIndex(c => c.min && sim.canPick(c)));
    sim.resume();
    ok('時間のかかる対応で 早送りになった', sim.skipping(), `skipTo ${sim.s.skipTo}`);
    return { sim, ev: untilEvent(sim) };
  };
  {
    const { sim, ev } = lateSou();
    ok('早送りのあいだに時刻を過ぎたできごとに 印が付く', ev?.who === 'sou' && ev.late === true,
       `${ev?.who} late=${ev?.late}`);
    ok('出るのは 早送りが終わってから', sim.s.clock >= sim.s.skipTo, sim.s.clock.toFixed(2));
    const bi = ev.choices.findIndex(c => c.kind === 'bad');
    const c = ev.choices[bi], before = sim.kid('sou').calm;
    const yuiBefore = sim.kid('yui').calm;
    sim.choose(bi);
    const r = sim.s.ev.choice;
    ok(`下がる安心感は ${LATE_MULT}倍`, Math.abs(r.dc - c.eff.calm * LATE_MULT) < 1e-9 &&
       Math.abs((before - sim.kid('sou').calm) - (-c.eff.calm * LATE_MULT)) < 1e-6,
       `${c.eff.calm} → ${r.dc.toFixed(1)}`);
    ok('参加度には掛けない', r.de === c.eff.engage, `${c.eff.engage} → ${r.de}`);
    ok('まわりの子への波及には掛けない', Math.abs((yuiBefore - sim.kid('yui').calm) - (-c.cls.calm * 0.6)) < 1e-6,
       (yuiBefore - sim.kid('yui').calm).toFixed(2));
    ok('結果の文に 遅れたぶんの一言が出る', r.res.includes('対応が遅れた'), r.res.split('\n').pop());
    sim.resume();
    sim.s.kids.forEach(k => { if (!k.status) k.calm = 80; });
    const next = untilEvent(sim);
    ok('早送りのあとに時刻が来たできごとには 印が付かない', next?.who === 'kei' && !next.late,
       `${next?.who} late=${next?.late}`);
  }
  {
    const { sim, ev } = lateSou();
    const gi = ev.choices.findIndex(c => c.eff.calm > 0 && sim.canPick(c));
    const c = ev.choices[gi];
    sim.choose(gi);
    if (sim.s.ev.stage === 'mins') sim.chooseMins(5);
    const r = sim.s.ev.choice;
    ok('上がるときは そのまま', Math.abs(r.dc - c.eff.calm) < 1e-9, `${c.eff.calm} → ${r.dc}`);
    ok('上がるときは 一言を出さない', !r.res.includes('対応が遅れた'));
  }
  {
    const sim = only('E5');                          // 早送りしない
    const ev = untilEvent(sim);
    ok('早送りしていなければ 印は付かない', ev?.who === 'sou' && !ev.late, `${ev?.who} late=${ev?.late}`);
    const bi = ev.choices.findIndex(c => c.kind === 'bad');
    sim.choose(bi);
    ok('印が無ければ 下がりはそのまま', sim.s.ev.choice.dc === ev.choices[bi].eff.calm,
       String(sim.s.ev.choice.dc));
  }
}

// 検査のためだけに、仮のできごとを EVENTS に足して1日を作る（終わったら外す）
function withEvents(extra, fn) {
  EVENTS.push(...extra);
  try { fn(); } finally { extra.forEach(e => EVENTS.splice(EVENTS.indexOf(e), 1)); }
}
const untilEv = sim => { let g = 0; while (sim.s.phase === 'play' && g++ < 40000) sim.tick(DT); return sim.s.ev?.event; };
const testDay = (placed, at) => {
  const sim = createSim();
  placed.forEach(id => sim.toggle(id));
  sim.start();
  EVENTS.forEach(e => { if (!e.id.startsWith('T')) sim.s.fired.push(e.id); });
  sim.s.kids.forEach(k => { k.calm = 80; });
  sim.s.clock = at - 1;
  return sim;
};
const plain = (who, title) => ({ who, title, text:'検査用', choices:[
  { needs:null, kind:'onsite', st:1, text:'そばで声をかける', eff:{calm:1,engage:0}, cls:{calm:0,engage:0}, res:'検査用' }] });

console.log('\n⑬ 同じ時刻のできごとが2件あっても、両方出る');
withEvents([{ id:'T1', at:100, ...plain('kei', '検査A') }, { id:'T2', at:100, ...plain('rin', '検査B') }], () => {
  const sim = testDay([], 100);
  const a = untilEv(sim);
  ok('1件目が出る', a?.title === '検査A', a?.title);
  sim.choose(0); sim.resume();
  sim.s.kids.forEach(k => { k.calm = 80; });
  const b = untilEv(sim);
  ok('2件目も出る', b?.title === '検査B', b?.title);
  ok('出したできごとは id で覚えている', sim.s.fired.includes('T1') && sim.s.fired.includes('T2'),
     sim.s.fired.filter(x => x.startsWith('T')).join(','));
});

console.log('\n⑭ 支援は置いてあるが使い方がよくない手（bad で needs 付き）');
withEvents([{ id:'T3', at:100, who:'mei', title:'検査C', text:'検査用', choices:[
  { needs:'blanket', kind:'prevent', st:3, text:'毛布を手の届くところに置く', eff:{calm:8,engage:2}, cls:{calm:0,engage:0}, res:'検査用' },
  { needs:'blanket', kind:'bad', st:3, text:'毛布をかけてあげる', eff:{calm:-8,engage:0}, cls:{calm:0,engage:0}, res:'検査用' },
  { needs:null, kind:'onsite', st:5, text:'そばで待つ', eff:{calm:4,engage:0}, cls:{calm:0,engage:0}, res:'検査用' }] }], () => {
  {
    const sim = testDay([], 100);
    const e = untilEv(sim);
    ok('置いていない回は 選択肢に出ない', !!e && !e.choices.some(c => c.kind === 'bad' && c.needs),
       e ? e.choices.map(c => c.text).join(' / ') : '-');
    ok('置いていない支援を使う よい手は 灰色で出る', !!e && e.choices.some(c => c.kind === 'prevent' && !sim.canPick(c)));
    sim.choose(e.choices.findIndex(c => c.needs === null));
    ok('選んだ手が そのとおり記録される（添字がずれていない）', sim.s.log.at(-1)?.text === 'そばで待つ', sim.s.log.at(-1)?.text);
    ok('「あれば選べた」は よい手のぶんだけ数える', sim.s.missed.blanket === 1, JSON.stringify(sim.s.missed));
  }
  {
    const sim = testDay(['blanket'], 100);
    const e = untilEv(sim);
    const bi = e ? e.choices.findIndex(c => c.kind === 'bad' && c.needs === 'blanket') : -1;
    ok('置いた回は ふつうの選択肢として出る', bi >= 0 && sim.canPick(e.choices[bi]));
    sim.choose(bi);
    ok('選べて、選んだ手が記録される', sim.s.log.at(-1)?.text === '毛布をかけてあげる', sim.s.log.at(-1)?.text);
    ok('「あれば選べた」に数えない', !sim.s.missed.blanket, JSON.stringify(sim.s.missed));
  }
});

console.log('\n⑮ 合わない支援（タイマーとメイ）');
{
  const drop = placed => {
    const sim = fresh(placed);
    sim.s.kids.forEach(k => { k.calm = 80; });
    mins(sim, 10);
    return 80 - sim.kid('mei').calm;
  };
  const d0 = drop([]), d1 = drop(['timer']);
  ok(`タイマーを置くと メイは 1分に ${+(HARM_PER_MIN * DRIFT_RATE).toFixed(3)} 多く下がる`, Math.abs((d1 - d0) - HARM_PER_MIN * DRIFT_RATE * 10) < 0.05,
     `${d0.toFixed(2)} → ${d1.toFixed(2)}`);
}

console.log('\n⑯ 名前の札の枠（黄色・ピンク）');
{
  const sim = fresh();
  const set = (id, calm) => { sim.kid(id).calm = calm; };
  set('haruto', YELLOW_BELOW - 5); set('yui', PINK_FROM + 5); set('kei', (YELLOW_BELOW + PINK_FROM) / 2);
  set('sou', 80); set('mei', 80); set('rin', 80);
  sim.tick(DT);
  ok(`安心感 ${YELLOW_BELOW} 未満は 黄色`, sim.kid('haruto').mark === 'yellow', sim.kid('haruto').mark);
  ok(`${PINK_FROM} 以上は ピンク`, sim.kid('yui').mark === 'pink', sim.kid('yui').mark);
  ok('そのあいだは 枠なし', sim.kid('kei').mark === '', JSON.stringify(sim.kid('kei').mark));
  const k = sim.kid('mei'); k.status = 'withdraw'; k.calm = 40; sim.tick(DT);
  ok('崩れた子は 枠より状態を出す', k.mark === 'down', k.mark);
}

console.log('\n⑰ 使える時間（where）：台本ではないできごとは、いま使えない支援の手を出さない');
{
  // ふさぎ込んでいる子へ声をかける（WITHDRAW_EVENT：個別課題ボックス＝study・クールダウン＝class の手がある）
  const withdrawAt = (at, placed) => {
    const sim = fresh(placed);
    sim.s.kids.forEach(k => { k.calm = 80; });
    sim.s.clock = at;
    const k = sim.kid('kei'); k.status = 'withdraw'; k.calm = 35; k.calledAt = -99;
    sim.callOn('kei');
    return sim;
  };
  {
    const sim = withdrawAt(240, ['taskbox', 'cooldown']);           // きゅうしょく
    const cs = sim.s.ev?.event.choices ?? [];
    ok('給食の時間：個別課題ボックス（study）の手は出ない', !cs.some(c => c.needs === 'taskbox'), cs.map(c => c.needs ?? '-').join(','));
    ok('給食の時間：クールダウン（class）の手は出る', cs.some(c => c.needs === 'cooldown'));
  }
  {
    const sim = withdrawAt(280, ['taskbox', 'cooldown']);           // 5 たいいく
    const cs = sim.s.ev?.event.choices ?? [];
    ok('体育の時間：クールダウン（class）の手は出ない', !cs.some(c => c.needs === 'cooldown'), cs.map(c => c.needs ?? '-').join(','));
    sim.choose(cs.findIndex(c => !c.needs));
    ok('置いていても出なかった支援は「あれば選べた」に数えない', !Object.keys(sim.s.missed).length, JSON.stringify(sim.s.missed));
  }
  {
    const sim = withdrawAt(240, []);                                // 何も置かずに給食
    const cs = sim.s.ev?.event.choices ?? [];
    sim.choose(cs.findIndex(c => !c.needs));
    ok('置いていない study の支援も、給食では数えない', !('taskbox' in sim.s.missed) && sim.s.missed.cooldown === 1,
       JSON.stringify(sim.s.missed));
  }
  {
    const sim = withdrawAt(70, ['taskbox']);                        // 1 こくご
    ok('学習の時間：個別課題ボックスの手は出る', sim.s.ev?.event.choices.some(c => c.needs === 'taskbox'));
  }
  // 子どもごとの話しかけ（C-*）。体育の時間は gym の版、無ければ ふつうの版
  const pt = { id:'C-test', who:'rin', title:'ようすを見に行く', text:'教室版', choices:[
    { needs:'timetimer', kind:'prevent', st:3, text:'タイムタイマー', eff:{calm:5,engage:0}, cls:{calm:0,engage:0}, res:'r' },
    { needs:null, kind:'onsite', st:3, text:'声をかける', eff:{calm:2,engage:0}, cls:{calm:0,engage:0}, res:'r' }],
    gym:{ text:'体育館版', choices:[
    { needs:'timetimer', kind:'prevent', st:3, text:'タイムタイマー', eff:{calm:5,engage:0}, cls:{calm:0,engage:0}, res:'r' },
    { needs:'schedule', kind:'prevent', st:3, text:'持ち歩きのスケジュール', eff:{calm:5,engage:0}, cls:{calm:0,engage:0}, res:'r' },
    { needs:null, kind:'onsite', st:3, text:'声をかける', eff:{calm:2,engage:0}, cls:{calm:0,engage:0}, res:'r' }] } };
  PRETALK_EVENTS.unshift(pt);                // 仮置きの C-rin より先に見つかるように
  try {
    const callAt = (at, p = pt) => {
      const sim = fresh(['timetimer', 'schedule']);
      sim.s.kids.forEach(k => { k.calm = 80; });
      sim.kid('rin').calm = YELLOW_BELOW - 5;   // 話しかけられるのは黄色の枠の子だけ
      sim.s.clock = at; sim.callOn('rin');
      return sim.s.ev?.event;
    };
    const g = callAt(280);
    ok('体育の時間の話しかけは gym の版', g?.text === '体育館版', g?.text);
    ok('gym の版でも class の支援の手は出ない', !!g && !g.choices.some(c => c.needs === 'timetimer') && g.choices.some(c => c.needs === 'schedule'),
       g ? g.choices.map(c => c.needs ?? '-').join(',') : '-');
    ok('ほかの時間は ふつうの版', callAt(240)?.text === '教室版');
    delete pt.gym;
    ok('gym が無い子は、体育でも ふつうの版', callAt(280)?.text === '教室版');
  } finally { PRETALK_EVENTS.splice(PRETALK_EVENTS.indexOf(pt), 1); }
}

console.log('\n⑱ requires：前提の支援を置いていない回は、できごとを出さない');
withEvents([{ id:'T4', at:100, requires:'bigbook', ...plain('kei', '検査D') }], () => {
  {
    const sim = testDay([], 100);
    sim.s.kids.forEach(k => { k.calm = 80; });
    let g = 0; while (sim.s.phase === 'play' && sim.s.clock < 102 && g++ < 20000) sim.tick(DT);
    ok('置いていない回は出ない', sim.s.phase === 'play', sim.s.ev?.event.title);
    ok('出したことになっている', sim.s.fired.includes('T4'));
  }
  {
    const sim = testDay(['bigbook'], 100);
    const e = untilEv(sim);
    ok('置いた回は出る', e?.title === '検査D', e?.title);
  }
});

console.log('\n⑲ 交流学級（ハルト 95〜125 分／ユイは N16 を閉じてから 350 分まで）');
withEvents([{ id:'T5', at:100, ...plain('haruto', '検査E') }], () => {
  const sim = testDay([], 92);
  let g = 0; while (sim.s.phase === 'play' && sim.s.clock < 100.2 && g++ < 40000) { sim.tick(DT); sim.s.kids.forEach(k => { if (!k.kouryu) k.calm = 80; }); }
  const h = sim.kid('haruto');
  ok('100分のハルトは 交流学級にいる', h.kouryu === true, String(h.kouryu));
  ok('ハルトのできごとは出ず、出したことになる', sim.s.phase === 'play' && sim.s.fired.includes('T5'), sim.s.ev?.event.title);
  ok('ハルトには 話しかけ（C-*）に行けない', !sim.callable('haruto') && sim.callOn('haruto') === false);
  const c0 = h.calm; mins(sim, 5);
  ok('いないあいだ 安心感は止まる', h.calm === c0, `${c0.toFixed(1)}→${h.calm.toFixed(1)}`);
  sim.s.kids.forEach(k => { if (!k.kouryu) k.calm = 80; });
  mins(sim, 21);
  ok('125分で戻る', h.kouryu === false && sim.s.clock >= 125, `${sim.s.clock.toFixed(1)} ${h.kouryu}`);
});
{                                                         // 台本の N16（絵カードの手に leave:5）
  const sim = testDay(['piccard'], 313);
  sim.s.fired = sim.s.fired.filter(id => id !== 'N16');      // testDay は T で始まらない id を出したことにするので戻す
  const e = untilEv(sim);
  ok('N16 が出る', e?.id === 'N16', e?.id);
  sim.choose(e.choices.findIndex(c => c.leave === 5)); sim.resume();
  const y = sim.kid('yui'), at = sim.s.clock;
  mins(sim, 4); sim.s.kids.forEach(k => { if (!k.kouryu) k.calm = 80; });
  ok('leave:5 なら 5分たつまでは教室にいる', y.kouryu === false, `${(sim.s.clock - at).toFixed(1)}分 ${y.kouryu}`);
  mins(sim, 1.5);
  ok('5分たつと 交流学級へ', y.kouryu === true);
}
{
  const sim = fresh();                                   // N16 が無い回
  sim.s.kids.forEach(k => { k.calm = 80; });
  sim.s.clock = 314; mins(sim, 2);
  ok('N16 が出なかった回は 315分から 交流学級', sim.kid('yui').kouryu === true);
  sim.s.kids.forEach(k => { if (!k.kouryu) k.calm = 80; });
  mins(sim, 35);
  ok('350分で戻る', sim.kid('yui').kouryu === false, sim.s.clock.toFixed(1));
}

console.log('\n⑳ 交流学級の窓は、できごとの予定の時刻で決める');
withEvents([{ id:'T6', at:120, ...plain('haruto', '検査F') }], () => {
  {
    // 120分のできごとが、早送りなどで遅れて 125分（ハルトが戻ったあと）に回ってきた
    const sim = testDay([], 126);
    sim.s.fired = sim.s.fired.filter(id => id !== 'T6');
    sim.s.late.push('T6');
    sim.tick(DT);
    ok('戻ったあとでも、窓の中の時刻のできごとは出ない', sim.s.phase === 'play' && sim.s.fired.includes('T6'),
       sim.s.ev?.event.title);
  }
  {
    // クールダウン中で出ていくのが遅れた（まだ教室にいる）ときも、窓の中のできごとは出ない
    const sim = testDay([], 119);
    const h = sim.kid('haruto'); h.status = 'cool'; h.coolUntil = 130; h.coolAt = 90;
    let g = 0; while (sim.s.phase === 'play' && sim.s.clock < 121 && g++ < 20000) { sim.tick(DT); sim.s.kids.forEach(k => { if (k.calm < 80) k.calm = 80; }); }
    ok('ハルトはまだ出ていない', !h.kouryu, h.status);
    ok('それでも 120分のハルトのできごとは出ない', sim.s.phase === 'play' && sim.s.fired.includes('T6'), sim.s.ev?.event.title);
  }
});
{
  // 落ち着くのを待っていて、窓の残りが KOURYU_MIN_LEFT 分より短くなったら、もう出ていかない
  const sim = fresh();
  sim.s.kids.forEach(k => { k.calm = 80; });
  const h = sim.kid('haruto'); h.status = 'cool'; h.coolUntil = 123; h.coolAt = 90;
  sim.s.clock = 118;
  let seen = false;
  for (let g = 0; g < 40000 && sim.s.clock < 126; g++) { sim.tick(DT); if (sim.s.phase !== 'play') clearQueue(sim); seen ||= h.kouryu; }
  ok('残りが短ければ 交流学級へは出ていかない', !seen && h.status === '', `${h.status} ${seen}`);
}

console.log('\n㉑ 支援は置いた場所でしか効かない（体育館）');
{
  const drop = (at, placed) => {
    const sim = fresh(placed);
    sim.s.kids.forEach(k => { k.calm = 80; });
    sim.s.clock = at; mins(sim, 10);
    return 80 - sim.kid('mei').calm;
  };
  ok('体育の時間は 毛布（class）の heal が効かない', Math.abs(drop(280, ['blanket']) - drop(280, [])) < 1e-6);
  ok('ほかの時間は 効く', drop(240, ['blanket']) < drop(240, []) - 0.5 * DRIFT_RATE);
  {
    const sim = fresh(['cooldown']);
    sim.s.kids.forEach(k => { k.calm = 80; });
    sim.s.clock = 280;
    const mei = sim.kid('mei'); mei.calm = 33;
    sim.tick(DT);
    ok('体育の時間は 自分でクールダウンへ行かない', mei.status !== 'cool', mei.status);
  }
}

console.log('\n㉒ 話しかけられるのは黄色の枠の子だけ／支援が無いと時間がかかる');
{
  const at = (placed, calm) => {
    const sim = fresh(placed);
    sim.s.kids.forEach(k => { k.calm = 80; });
    sim.s.clock = 60; sim.kid('kei').calm = calm;
    return sim;
  };
  {
    const sim = at([], 80);
    ok('落ち着いている子は 押しても話しかけられない', !sim.callable('kei') && !sim.callOn('kei') && sim.s.phase === 'play', sim.s.phase);
    sim.kid('kei').status = 'cool'; sim.kid('kei').coolUntil = 99;
    ok('休んでいる子には これまでどおり声をかけられる', sim.callable('kei'));
  }
  {
    const sim = at([], YELLOW_BELOW - 5);
    ok('黄色の枠の子には話しかけられる', sim.callOn('kei') && sim.s.phase === 'event');
    const e = sim.s.ev.event;
    ok('その子の C-* が出る', e.id === 'C-kei' && !e.text.includes('{name}'), `${e.id} ${e.text}`);
    const can = e.choices.filter(c => c.kind !== 'bad' && sim.canPick(c));
    ok('支援が無いと、選べる手は時間がかかるものだけ', can.length > 0 && can.every(c => c.min > 0), can.map(c => c.min).join(','));
    const t0 = sim.s.clock;
    sim.choose(e.choices.indexOf(can[0])); sim.resume();
    ok('…選ぶと時計が進む（早送り）', sim.skipping() && sim.s.skipTo >= t0 + can[0].min - 1e-9, `skipTo ${sim.s.skipTo}`);
  }
  {
    const sim = at(['taskbox'], YELLOW_BELOW - 5);
    sim.callOn('kei');
    const e = sim.s.ev.event;
    const pv = e.choices.find(c => c.needs === 'taskbox');
    const site = e.choices.find(c => c.kind === 'onsite');
    ok('支援を置いていれば、短い時間で大きく戻る手がある', !!pv && sim.canPick(pv) && !pv.min
       && pv.eff.calm + pv.eff.engage > site.eff.calm + site.eff.engage);
    sim.choose(e.choices.indexOf(pv)); sim.resume();
    ok('…選んでも早送りにならない', !sim.skipping() && sim.s.phase === 'play');
  }
  {
    const sim = at([], YELLOW_BELOW - 5);
    sim.callOn('kei'); const ch = sim.s.ev.event.choices; sim.choose(ch.findIndex(c => c.kind === 'bad')); sim.resume();
    sim.kid('kei').calm = YELLOW_BELOW - 5;
    ok('同じ子へは CALL_COOL のあいだ続けて行けない', !sim.callable('kei'));
  }
}

console.log('\n㉓ 2人のできごと（両方そろったときだけ出す／そろわないまま時間が終われば あきらめる）');
{
  const two = { id:'T9', at:60, who:['kei','rin'], title:'{name1}と{name2}', text:'{name1}さんと{name2}さん', choices:[
    { needs:null, kind:'onsite', st:1, text:'2人に声をかける', eff:{calm:10,engage:0}, cls:{calm:0,engage:0}, res:'{name1}・{name2}' },
    { needs:null, kind:'onsite', st:1, text:'{name1}さんにだけ', eff:{kei:{calm:10,engage:4}}, cls:{calm:-5,engage:0}, res:'r' }] };
  const run = (sim, until) => { let g = 0; while (sim.s.phase === 'play' && sim.s.clock < until && g++ < 200000) sim.tick(DT); };
  withEvents([two], () => {
    {
      const sim = testDay([], 60);
      const e = untilEv(sim);
      ok('2人ともいれば出る', e?.id === 'T9' && e.who === 'kei' && e.whos.join() === 'kei,rin', e?.id);
      ok('{name1}・{name2} が名前になる', e?.title === 'ケイとリン' && e.choices[1].text === 'ケイさんにだけ', e?.title);
      const k0 = sim.kid('kei').calm, r0 = sim.kid('rin').calm;
      sim.choose(0);
      ok('子ごとでない eff は、2人とも同じだけ動く', sim.kid('kei').calm - k0 > 5 && Math.abs((sim.kid('kei').calm - k0) - (sim.kid('rin').calm - r0)) < 1e-9
         && sim.s.ev.choice.deltas.length === 2, `${sim.kid('kei').calm - k0} ${sim.kid('rin').calm - r0}`);
    }
    {
      const sim = testDay([], 60);
      untilEv(sim);
      const k0 = sim.kid('kei').calm, r0 = sim.kid('rin').calm;
      sim.choose(1);
      ok('子ごとの eff は、その子だけ動く（もう1人は まわりの子と同じ波及）',
         sim.kid('kei').calm > k0 + 5 && Math.abs(sim.kid('rin').calm - (r0 - 3)) < 1e-9 && sim.s.ev.choice.deltas.length === 1,
         `${sim.kid('kei').calm - k0} ${sim.kid('rin').calm - r0}`);
    }
    {
      const sim = testDay([], 60);
      const rin = sim.kid('rin'); rin.status = 'away'; rin.calm = 40; rin.calledAt = 1e9;
      run(sim, 62);
      ok('1人が離席していれば出ない', sim.s.phase === 'play' && !sim.s.fired.includes('T9'), sim.s.ev?.event.id);
      rin.status = ''; rin.calm = 80;
      const e = untilEv(sim);
      ok('…戻ってきたら出る', e?.id === 'T9', e?.id);
    }
    {
      const sim = testDay([], 60);
      sim.kid('rin').status = 'parked';
      run(sim, 86);
      ok('そろわないまま その時間（1 こくご）が終わったら、出したことにして あきらめる',
         sim.s.fired.includes('T9') && !sim.s.log.some(l => l.title.includes('ケイ')), sim.s.clock.toFixed(1));
    }
  });
}

console.log('\n㉓b 2人のできごと（3回目のレビュー）');
{
  const two = { id:'T9', at:60, who:['kei','rin'], title:'{name1}と{name2}', text:'検査用', choices:[
    { needs:null, kind:'onsite', st:1, text:'2人に声をかける', eff:{calm:2,engage:0}, cls:{calm:0,engage:0}, res:'r' },
    { needs:null, kind:'onsite', st:1, text:'2人とも席に戻す', back:true, eff:{calm:2,engage:0}, cls:{calm:0,engage:0}, res:'r' }] };
  const run = (sim, until) => { let g = 0; while (sim.s.phase === 'play' && sim.s.clock < until && g++ < 200000) sim.tick(DT); };
  withEvents([two], () => {
    {
      const sim = testDay([], 60);
      const rin = sim.kid('rin'); rin.status = 'cool'; rin.coolUntil = 63; rin.calm = 80;
      run(sim, 62);
      ok('1人がクールダウンにいれば出ない', sim.s.phase === 'play' && !sim.s.fired.includes('T9'), sim.s.ev?.event.id);
      const e = untilEv(sim);
      ok('…休みが終わって席に戻ったら出る', e?.id === 'T9' && sim.s.clock >= 63, `${e?.id} ${sim.s.clock.toFixed(1)}`);
    }
    {
      const sim = testDay([], 60);
      sim.kid('rin').status = 'withdraw'; sim.kid('rin').calm = 35;
      const e = untilEv(sim);
      ok('ふさぎ込んでいる子は席にいるので出る', e?.id === 'T9', e?.id);
      sim.kid('kei').status = 'withdraw'; sim.kid('kei').calm = 35;
      sim.choose(1);
      ok('back は、戻る必要のある2人ともに効く', !sim.kid('kei').status && !sim.kid('rin').status,
         `${sim.kid('kei').status} ${sim.kid('rin').status}`);
      const l = sim.s.log.at(-1);
      ok('記録に子ごとの動きが残る', l.deltas?.length === 2 && l.deltas.map(d => d.id).join() === 'kei,rin', JSON.stringify(l.deltas));
    }
    {
      const sim = testDay([], 60);
      const rin = sim.kid('rin'); rin.status = 'away'; rin.calm = 40; rin.calledAt = 1e9;
      run(sim, 62);
      rin.status = ''; rin.calm = 80;
      const kei = sim.kid('kei'); kei.calm = YELLOW_BELOW - 5;
      sim.callOn('kei');
      sim.choose(sim.s.ev.event.choices.findIndex(c => c.min && sim.canPick(c))); sim.resume();
      const e = untilEv(sim);
      ok('そろうのを待っていたできごとには、あとの早送りで「遅れた」印が付かない', e?.id === 'T9' && !e.late, `${e?.id} late=${e?.late}`);
    }
    {
      const sim = testDay([], 60);
      sim.s.clock = 85.5;
      sim.tick(DT);
      ok('その時間が終わっていれば、2人そろっていても出さずにあきらめる', sim.s.phase === 'play' && sim.s.fired.includes('T9'), sim.s.ev?.event.id);
    }
  });
  withEvents([{ id:'T10', at:100, who:['haruto','kei'], title:'検査', text:'検査用', choices:[
    { needs:null, kind:'onsite', st:1, text:'声をかける', eff:{calm:2,engage:0}, cls:{calm:0,engage:0}, res:'r' }] }], () => {
    const sim = testDay([], 100);
    let g = 0; while (sim.s.phase === 'play' && sim.s.clock < 101 && g++ < 40000) { sim.tick(DT); sim.s.kids.forEach(k => { if (!k.kouryu) k.calm = 80; }); }
    ok('1人が交流学級の時間なら、待たずに出さない（I-03 が先）', sim.s.phase === 'play' && sim.s.fired.includes('T10'), sim.s.ev?.event.id);
  });
  ok('台本の2人のできごとに、クールダウンへ送る手は無い',
     !EVENTS.some(e => Array.isArray(e.who) && e.choices.some(c => c.cool)),
     EVENTS.filter(e => Array.isArray(e.who) && e.choices.some(c => c.cool)).map(e => e.id).join(','));
}

console.log('\n㉔ 給食の時間は、席にいる子が少しずつ戻る');
{
  const d = (at, status) => {
    const sim = fresh();
    sim.s.kids.forEach(k => { k.calm = 60; k.engage = 50; });
    const k = sim.kid('kei'); if (status) { k.status = status; k.calm = 36; }
    sim.s.clock = at; const c0 = k.calm, e0 = k.engage; mins(sim, 5);
    return [k.calm - c0, k.engage - e0];
  };
  const [lc, le] = d(225), [cc, ce] = d(200);
  ok('給食（225分）は ずこう（200分）より、安心感も参加度も LUNCH_HEAL ぶん戻る',
     Math.abs((lc - cc) - LUNCH_HEAL * DRIFT_RATE * 5) < 1e-6 && Math.abs((le - ce) - LUNCH_HEAL * DRIFT_RATE * 5) < 1e-6, `${(lc - cc).toFixed(2)} ${(le - ce).toFixed(2)}`);
  const [wl] = d(225, 'withdraw'), [wc] = d(200, 'withdraw');
  ok('崩れている子（ふさぎ込み）には効かない', Math.abs(wl - wc) < 1e-6, `${wl.toFixed(2)} ${wc.toFixed(2)}`);
}

console.log('\n㉕-0 1日に出すできごと（28件から えらんだ14件）');
{
  const id = Object.keys(TODAY), slot = e => TIMETABLE.findIndex(x => e.at >= x.from && e.at < x.to);
  ok('台本28件のうち、出すのは半分の14件', ALL_EVENTS.length === 28 && EVENTS.length === 14 && id.length === 14 && id.every(x => ALL_EVENTS.some(e => e.id === x)));
  ok('早い順にならんでいる', EVENTS.every((e, i) => !i || e.at > EVENTS[i - 1].at));
  ok('時刻を動かしても、元の台本と同じ時間のなか', EVENTS.every(e => slot(e) === slot(ALL_EVENTS.find(x => x.id === e.id))));
  ok('どの時間にも1件以上', TIMETABLE.every((_, i) => EVENTS.some(e => slot(e) === i)));
  const per = KIDS.map(k => EVENTS.filter(e => [].concat(e.who).includes(k.id)).length);
  ok('6人とも2〜3件', per.every(n => n >= 2 && n <= 3), per.join(' '));
  const lone = SUPPORTS.filter(x => !EVENTS.some(e => e.choices.some(c => c.needs === x.id && c.kind !== 'bad'))).map(x => x.id);
  ok('支援12種のどれにも出番がある', !lone.length, lone.join(' '));
  const gaps = EVENTS.map((e, i) => e.at - (i ? EVENTS[i - 1].at : 0));
  ok('できごとの間は、ふつうの速さで25秒まで', Math.max(...gaps) / CLOCK_RATE.normal <= 25, gaps.join(' '));
}

console.log('\n㉕ 台本のデータ（28件ぜんぶと C-*）');
{
  const EVENTS = ALL_EVENTS;                       // 出していない台本も、いつでも戻せるように同じ検査を通す
  const sup = new Set(SUPPORTS.map(x => x.id)), kids = new Set(KIDS.map(k => k.id));
  const ids = EVENTS.map(e => e.id);
  ok('できごとの id は重ならない', new Set(ids).size === ids.length, ids.filter((x, i) => ids.indexOf(x) !== i).join(','));
  ok('at は1日の中', EVENTS.every(e => Number.isInteger(e.at) && e.at >= 0 && e.at < DAY_MINUTES),
     EVENTS.filter(e => !(e.at >= 0 && e.at < DAY_MINUTES)).map(e => e.id).join(','));
  ok('who は実在の子（2人のできごとも）', EVENTS.every(e => [].concat(e.who).every(id => kids.has(id)))
     && PRETALK_EVENTS.every(p => kids.has(p.who)));
  const allChoices = [...EVENTS.flatMap(e => e.choices.map(c => [e.id, c])),
                      ...PRETALK_EVENTS.flatMap(p => [...p.choices, ...(p.gym?.choices ?? [])].map(c => [p.id, c]))];
  const badNeeds = allChoices.filter(([, c]) => c.needs && !sup.has(c.needs)).map(([id, c]) => `${id}:${c.needs}`);
  ok('needs はどれも実在の支援', !badNeeds.length, badNeeds.join(','));
  ok('requires はどれも実在の支援', EVENTS.every(e => !e.requires || sup.has(e.requires)));
  ok('N17 は拡大教科書を置いた回だけ（requires）', EVENTS.find(e => e.id === 'N17')?.requires === 'bigbook');
  ok('N16 に leave:5 の手がある', EVENTS.find(e => e.id === 'N16')?.choices.some(c => c.leave === 5));
  ok('どのできごとにも、何も置いていなくても押せる手がある（fire が捨てない）',
     EVENTS.every(e => e.choices.some(c => !c.needs && !c.cool)), EVENTS.filter(e => !e.choices.some(c => !c.needs && !c.cool)).map(e => e.id).join(','));
  // 台本のできごとは where で手を落とさないので、書いた時刻に使える支援だけを使っていること
  const seg = t => TIMETABLE.find(x => t >= x.from && t < x.to) ?? TIMETABLE.at(-1);
  const usable = (id, kind) => { const w = SUPPORTS.find(x => x.id === id).where;
    return w === 'any' || (w === 'class' ? kind !== 'pe' : kind === 'study' || kind === 'craft'); };
  const off = EVENTS.flatMap(e => e.choices.filter(c => c.needs && !usable(c.needs, seg(e.at).kind)).map(c => `${e.id}:${c.needs}`));
  ok('台本のできごとの needs は、その時刻に使える支援だけ（where）', !off.length, off.join(','));
  const gymOff = PRETALK_EVENTS.flatMap(p => (p.gym?.choices ?? []).filter(c => c.needs && !usable(c.needs, 'pe')).map(c => `${p.id}:${c.needs}`));
  ok('C-* の体育館版は、体育館で使える支援だけ', !gymOff.length, gymOff.join(','));
  ok('C-* は6人ぶん、ぜんぶ体育館版つき', PRETALK_EVENTS.length === 6 && PRETALK_EVENTS.every(p => p.gym?.choices?.length)
     && new Set(PRETALK_EVENTS.map(p => p.who)).size === 6);
  // I2-02：何も置いていない回に、押せる手が2つ以上（うち1つは bad）。where で隠れる手を引いたあとで数える
  const short = [];
  for (const p of PRETALK_EVENTS)
    for (const at of [10, 60, 150, 240, 280, 330, 360]) {          // とうこう・学習・ずこう・給食・体育・6こくご・帰りの会
      const sim = fresh();
      sim.s.kids.forEach(k => { k.calm = 80; });
      sim.s.clock = at; sim.kid(p.who).calm = YELLOW_BELOW - 5;
      if (!sim.callOn(p.who)) { short.push(`${p.who}@${at}:出ない`); continue; }
      const can = sim.s.ev.event.choices.filter(c => sim.canPick(c));
      if (can.length < 2 || !can.some(c => c.kind === 'bad')) short.push(`${p.who}@${at}:${can.length}`);
    }
  ok('C-* は何も置いていない回でも、押せる手が2つ以上（うち1つは bad）（I2-02）', !short.length, short.join(' '));
  {                                                       // N8：タイマーを鳴らすと、当事者でないメイにだけ別に効く
    const sim = testDay(['timer'], 205);
    sim.s.fired = sim.s.fired.filter(id => id !== 'N8');
    const e = untilEv(sim);
    const m0 = sim.kid('mei').calm, k0 = sim.kid('kei').calm;
    sim.choose(e.choices.findIndex(c => c.needs === 'timer' && c.kind === 'prevent'));
    ok('N8 のタイマーの手：メイだけ安心感が下がる（まわりの波及とは別）', e?.id === 'N8' && sim.kid('mei').calm < m0 - 5
       && sim.kid('kei').calm === k0 && sim.s.ev.choice.deltas.map(d => d.id).join() === 'rin,mei',
       `${(sim.kid('mei').calm - m0).toFixed(1)} ${(sim.kid('kei').calm - k0).toFixed(1)}`);
  }
}

// ---- 保護者から申請のあった合理的配慮（用意しないと、おわりに減点）----
{
  const { REQUESTS, REQUEST_LOSS, GRADES } = D;
  const sup = id => D.SUPPORTS.find(s => s.id === id), pt = REQUESTS.reduce((a, r) => a + sup(r.id).cost, 0);
  ok('申請は3つ。支援カードと子どもが実在し、別々の子から', REQUESTS.length === 3 && REQUESTS.every(r => sup(r.id) && D.KIDS.some(k => k.id === r.who) && r.text)
     && new Set(REQUESTS.map(r => r.who)).size === 3);
  ok('申請の支援は、その子の苦手に合い、つらくさせない', REQUESTS.every(r => sup(r.id).tags.some(t => D.KIDS.find(k => k.id === r.who).traits.includes(t)) && !sup(r.id).harm?.includes(r.who)));
  ok('3つとも置いても、ほかの支援を選ぶポイントが残る', D.PREP_POINTS - pt >= 3, `申請${pt}pt／残り${D.PREP_POINTS - pt}pt`);
  ok('申請の支援は、きょうのできごとで使う場面がある', REQUESTS.every(r => D.EVENTS.some(e => e.choices.some(c => c.needs === r.id && c.kind === 'prevent'))));
  const end = (ids, v) => {
    const sim = createSim(D); ids.forEach(id => sim.toggle(id)); sim.start();
    sim.s.kids.forEach(k => { k.calm = k.engage = v; }); sim.finish(); return sim.result();
  };
  const all = REQUESTS.map(r => r.id);
  const a = end(all, 72), b = end(all.slice(1), 72), c = end([], 72);
  ok('3つとも用意すれば減点なし', a.loss === 0 && a.grade === 'S' && a.asked.every(r => r.ok));
  ok('1つ抜けるごとに減点され、ランクに効く', b.loss === REQUEST_LOSS && b.grade === 'A' && c.loss === 3 * REQUEST_LOSS && c.grade === 'C', `${a.grade}→${b.grade}→${c.grade}`);
  ok('教室の安心感・参加度の数はそのまま（減点前のランクも残る）', c.calm === 72 && c.engage === 72 && c.room === 'S');
  ok('減点の理由が、ふりかえりのいちばん上に出る', c.hints[0].includes('申請') && REQUESTS.every(r => c.hints[0].includes(sup(r.id).name)) && !a.hints.some(h => h.includes('申請')));
  ok('合うかどうかに関係なく、ほかの支援を置いても減点は減らない', end(D.SUPPORTS.filter(s => !all.includes(s.id)).map(s => s.id), 72).loss === 3 * REQUEST_LOSS);
  ok('クリアの線も、減点したあとで見る', end([], 62).cleared === false && end(all, 62).cleared === true && GRADES.length === 4);
}

console.log(ng ? `\n${ng}件 NG` : '\nぜんぶ OK');
process.exit(ng ? 1 : 0);
