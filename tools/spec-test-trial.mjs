// 体験版 game/ が決めたとおりか確かめる。  node tools/spec-test-trial.mjs
// 先に python tools/build-trial.py で作っておく。
import fs from 'node:fs';
import * as T from '../game/src/data-trial.js';
import * as A from '../app/src/data.js';
import { createSim } from '../game/src/sim.js';
const root = new URL('../', import.meta.url), read = p => fs.readFileSync(new URL(p, root), 'utf8').replace(/\r\n/g, '\n');
let bad = 0;
const ok = (t, v, note = '') => { if (!v) bad++; console.log(v ? '  OK ' : '  NG ', t, note); };

ok('8:20 から 85分、1時間目まで', T.DAY_MINUTES === 85 && T.TIMETABLE.map(x => x.label).join() === 'とうこう,朝の会,1 こくご' && T.TIMETABLE.at(-1).to === 85);
ok('できごとは正式版と同じ4件', T.EVENTS.map(e => e.id).join() === 'E2,E3,E5,E6', T.EVENTS.map(e => e.at + '分 ' + e.title).join('／'));
ok('支援カード・ポイント・申請は正式版と同じ', JSON.stringify([T.SUPPORTS, T.PREP_POINTS, T.REQUESTS, T.REQUEST_LOSS]) === JSON.stringify([A.SUPPORTS, A.PREP_POINTS, A.REQUESTS, A.REQUEST_LOSS]));
const tut = JSON.stringify(T.TUTORIAL);
ok('あそびかたに「帰りの会」「370分」が残っていない', !/帰りの会|370|1日ぶん|1日がはじまる/.test(tut));
ok('正式版の部品と同じ（言いかえた所のほか）', ['audio', 'data', 'game', 'tutorial', 'world'].every(n => read(`app/src/${n}.js`) === read(`game/src/${n}.js`)), 'ちがえば build-trial.py を走らせる');
ok('trial/ の写しが新しい', ['data-trial.js', 'main.js'].every(n => read(`trial/${n}`) === read(`game/src/${n}`)));
const html = read('game/index.html');
ok('場面えらび・支援ずかん・保育園が入っていない', !/scene-pick|zukan|hoiku/.test(html) && !fs.readdirSync(new URL('game/src', root)).some(f => /hoiku|zukan/.test(f)));
const has = p => fs.existsSync(new URL('game/assets/' + p, root));
ok('絵がそろっている', T.SUPPORTS.every(s => has('cards/' + s.img)) && T.KIDS.every(k => has(`faces/face_${k.id}.png`) && has(`faces/face_${k.id}_worried.png`))
  && [...Array(12)].every((_, i) => has(`manga/manga_${String(i + 1).padStart(2, '0')}.webp`)) && ['title.jpg', 'title_blur.jpg', 'faces/face_teacher.png'].every(has)
  && Object.values(T.OOGOMA).every(p => fs.existsSync(new URL('game/' + p, root))));

// でたらめに遊ばせて、必ず85分までに終わる（詰まらない）か
let stuck = 0, late = 0, over = 0, shown = 0; const N = 400;
for (let n = 0; n < N; n++) {
  const m = createSim(T); T.SUPPORTS.map(s => s.id).sort(() => Math.random() - .5).forEach(id => Math.random() < .7 && m.toggle(id)); m.start();
  let g = 0;
  while (m.s.phase !== 'result' && g++ < 5000) {
    if (m.s.phase === 'play') { const k = T.KIDS[Math.floor(Math.random() * 6)].id; if (Math.random() < .02 && m.callable(k)) m.callOn(k); else m.tick(.1); }
    else if (m.s.ev.stage === 'ask') { const c = m.s.ev.event.choices.map((x, i) => m.canPick(x) ? i : -1).filter(i => i >= 0); if (!c.length) break; m.choose(c[Math.floor(Math.random() * c.length)]); }
    else if (m.s.ev.stage === 'mins') m.chooseMins(10); else m.resume();
  }
  if (m.s.phase !== 'result') stuck++;
  if (m.s.clock > 85) late++;
  if (m.s.over) over++; else shown += m.s.fired.length;
  const words = JSON.stringify(m.result()); if (/帰りの会|1日を終え|何もしなければ1日/.test(words)) { ok('結果のことば', false, words.slice(0, 200)); break; }
}
ok(`${N}回でたらめに遊んで、詰まらずに終わる`, !stuck && !late, `詰み${stuck} 時間ごえ${late} ゲームオーバー${over}`);
ok('途中で終わらなければ、4件とも出る', shown === (N - over) * 4);
console.log(bad ? `\nNG ${bad}件` : '\nぜんぶ OK'); process.exit(bad ? 1 : 0);
