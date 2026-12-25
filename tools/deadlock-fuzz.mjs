// 詰み探し。ランダムに遊ばせて、「先へ進めない」「手が出せない」状態を数える。
//   node tools/deadlock-fuzz.mjs [回数]
// 見ているもの
//   A できごとが出ているのに、押せる選択肢が0個
//   B 時計が止まったまま進まない（一時停止していないのに）
//   C 離席している子に、できごとも「見に行く」も無い時間が続く（＝ただ見ているしかない）
import { createSim } from '../app/src/sim.js';
//   うしろに hoiku を付けると保育園の場面で調べる（例：node tools/deadlock-fuzz.mjs 2000 hoiku）
const D = process.argv.includes('hoiku') ? await import('../app/src/data-hoiku.js') : await import('../app/src/data.js');
const { SUPPORTS, PREP_POINTS, DAY_MINUTES } = D;

const RUNS = +(process.argv.slice(2).find(a => /^\d+$/.test(a)) ?? 2000);
const DT = 0.05;
const rnd = n => Math.floor(Math.random() * n);
const found = { A:[], B:[], C:[] };

for (let run = 0; run < RUNS; run++) {
  const sim = createSim(D);
  // 予算内でランダムに置く
  for (const sp of [...SUPPORTS].sort(() => Math.random() - .5))
    if (Math.random() < .5) sim.toggle(sp.id);
  sim.start();
  let still = 0, lastClock = -1, g = 0;
  const helpless = {};                       // 離席の子が「手が出せない」状態で過ごした分
  while (sim.s.phase !== 'result' && g++ < 200000) {
    const s = sim.s;
    if (s.phase === 'event') {
      const st = s.ev.stage;
      if (st === 'ask') {
        const cs = s.ev.event.choices;
        const ok = cs.map((c, i) => i).filter(i => sim.canPick(cs[i]));   // 押せる手だけ
        if (!ok.length) { found.A.push({ run, at:sim.timeLabel(), ev:s.ev.event.title }); break; }
        const off = cs.findIndex(c => !sim.canPick(c));
        if (off >= 0) {                                      // 押せない手を押しても何も起きないこと
          sim.choose(off);
          if (s.ev?.stage !== 'ask') { found.A.push({ run, at:sim.timeLabel(), ev:'押せない手が通った' }); break; }
        }
        sim.choose(ok[rnd(ok.length)]);
      } else if (st === 'mins') {
        if (!s.ev.mins?.length) { found.A.push({ run, at:sim.timeLabel(), ev:'mins' }); break; }
        sim.chooseMins(s.ev.mins[rnd(s.ev.mins.length)]);
      } else sim.resume();
      continue;
    }
    // ときどき、だれかを見に行く
    if (Math.random() < .02) {
      const k = s.kids[rnd(s.kids.length)];
      sim.callOn(k.id);
      if (s.phase === 'event') continue;
    }
    const before = s.clock;
    sim.tick(DT);
    // B：時計が進まない
    if (s.phase === 'play' && s.speed > 0 && s.clock === before && s.clock < DAY_MINUTES) {
      if (++still > 400) { found.B.push({ run, at:sim.timeLabel() }); break; }
    } else still = 0;
    // C：離席の子に手が出せない
    for (const k of s.kids) {
      if (k.status !== 'away') { helpless[k.id] = 0; continue; }
      const queued = s.queue.some(e => e.who === k.id);
      if (queued || sim.callable(k.id) || sim.skipping()) { helpless[k.id] = 0; continue; }
      helpless[k.id] = (helpless[k.id] ?? 0) + (s.clock - before);
      if (helpless[k.id] > 3) {
        found.C.push({ run, at:sim.timeLabel(), who:k.name, calm:Math.round(k.calm) });
        helpless[k.id] = -1e9;               // 同じ子で数えすぎない
      }
    }
  }
}
const show = (k, label) => {
  console.log(`${k} ${label}: ${found[k].length}件`);
  for (const x of found[k].slice(0, 4)) console.log('   ', JSON.stringify(x));
};
console.log(`${RUNS}回 遊ばせた`);
show('A', 'できごとに押せる手が無い');
show('B', '時計が止まった');
show('C', '離席の子に手が出せない時間が3分を超えた');
process.exit(found.A.length + found.B.length + found.C.length ? 1 : 0);
