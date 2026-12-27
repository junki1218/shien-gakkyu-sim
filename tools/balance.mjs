// 釣り合いを測る。PREP_POINTS 以内で置ける支援の組み合わせを総当たりし、
// 見に行く頻度の違う5つの遊び方で、自動で1回ずつ遊ばせてクリア数を数える。
// 結果は毎回少し揺れる（始まりの安心感に START_SPREAD のばらつきがあるため）。
//   node tools/balance.mjs          すべての組み合わせ（支援12種・8pt で1502通り。2分半ほどかかる）
//   node tools/balance.mjs full     もう1枚も置けない組み合わせだけ（497通り。速く見たいとき）
import { createSim } from '../app/src/sim.js';
//   どちらも、うしろに hoiku を付けると保育園の場面で測る（例：node tools/balance.mjs full hoiku）
const HOIKU = process.argv.includes('hoiku');
//   trial を付けると体験版 game/ で測る
const D = process.argv.includes('trial') ? await import('../game/src/data-trial.js') : HOIKU ? await import('../app/src/data-hoiku.js') : await import('../app/src/data.js');
const { SUPPORTS, PREP_POINTS } = D;
// n=120 を付けると、組み合わせを120通りだけ抜き出して、刻みも粗くして測る（調整のあいだの見当用。十数秒）
const N = +(process.argv.find(a => /^n=\d+$/.test(a))?.slice(2) ?? 0);
const DT = (N ? 0.2 : 0.05) / D.CLOCK_RATE.normal;   // 1回で ゲーム内0.05分

const ids = SUPPORTS.map(s => s.id);
const cost = id => SUPPORTS.find(s => s.id === id).cost;
// 2人のできごとの eff は子ごと（{ sou:{calm,engage}, … }）のことがあるので、足し合わせて比べる
const gain = e => e.calm !== undefined || e.engage !== undefined ? (e.calm ?? 0) + (e.engage ?? 0)
                : Object.values(e).reduce((a, x) => a + (x.calm ?? 0) + (x.engage ?? 0), 0);
const FULL = process.argv.includes('full');
const SETS = [];
for (let m = 0; m < (1 << ids.length); m++) {
  const set = ids.filter((_, i) => m & (1 << i));
  const used = set.reduce((a, id) => a + cost(id), 0);
  if (used > PREP_POINTS) continue;
  if (FULL && ids.some(id => !set.includes(id) && used + cost(id) <= PREP_POINTS)) continue;
  SETS.push(set);
}
if (N && SETS.length > N) { const all = SETS.splice(0); for (let i = 0; i < N; i++) SETS.push(all[Math.floor((i + .5) * all.length / N)]); }

function play(set, mode, coolMin = 10) {
  const sim = createSim(D);
  set.forEach(id => sim.toggle(id));
  sim.start();
  let g = 0, calls = 0, shown = 0, breaks = 0, lastEv = null;
  const pick = () => {
    const cs = sim.s.ev.event.choices.map(c => ({ ...c, ok: sim.canPick(c), h: !c.needs || sim.has(c.needs) }));
    if (mode === 'worst') { const i = cs.findIndex(c => c.kind === 'bad' && c.ok); return i < 0 ? cs.findIndex(c => c.ok) : i; }
    const sc = c => !c.ok ? -1e9 : gain(c.eff) * (c.h ? 1 : 0.5) + (c.means ? 50 : 0) + (c.cool ? 10 : 0);
    let bi = 0; cs.forEach((c, i) => { if (sc(c) > sc(cs[bi])) bi = i; }); return bi;
  };
  while (sim.s.phase !== 'result' && g++ < 400000) {
    if (sim.s.phase === 'event') {
      const st = sim.s.ev.stage;
      if (sim.s.ev !== lastEv) { lastEv = sim.s.ev; if (lastEv.event.at != null) shown++; else if (['away','panic'].includes(lastEv.event.kind)) breaks++; }
      if (st === 'ask') sim.choose(pick());
      else if (st === 'mins') sim.chooseMins(coolMin);
      else sim.resume();
      continue;
    }
    if (mode !== 'worst' && mode !== 'none') {
      const lim = mode === 'spam' ? 70 : mode === 'thrift' ? 50 : 60;
      const c = sim.s.kids.filter(k => sim.callable(k.id)).sort((a, b) => a.calm - b.calm)[0];
      if (c && c.calm < lim) { if (sim.callOn(c.id)) { calls++; continue; } }
    }
    sim.tick(DT);
  }
  const r = sim.result();
  const broke = sim.s.kids.filter(k => k.status).length;
  return { ...r, calls, broke, shown, breaks, kids: sim.s.kids.map(k => ({ quiet:k.quiet, calm:k.calm, engage:k.engage })) };
}

const WAYS = [['見に行かない','none'],['ひかえめ(50)','thrift'],['ふつう(60)','mid'],['連打(70)','spam'],['最悪','worst']];
const out = {};
if (HOIKU) console.log('場面：保育園');
for (const [wn, mode] of WAYS) {
  const rs = SETS.map(set => ({ set, r: play(set, mode) }));
  const cl = rs.filter(x => x.r.cleared).length;
  const cs = rs.map(x => x.r.calm).sort((a,b)=>a-b);
  const es = rs.map(x => x.r.engage).sort((a,b)=>a-b);
  const go = rs.filter(x => x.r.over).length;
  console.log(`${wn.padEnd(12)} クリア ${String(cl).padStart(2)}/${SETS.length}  `
    + `安${String(cs[0]).padStart(3)}〜${String(cs[cs.length-1]).padStart(3)}(中${cs[cs.length>>1]})  `
    + `参${String(es[0]).padStart(3)}〜${String(es[es.length-1]).padStart(3)}  `
    + `体${String(Math.round(rs.reduce((a,x)=>a+x.r.stamina,0)/rs.length)).padStart(3)}  `
    + `見${String(Math.round(rs.reduce((a,x)=>a+x.r.calls,0)/rs.length)).padStart(2)}  GO${go}`);
  const gd = ['S','A','B','C','D'].map(g => `${g}${rs.filter(x => x.r.grade === g).length}`).join(' ');
  console.log(`${''.padEnd(12)} ランク ${gd}`);
  const REQ = (D.REQUESTS ?? []).map(r => r.id);   // 保護者からの申請を何枚置いたかで分けて見る（減点した後のランク）
  if (REQ.length) console.log(`${''.padEnd(12)} 申請 ` + [3, 2, 1, 0].map(n => {
    const g = rs.filter(x => REQ.filter(id => x.set.includes(id)).length === n), a = g.filter(x => 'SA'.includes(x.r.grade)).length;
    return `${n}つ:A以上${g.length ? Math.round(a / g.length * 100) : 0}%（${g.length}組）`; }).join(' '));
  if (HOIKU) {                                     // できごとを起こす2人と、呼ばない6人を分けて見る
    const m = (f, key) => { const a = rs.flatMap(x => x.r.kids.filter(f).map(k => k[key])); return Math.round(a.reduce((p, c) => p + c, 0) / a.length); };
    console.log(`${''.padEnd(12)} 2人 安${m(k => !k.quiet, 'calm')} 参${m(k => !k.quiet, 'engage')} ／ 6人 安${m(k => k.quiet, 'calm')} 参${m(k => k.quiet, 'engage')}`
      + ` ／ 出たできごと ${(rs.reduce((a, x) => a + x.r.shown, 0) / rs.length).toFixed(1)}件・とびだし等 ${(rs.reduce((a, x) => a + x.r.breaks, 0) / rs.length).toFixed(1)}回`);
  }
  out[wn] = rs;
}

// カード1枚ごとの効き（ふつう方針）
console.log('\nカード1枚ごとの効き（ふつう方針・安心感の平均差）');
const rs = out['ふつう(60)'];
for (const id of ids) {
  const w = rs.filter(x => x.set.includes(id)), wo = rs.filter(x => !x.set.includes(id));
  const m = a => a.reduce((s,x)=>s+x.r.calm,0)/a.length;
  const me = a => a.reduce((s,x)=>s+x.r.engage,0)/a.length;
  console.log(`  ${SUPPORTS.find(s=>s.id===id).name.padEnd(12)} 安 ${(m(w)-m(wo)>=0?'+':'')}${(m(w)-m(wo)).toFixed(1)}  参 ${(me(w)-me(wo)>=0?'+':'')}${(me(w)-me(wo)).toFixed(1)}`);
}

// 「見に行かない」でクリアしてしまう組み合わせ
console.log('\n見に行かないのにクリアする組み合わせ');
for (const x of out['見に行かない'].filter(x => x.r.cleared))
  console.log(`  ${x.set.join('+').padEnd(40)} 安${x.r.calm} 参${x.r.engage}`);
