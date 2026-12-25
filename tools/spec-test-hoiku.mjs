// 保育園版の決まりを確かめる（支援学級版は spec-test.mjs）
//   node tools/spec-test-hoiku.mjs
import fs from 'node:fs';
import { createSim } from '../app/src/sim.js';
import * as D from '../app/src/data-hoiku.js';
import * as SCHOOL from '../app/src/data.js';
import { STATIONS, EDGE, JOIN_AT } from '../app/src/room-hoiku.js';
const DT = 0.05 / D.CLOCK_RATE.normal;
let ng = 0;
const ok = (n, c, x = '') => { console.log((c ? '  OK  ' : '  NG  ') + n + (x !== '' ? '   ' + x : '')); if (!c) ng++; };
const { KIDS, EVENTS, SUPPORTS, TIMETABLE, DAY_MINUTES } = D;
const MAIN = ['ren', 'koharu'], QUIET = KIDS.filter(k => k.quiet).map(k => k.id);
const segAt = t => TIMETABLE.find(x => t >= x.from && t < x.to);

console.log('① 8人いて、できごとを起こすのは2人だけ');
ok('子どもは8人', KIDS.length === 8, KIDS.map(k => k.name).join(' '));
ok('自分から呼ばない子は6人', QUIET.length === 6);
const whos = new Set(EVENTS.flatMap(e => [].concat(e.who)));
ok('台本のできごとの子は レンとコハルだけ', [...whos].every(w => MAIN.includes(w)) && whos.size === 2, [...whos].join(' '));
const n = id => EVENTS.filter(e => [].concat(e.who).includes(id)).length;
ok('台本28件のうち、出すのは半分の14件', D.ALL_EVENTS.length === 28 && EVENTS.length === 14 && Object.keys(D.TODAY).length === 14);
ok('2人とも くり返し起こす（同じ回数。それぞれ8回）', MAIN.every(id => n(id) === 8), `レン${n('ren')} コハル${n('koharu')}`);
ok('時刻を動かしても、元の台本と同じ時間のなか', EVENTS.every(e => segAt(e.at) === segAt(D.ALL_EVENTS.find(x => x.id === e.id).at)));
const gaps = EVENTS.map((e, i) => e.at - (i ? EVENTS[i - 1].at : 0));
ok('できごとの間は、ふつうの速さで25秒まで', Math.max(...gaps) / D.CLOCK_RATE.normal <= 25, gaps.join(' '));

console.log('② 1日の流れ');
ok('時間がすき間なくつながっている', TIMETABLE.every((x, i) => x.from === (i ? TIMETABLE[i - 1].to : 0)) && TIMETABLE.at(-1).to === DAY_MINUTES);
ok('名前はぜんぶ「〇〇の時間」', TIMETABLE.every(x => x.label.endsWith('の時間')));
ok('できごとの時刻は1日のなかで、早い順', EVENTS.every((e, i) => segAt(e.at) && (!i || e.at >= EVENTS[i - 1].at)));
ok('できごとの番号がかぶっていない', new Set(EVENTS.map(e => e.id)).size === EVENTS.length, EVENTS.length + '件');
ok('どの時間にも、できごとが1つ以上ある', TIMETABLE.every(x => EVENTS.some(e => segAt(e.at) === x)),
   TIMETABLE.filter(x => !EVENTS.some(e => segAt(e.at) === x)).map(x => x.label).join(' '));

console.log('③ 選択肢');
const ids = SUPPORTS.map(x => x.id);
const usable = (id, kind) => { const w = SUPPORTS.find(x => x.id === id).where ?? 'any';
  return Array.isArray(w) ? w.includes(kind) : w === 'any' || (w === 'class' && kind !== D.OUT_KIND); };
const POOL = D.ALL_EVENTS;                        // 出していない台本も、いつでも戻せるように同じ検査を通す
const all = POOL.flatMap(e => e.choices.map(c => ({ e, c })));
ok('使う支援は ぜんぶ実在する', all.every(({ c }) => !c.needs || ids.includes(c.needs)));
const off = all.filter(({ e, c }) => c.needs && !usable(c.needs, segAt(e.at).kind)).map(({ e, c }) => e.id + ':' + c.needs);
ok('その時間に使えない支援を 選択肢に出していない', !off.length, off.join(' '));
ok('支援を置いていなくても、つらくさせない手が1つはある', POOL.every(e => e.choices.some(c => !c.needs && c.kind !== 'bad')));
ok('置いた支援で受けられる手が1つはある', POOL.every(e => e.choices.some(c => c.needs)),
   POOL.filter(e => !e.choices.some(c => c.needs)).map(e => e.id).join(' '));
const long = all.filter(({ c }) => c.text.replace('{name}', 'コハル').length > 40).map(({ e, c }) => e.id + ' ' + c.text.length);
ok('選択肢は40字まで', !long.length, long.join(' / '));
const longT = POOL.filter(e => e.text.replaceAll('{name}', 'コハル').length > 62).map(e => e.id + ' ' + e.text.length);
ok('できごとの文は62字まで', !longT.length, longT.join(' / '));
ok('支援は12枚・合計16pt、置けるのは8pt（支援学級と同じ考え方）', SUPPORTS.length === 12 && SUPPORTS.reduce((a, x) => a + x.cost, 0) === 16 && D.PREP_POINTS === 8);
const used = id => all.filter(({ e, c }) => e.id in D.TODAY && c.needs === id && c.kind !== 'bad').length;
ok('どの支援にも 出番がある', ids.every(used), ids.map(i => i + used(i)).join(' '));

console.log('④ 部屋の配置');
const kinds = [...new Set(TIMETABLE.map(x => x.kind))];
ok('どの時間にも、8人ぶんの場所がある', kinds.every(k => STATIONS[k] && KIDS.every(x => STATIONS[k][x.id])));
ok('2人には、輪の外の場所もある', kinds.every(k => MAIN.every(id => EDGE[id][k])));

console.log('⑤ 呼ばない6人は、崩れない・呼ばない');
{
  const sim = createSim(D); sim.start();
  EVENTS.forEach(e => sim.s.fired.push(e.id));
  sim.s.kids.forEach(k => { k.calm = k.quiet ? 5 : 95; });
  let broke = false, call = false; const end = DAY_MINUTES;
  for (let g = 0; sim.s.phase !== 'result' && g < 60000; g++) {
    if (sim.s.phase === 'event') { if ([sim.s.ev.who].flat().some(w => QUIET.includes(w))) call = true; sim.s.queue = []; sim.s.ev = null; sim.s.phase = 'play'; }
    MAIN.forEach(id => { sim.kid(id).calm = 95; });
    if (sim.s.kids.some(k => k.quiet && k.status)) broke = true;
    sim.tick(DT);
  }
  ok('安心感が底でも、離席・ふさぎ込みにならない', !broke);
  ok('自分からは できごとを起こさない', !call, sim.s.clock.toFixed(0) + '/' + end + '分');
  ok('黄色い枠で「待っている」と分かる', sim.s.kids.filter(k => k.quiet).every(k => k.calm < D.YELLOW_BELOW));
}

console.log('⑥ 2人は、放っておくと それぞれのやり方で崩れる');
for (const [id, st] of [['ren', 'away'], ['koharu', 'withdraw']]) {
  const sim = createSim(D); sim.start(); EVENTS.forEach(e => sim.s.fired.push(e.id));
  sim.s.kids.forEach(k => { k.calm = 90; }); sim.kid(id).calm = D.BREAK_LINE + .3;
  for (let g = 0; g < 60 && !sim.kid(id).status; g++) { if (sim.s.phase !== 'play') { sim.s.queue = []; sim.s.ev = null; sim.s.phase = 'play'; } sim.tick(DT); }
  ok(`${sim.kid(id).name} → ${st}`, sim.kid(id).status === st, sim.kid(id).status);
}

console.log('⑦ おわりのひとことが、終わりのようすと食いちがわない');
{
  const mk = (a, b, sa = '', sb = '') => [{ id: 'ren', engage: a, status: sa }, { id: 'koharu', engage: b, status: sb }];
  const t = (k, g) => D.ending(k, g), J = JOIN_AT;
  ok('2人とも輪にいて S なら、かぶが抜ける', t(mk(J, J), 'S').includes('抜けた。'));
  ok('コハルが輪の外なら、列に入ったとは書かない', !/列のはし|うしろについた/.test(t(mk(J, J - 1), 'A')));
  ok('レンが輪の外なら、輪にいたとは書かない', t(mk(J - 1, J), 'B').includes('窓のそば'));
  ok('崩れたままなら、輪にいたとは書かない', !/列|輪/.test(t(mk(90, 90, 'away', 'withdraw'), 'B')));
  ok('どのランクでも文が出る', ['S', 'A', 'B', 'C', 'D'].every(g => t(mk(90, 90), g)));
}

console.log('⑧ 支援学級版は、そのまま');
ok('createSim() の既定は支援学級（6人）', createSim().s.kids.length === 6 && createSim().D === SCHOOL || createSim().s.kids.map(k => k.id).join() === SCHOOL.KIDS.map(k => k.id).join());
ok('保育園のことばに「授業」「交流学級」「T2」が残っていない', !/授業|交流学級|T2|体育館|登校/.test(JSON.stringify([POOL, SUPPORTS, TIMETABLE, D.STORY, D.TUTORIAL, D.AWAY_EVENT, D.WITHDRAW_EVENT, D.PANIC_EVENT, D.CHECKIN_EVENT, D.COOL_EVENT, D.PRETALK_EVENTS]) + Object.entries(D.WORDS).map(([, v]) => typeof v === 'function' ? v.toString() : JSON.stringify(v)).join('')));
const src = fs.readFileSync(new URL('../app/index.html', import.meta.url), 'utf8');
ok('えらぶ画面のことばは「特別支援学級」「保育園」', /id="pick-gakkyu"[\s\S]*?<b>特別支援学級<\/b>/.test(src) && /id="pick-hoiku"[\s\S]*?<b>保育園<\/b>/.test(src));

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

console.log(ng ? `\nNG ${ng}件` : '\nぜんぶ OK');
process.exit(ng ? 1 : 0);
