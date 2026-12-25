// 支援ずかん（おまけ）の決まりを確かめる
//   node tools/spec-test-zukan.mjs
import fs from 'node:fs';
import * as GAKKYU from '../app/src/data.js';
import * as HOIKU from '../app/src/data-hoiku.js';
import { ZUKAN_GROUPS, ZUKAN_LEVEL, ZUKAN_SOURCES, zukanSources } from '../app/src/data-zukan.js';
let ng = 0;
const ok = (n, c, x = '') => { console.log((c ? '  OK  ' : '  NG  ') + n + (x !== '' ? '   ' + x : '')); if (!c) ng++; };
const items = ZUKAN_GROUPS.flatMap(g => g.items), ids = items.map(i => i.id);
const game = [...new Set([...GAKKYU.SUPPORTS, ...HOIKU.SUPPORTS].map(s => s.id))];
const miss = f => items.filter(f).map(i => i.id).join(' ');

ok('ゲームに出てくる支援が、もれなくのっている', game.every(id => ids.includes(id)), game.filter(id => !ids.includes(id)).join(' ') || game.length + '件');
ok('ゲームに無い支援・同じ支援の重なりがない', ids.every(id => game.includes(id)) && new Set(ids).size === ids.length);
ok('絵がある', [...GAKKYU.SUPPORTS, ...HOIKU.SUPPORTS].every(s => fs.existsSync(new URL('../app/assets/cards/' + s.img, import.meta.url))));
ok('説明・気をつけること・根拠がそろっている', !miss(i => !i.what || !i.care || !i.basis), miss(i => !i.what || !i.care || !i.basis));
ok('期待できることは2つずつ、30字まで', !miss(i => i.good.length !== 2 || i.good.some(t => t.length > 30)), miss(i => i.good.length !== 2 || i.good.some(t => t.length > 30)));
ok('気をつけることは65字まで', !miss(i => i.care.length > 65), miss(i => i.care.length > 65));
const BAD = /自閉症の子|困った(行動|子)|問題行動|障害児|健常|普通の子/;
ok('さけることばを使っていない', !miss(i => BAD.test([i.what, ...i.good, i.care, i.basis].join())), miss(i => BAD.test([i.what, ...i.good, i.care, i.basis].join())));
ok('イヤーマフに「着け続けない」の注意がある', /ずっと着けて/.test(items.find(i => i.id === 'earmuff').care));
ok('確かさの札は決まった種類だけ', !miss(i => !ZUKAN_LEVEL[i.level]));
ok('17件すべてに、出典が1つ以上ある', !miss(i => !i.src.length), miss(i => !i.src.length));
const used = new Set(items.flatMap(i => i.src)), all = Object.keys(ZUKAN_SOURCES);
ok('出典の書きもれ・使っていない出典がない', [...used].every(k => all.includes(k)) && all.every(k => used.has(k)), all.length + '件 ' + all.filter(k => !used.has(k)).join(' '));
ok('どの出典にも、名前・著者か機関・題名・https のリンクがある', items.every(i => zukanSources(i).every(s => s.label && s.who && s.title && s.url.startsWith('https://'))));
ok('「近い方法に研究あり」は、そのものの研究ではないことをことわっている', !miss(i => i.level === 'near' && !/調べたものではない|限らない|意味ではない|（AAC）/.test(i.basis)), miss(i => i.level === 'near' && !/調べたものではない|限らない|意味ではない|（AAC）/.test(i.basis)));
console.log(ng ? `\n${ng}件 NG` : '\nぜんぶ OK'); process.exit(ng ? 1 : 0);
