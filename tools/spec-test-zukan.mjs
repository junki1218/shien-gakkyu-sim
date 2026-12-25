// 支援ずかん（おまけ）の決まりを確かめる
//   node tools/spec-test-zukan.mjs
import fs from 'node:fs';
import * as GAKKYU from '../app/src/data.js';
import * as HOIKU from '../app/src/data-hoiku.js';
import { ZUKAN_GROUPS, ZUKAN_LEVEL, zukanSources } from '../app/src/data-zukan.js';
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
ok('気をつけることは60字まで', !miss(i => i.care.length > 60), miss(i => i.care.length > 60));
ok('確かさの札は決まった種類だけ', !miss(i => !ZUKAN_LEVEL[i.level]));
ok('「現場の工夫」のほかは、資料が1つ以上ある', !miss(i => i.level !== 'craft' && !i.src.length));
ok('資料の行き先は https だけ', items.every(i => zukanSources(i).every(s => s.name && s.url.startsWith('https://'))));
ok('「近い方法に研究あり」は、そのものの研究ではないことをことわっている', !miss(i => i.level === 'near' && !/調べたものではない|限らない|意味ではない|（AAC）/.test(i.basis)), miss(i => i.level === 'near' && !/調べたものではない|限らない|意味ではない|（AAC）/.test(i.basis)));
console.log(ng ? `\n${ng}件 NG` : '\nぜんぶ OK'); process.exit(ng ? 1 : 0);
