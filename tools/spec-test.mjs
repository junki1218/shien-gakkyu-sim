import { createSim } from '../game/src/sim.js';
import { EVENTS, COOL_SEATS, COOL_SELF, COOL_MINS, CALM_PER_MIN } from '../game/src/data.js';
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
     d.every(x => x >= CALM_PER_MIN*10 - 0.1 && x <= CALM_PER_MIN*10 + 2.5), d.join(' '));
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
  ok('ほかの子は 時間ぶん以外 下がっていない', Math.abs((keiBefore - sim.kid('kei').calm) - CALM_PER_MIN) < 0.4,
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
  ok('中にいるあいだ 安心度は上がる', rin.calm > c0 + 8, `${c0.toFixed(0)}→${rin.calm.toFixed(0)}`);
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
  ok('満杯のときは「休ませる」が出ない', !!e && !e.choices.some(c => c.cool),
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
  ok('切り上げたぶん 安心度は下がる', h.calm < before, `${before.toFixed(0)}→${h.calm.toFixed(0)}`);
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

console.log(ng ? `\n${ng}件 NG` : '\nぜんぶ OK');
process.exit(ng ? 1 : 0);
