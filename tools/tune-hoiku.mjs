// 保育園の難しさの当たりを付ける道具。値を変えた版を、組み合わせを抜き出して遊ばせ、ランクの分かれ方を並べる。
//   node tools/tune-hoiku.mjs '{"d2":3,"d6":0.9,"f2":0.3,"f6":0.1}' ['{…}' …]
// d2・d6＝2人と6人の drain の倍率、f2・f6＝参加度が自然に下がる量、cls＝まわりの6人への波及の倍率、st＝先生の体力の減りの倍率、set＝定数の差しかえ、all＝半減する前の28件で測る、n＝組み合わせの数
import { createSim } from '../app/src/sim.js';
// 1つ目の引数を gakkyu にすると、支援学級で同じ遊び方をした結果を出す（くらべる目安）
const GAKKYU = process.argv[2] === 'gakkyu';
const BASE = GAKKYU ? await import('../app/src/data.js') : await import('../app/src/data-hoiku.js');
const DT = 0.2 / BASE.CLOCK_RATE.normal, { SUPPORTS } = BASE, ids = SUPPORTS.map(s => s.id), cost = id => SUPPORTS.find(s => s.id === id).cost;
const all = [];
for (let m = 0; m < 1 << ids.length; m++) {
  const set = ids.filter((_, i) => m & 1 << i), used = set.reduce((a, id) => a + cost(id), 0);
  if (used <= BASE.PREP_POINTS && !ids.some(id => !set.includes(id) && used + cost(id) <= BASE.PREP_POINTS)) all.push(set);
}
const gain = e => e.calm !== undefined ? e.calm + (e.engage ?? 0) : Object.values(e).reduce((a, x) => a + (x.calm ?? 0) + (x.engage ?? 0), 0);
function play(D, set, mode) {
  const sim = createSim(D); set.forEach(id => sim.toggle(id)); sim.start();
  let g = 0, calls = 0, q = 0, breaks = 0, shown = 0, last = null;
  while (sim.s.phase !== 'result' && g++ < 90000) {
    if (sim.s.phase === 'event') {
      const ev = sim.s.ev;
      if (ev !== last) { last = ev; if (ev.event.at != null) shown++; else if (ev.event.kind !== 'checkin') breaks++; }
      if (ev.stage === 'ask') {
        const cs = ev.event.choices, ok = cs.map((_, i) => i).filter(i => sim.canPick(cs[i]));
        if (mode === 'worst') sim.choose(ok.find(i => cs[i].kind === 'bad') ?? ok[0]);
        else if (mode === 'random') { const good = ok.filter(i => cs[i].kind !== 'bad'); sim.choose(good[Math.floor(Math.random() * good.length)] ?? ok[0]); }
        else sim.choose(ok.reduce((b, i) => (gain(cs[i].eff) + (cs[i].means ? 50 : 0) + (cs[i].cool ? 10 : 0)) > (gain(cs[b].eff) + (cs[b].means ? 50 : 0) + (cs[b].cool ? 10 : 0)) ? i : b, ok[0]));
      } else if (ev.stage === 'mins') sim.chooseMins(10); else sim.resume();
      continue;
    }
    if (mode === 'mid' || mode === 'random' || mode === 'main') {     // main＝2人だけを見に行く
      const c = sim.s.kids.filter(k => sim.callable(k.id) && (mode !== 'main' || !k.quiet)).sort((a, b) => a.calm - b.calm)[0];
      if (c && sim.callOn(c.id)) { calls++; if (sim.kid(c.id).quiet) q++; continue; }
    }
    sim.tick(DT);
  }
  return { set, r: sim.result(), calls, q, breaks, shown, kids: sim.s.kids };
}
for (const arg of process.argv.slice(GAKKYU ? 3 : 2)) {
  const o = { d2:1, d6:1, f2:null, f6:null, cls:1, n:60, ...JSON.parse(arg) };
  const scale = c => ({ ...c, st: Math.round((c.st ?? 0) * (o.st ?? 1) * 100) / 100, cls: c.cls ? { calm:c.cls.calm * o.cls, engage:c.cls.engage * o.cls } : c.cls });
  // set＝データの定数をそのまま差しかえる（例 {"set":{"DRIFT_RATE":0.5,"STAMINA_COST_RATE":0.6}}）
  const D = { ...BASE, ...(o.set ?? {}), KIDS: BASE.KIDS.map(k => ({ ...k, drain:(k.drain ?? 1) * (k.quiet ? o.d6 : o.d2), fade:(k.quiet ? o.f6 : o.f2) ?? k.fade ?? 0 })),
              EVENTS: (o.all ? BASE.ALL_EVENTS : BASE.EVENTS).map(e => ({ ...e, choices:e.choices.map(scale) })) };
  const sets = Array.from({ length:o.n }, (_, i) => all[Math.floor((i + .5) * all.length / o.n)]);
  console.log('\n' + arg);
  for (const mode of o.modes ?? ['none', 'mid', 'random', 'main', 'worst']) {
    const rs = sets.map(s => play(D, s, mode)), av = f => (rs.reduce((a, x) => a + f(x), 0) / rs.length);
    const g = ['S','A','B','C','D'].map(x => x + String(rs.filter(y => y.r.grade === x).length).padStart(3)).join(' ');
    const m = (f, key) => Math.round(av(x => { const a = x.kids.filter(f); return !a.length ? 0 : a.reduce((p, k) => p + k[key], 0) / a.length; }));
    console.log(`  ${mode.padEnd(7)} ${g}  安${Math.round(av(x => x.r.calm))} 参${Math.round(av(x => x.r.engage))} 体${Math.round(av(x => x.r.stamina))}`
      + `  2人 ${m(k => !k.quiet,'calm')}/${m(k => !k.quiet,'engage')} 6人 ${m(k => k.quiet,'calm')}/${m(k => k.quiet,'engage')}`
      + `  見${av(x => x.calls).toFixed(0)}(6人${av(x => x.q).toFixed(0)}) 崩${av(x => x.breaks).toFixed(1)} 件${av(x => x.shown).toFixed(0)} GO${rs.filter(x => x.r.over).length}`);
    if (o.show) for (const x of rs.filter(y => y.r.grade === 'D' || y.r.grade === 'C').slice(0, 12))
      console.log(`      ${x.r.grade} ${x.set.join('+')}  レ${Math.round(x.kids[0].calm)}/${Math.round(x.kids[0].engage)} コ${Math.round(x.kids[1].calm)}/${Math.round(x.kids[1].engage)} 平均${x.r.calm}/${x.r.engage} 体${x.r.stamina}`);
  }
}
