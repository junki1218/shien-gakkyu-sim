// 保護者との面談（会話ゲーム）の決まりを確かめる
//   node tools/spec-test-mendan.mjs
import fs from 'node:fs';
import { PARENTS, RANKS, CASES, MENDAN_SOURCES } from '../app/src/data-mendan.js';
import { createTalk, rankOf } from '../app/src/mendan-core.js';
let ng = 0;
const ok = (n, c, x = '') => { console.log((c ? '  OK  ' : '  NG  ') + n + (x !== '' ? '   ' + x : '')); if (!c) ng++; };
const bad = (list, f) => list.filter(f).map(x => x.say ?? x.id ?? x);

ok('遊べる保護者には、台本がある', PARENTS.filter(p => p.ready).every(p => CASES[p.id]));
ok('準備中の保護者は、台本を持たない', PARENTS.filter(p => !p.ready).every(p => !CASES[p.id]));

for (const C of Object.values(CASES)) {
  console.log(`\n--- ${C.parent} ---`);
  // 台本の文は、状態によって変わるものがある。両方の状態で全部取り出して調べる
  const states = [{ memo:{}, last:null }, { memo:{ try:'x' }, last:{ id:'', kind:'good', poor:false } },
    ...C.scenes.flatMap(s => ['good', 'soso', 'bad'].map(kind => ({ memo:{}, last:{ id:s.id, kind, poor:kind === 'bad' } })))];
  const all = x => typeof x === 'function' ? states.map(x) : [x];
  const lines = [...C.scenes.flatMap(s => all(s.lines).flat()), ...Object.values(C.ending).flat()];
  const first = C.scenes.flatMap(s => s.choices), fix = first.flatMap(c => c.repair ?? []), ch = [...first, ...fix];
  for (const c of ch) lines.push(...c.reply);
  const says = ch.flatMap(c => all(c.say));

  ok('9場面で、返し方は3つずつ（よい・足りない・こじれる）', C.scenes.length === 9 && C.scenes.every(s => s.choices.map(c => c.kind).sort().join() === 'bad,good,soso'));
  ok('こじれる返し方には、立て直しが2つある', first.every(c => c.kind === 'bad' ? c.repair?.map(r => r.kind).sort().join() === 'good,poor' : !c.repair));
  const trapAt = C.scenes.findIndex(s => s.trap), trap = C.scenes[trapAt];
  ok('ひっかけは1問だけ、真ん中を過ぎた6場面目', C.scenes.filter(s => s.trap).length === 1 && trapAt === 5, trap?.title);
  ok('先生のセリフは55字まで', !says.some(t => t.length > 55), says.filter(t => t.length > 55).join(' ／ ') || 'いちばん長い ' + Math.max(...says.map(t => t.length)));
  ok('保護者のセリフは50字まで', !lines.some(l => l[2].length > 50), lines.filter(l => l[2].length > 50).map(l => l[2]).join(' ／ ') || 'いちばん長い ' + Math.max(...lines.map(l => l[2].length)));
  ok('心の声が全部にあり、35字まで', !bad(ch, c => !c.heart || c.heart.length > 35).length, bad(ch, c => !c.heart || c.heart.length > 35).join());
  ok('理由が全部にあり、85字まで', !bad(first, c => !c.why || c.why.length > 85).length, bad(first, c => !c.why || c.why.length > 85).join() || 'いちばん長い ' + Math.max(...first.map(c => c.why.length)));
  ok('表情の名前は決まった種類だけ', lines.every(l => (C.poses[l[0]] ?? []).includes(l[1])), lines.filter(l => !(C.poses[l[0]] ?? []).includes(l[1])).join());
  const longest = C.scenes.filter(s => { const L = c => Math.max(...all(c.say).map(t => t.length)); const g = L(s.choices.find(c => c.kind === 'good')); return s.choices.every(c => c.kind === 'good' || L(c) < g); }).length;
  ok('「いちばん長い文がよい返し方」に、なりすぎない', longest <= C.scenes.length / 2, `${longest} / ${C.scenes.length} 場面`);
  const text = JSON.stringify([says, lines, ch.map(c => [c.heart, c.why]), C.intro, C.comment]);
  ok('さけることばを使っていない', !/自閉症の子|問題行動|障害児|健常|普通の子|モンスター|クレーム/.test(text));
  ok('根拠にした資料が、出典の一覧にある', C.scenes.every(s => (s.src ?? []).every(k => MENDAN_SOURCES[k])));
  ok('面談メモの行は、どれも決められる', C.memo.every(m => ch.some(c => all(c.memo ?? {}).some(x => x[m.key]))));
  ok('評価ごとの終わりの言葉とひとことがある', [...RANKS.map(r => r.rank), 'over'].every(k => C.ending[k] && C.comment[k]));

  // 決まった選び方で最後まで進める
  const run = (sel, rand) => {
    const t = createTalk(C, { rand });
    for (let guard = 0; guard < 50; guard++) {
      let r = t.pick(sel(t.scene().choices, t));
      if (r.repair) r = t.pick(sel(r.repair, t));
      if (!t.next()) return t.result();
    }
    throw new Error('終わらない');
  };
  const by = (...k) => list => k.map(x => list.find(c => c.kind === x)).find(Boolean);
  const S = run(by('good')), soso = run(by('soso')), fixd = run(by('bad', 'good')), worst = run(by('bad', 'poor'));
  const show = r => `${r.rank}（信頼${r.trust}・合意${r.agree}）`;
  ok('全部よい返し方なら S', S.rank === 'S' && S.memo.every(m => m.text), show(S));
  ok('足りない返し方ばかりなら C', soso.rank === 'C', show(soso));
  ok('毎回こじれても、毎回立て直せば D にはならない', fixd.rank === 'C' || fixd.rank === 'B', show(fixd));
  ok('こじれたままだと、途中で後日に持ちこし', worst.over && worst.rank === 'D' && worst.picks.length < C.scenes.length, `${worst.picks.length}場面目で終わる`);
  // 1回だけまちがえても、よい評価がねらえる
  const once = C.scenes.flatMap((_, n) => ['soso', 'bad'].map(k => run((list, t) => list.find(c => c.kind === (t.s.at === n && !t.s.repairing ? k : 'good')))));
  ok('1場面だけ足りない・こじれて立て直した なら、A 以上', once.every(r => 'SA'.includes(r.rank)), once.map(r => r.rank).join(''));
  // S は、ほぼまちがいなしのときだけ（1場面目の小さなずれだけは取り返せる）
  ok('まちがえると S は取れない（1場面目だけは取り返せる）', once.slice(2).every(r => r.rank !== 'S'), once.map(r => r.rank).join(''));
  ok('ひっかけに かかったら、立て直しても S にならない', once[trapAt * 2 + 1].rank !== 'S', show(once[trapAt * 2 + 1]));
  // 信頼だけ・合意だけ高くても、よい評価にはならない
  ok('評価は、信頼と合意の低いほうで決まる', rankOf(100, 40).rank === 'C' && rankOf(40, 100).rank === 'C' && rankOf(95, 95).rank === 'S');
  // でたらめに選んだとき
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cnt = {}; for (let i = 0; i < 4000; i++) { const r = run(l => l[Math.floor(rnd() * l.length)], rnd); cnt[r.over ? 'over' : r.rank] = (cnt[r.over ? 'over' : r.rank] ?? 0) + 1; }
  const pct = k => Math.round((cnt[k] ?? 0) / 40);
  ok('でたらめに選んでも、S にはほとんどならない', pct('S') <= 2, ['S', 'A', 'B', 'C', 'D', 'over'].map(k => `${k} ${pct(k)}%`).join('・'));
  // よい返し方の場所がかたよらない
  const pos = [0, 0, 0]; for (let i = 0; i < 3000; i++) pos[createTalk(C, { rand:rnd }).scene().choices.findIndex(c => c.kind === 'good')]++;
  ok('よい返し方の場所は、毎回かわる', pos.every(n => n > 850), pos.join('・'));
}
const main = fs.readFileSync(new URL('../app/src/main.js', import.meta.url), 'utf8');
console.log(''); ok('場面えらびから開ける', /pick-mendan/.test(main));
ok('出典はどれも https', Object.values(MENDAN_SOURCES).every(s => s.label && s.who && s.title && s.url.startsWith('https://')));
console.log(ng ? `\n${ng}件 NG` : '\nぜんぶ OK'); process.exit(ng ? 1 : 0);
