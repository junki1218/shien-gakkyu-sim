import { createSim } from '../game/src/sim.js';
import { EVENTS } from '../game/src/data.js';
const DT = 0.05 / 0.7;
let ng = 0;
const ok = (n,c,x='') => { console.log((c?'  OK  ':'  NG  ')+n+(x?'   '+x:'')); if(!c) ng++; };

// 台本のイベントを止めた、検査用の1日
function fresh(placed = []) {
  const sim = createSim();
  placed.forEach(id => sim.toggle(id));
  sim.start();
  EVENTS.forEach(e => sim.s.fired.push(e.at));   // 台本のできごとは出さない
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

console.log('① 安心度は全員 1分に1 下がる');
{
  const sim = fresh();
  const b = sim.s.kids.map(k => k.calm);
  mins(sim, 10);
  const d = sim.s.kids.map((k,i) => +(b[i] - k.calm).toFixed(2));
  ok(`10分たった（実測 ${sim.s.clock.toFixed(1)}分）`, Math.abs(sim.s.clock - 10) < 0.1);
  ok('全員 10以上 下がった（その時間ならではの負担がのる子は少し多い）',
     d.every(x => x >= 9.9 && x <= 12.5), d.join(' '));
}

console.log('② 30を切ると、その子のやり方で崩れる');
{
  const sim = fresh();
  sim.s.kids.forEach(k => { k.calm = 80; });
  sim.kid('haruto').calm = 30.4;                       // hard:'away'
  mins(sim, 1);
  ok('ハルトが離席した', sim.kid('haruto').status === 'away', sim.kid('haruto').status);
  ok('離席の瞬間、全員の安心度が5下がった', Math.abs(sim.kid('yui').calm - 74) < 1.4, Math.round(sim.kid('yui').calm));
}
{
  const sim = fresh();
  sim.s.kids.forEach(k => { k.calm = 80; });
  sim.kid('yui').calm = 30.4;                          // hard:'withdraw'
  const keiBefore = sim.kid('kei').calm;
  mins(sim, 1);
  ok('ユイがふさぎ込んだ', sim.kid('yui').status === 'withdraw', sim.kid('yui').status);
  ok('本人の参加度が0になった', sim.kid('yui').engage === 0);
  ok('ほかの子は 時間ぶん以外 下がっていない', Math.abs((keiBefore - sim.kid('kei').calm) - 1) < 0.4,
     (keiBefore - sim.kid('kei').calm).toFixed(2));
}
{
  const sim = fresh();
  sim.s.kids.forEach(k => { k.calm = 80; });
  sim.kid('sou').calm = 30.4;
  let g = 0; while (sim.s.phase === 'play' && g++ < 2000) sim.tick(DT);
  ok('離席は対応を求める（手が止まる）', sim.s.phase === 'event' && sim.s.ev.event.kind === 'away');
}
{
  const sim = fresh();
  sim.s.kids.forEach(k => { k.calm = 80; });
  sim.kid('mei').calm = 30.4;                          // withdraw 型
  let g = 0; while (sim.s.phase === 'play' && sim.s.clock < 6 && g++ < 9000) sim.tick(DT);
  ok('ふさぎ込みは 対応を求めない', sim.s.phase === 'play' && sim.kid('mei').status === 'withdraw');
}

console.log('③ 離席は連鎖する');
{
  const sim = fresh();
  sim.s.kids.forEach(k => { k.calm = 33; });           // 5下がれば巻きこまれる位置
  sim.kid('haruto').calm = 30.3;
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
  ok('ほかの子の安心度が10下がった', Math.abs(sim.kid('kei').calm - 70) < 1.0, Math.round(sim.kid('kei').calm));
  const ev = sim.s.ev?.event;                 // tick が queue から取り出して出している
  ok('パニックの対応が割り込む', sim.s.phase === 'event' && ev?.kind === 'panic', sim.s.phase);
  ok('クールダウン未設置なら 手段は別室だけ',
     !!ev && ev.choices.length === 1 && ev.choices[0].means === 't2',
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
  ok('手段は2つある', !!ev && ev.choices.length === 2, ev ? ev.choices.map(c=>c.means).join(',') : '-');
  sim.choose(ev.choices.findIndex(c => c.means === 't2')); sim.resume();
  ok('別室にすると 教室からいなくなる', sim.kid('rin').status === 'out', sim.kid('rin').status);
  ok('別室は もう使えない', sim.s.means.t2 === false);

  panic('sou');
  ev = sim.s.ev?.event;
  ok('2人目は クールダウンしか選べない',
     !!ev && ev.choices.length === 1 && ev.choices[0].means === 'cooldown',
     ev ? ev.choices.map(c=>c.means).join(',') : '-');
  sim.choose(0); sim.resume();
  ok('クールダウンで 終わりまで過ごす', sim.kid('sou').status === 'parked', sim.kid('sou').status);
  ok('クールダウンも もう使えない', sim.s.means.cooldown === false);

  panic('haruto');
  ok('3人目は 打つ手がなくゲームオーバー',
     sim.s.phase === 'result' && sim.result().over === 'ハルト', String(sim.result().over));
  ok('ゲームオーバーはクリアにならない', sim.result().cleared === false);
}

console.log('⑥ 同時に2人がパニックになっても 手段は増えない');
{
  const sim = fresh();              // クールダウンは置かない＝手段は別室だけ
  clearQueue(sim);
  // ハルトとソウを同時に離席・安心度9にして、1回の tick で2件のパニックを起こす
  sim.s.kids.forEach(k => { k.calm = 80; k.status = ''; });
  for (const id of ['haruto','sou']) { const k = sim.kid(id); k.status = 'away'; k.calm = 9; }
  sim.tick(DT);
  const first = sim.s.ev?.event;
  ok('1人目に 別室が出る', first?.kind === 'panic' && first.choices[0].means === 't2',
     first ? first.choices.map(c=>c.means).join(',') : '-');
  sim.choose(0); sim.resume();
  ok('別室を使い切った', sim.s.means.t2 === false);
  sim.tick(DT);
  ok('2人目は 同じ手段をとれずゲームオーバー', sim.s.phase === 'result' && !!sim.result().over,
     String(sim.result().over));
}

console.log(ng ? `\n${ng}件 NG` : '\nぜんぶ OK');
process.exit(ng ? 1 : 0);
