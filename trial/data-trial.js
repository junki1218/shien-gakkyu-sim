// 体験版（登校〜1時間目の終わりまで）のデータ。正式版の data.js をそのまま使い、ちがう所だけをここで上書きする。
// 直すのは trial/ のこのファイル。game/src/ にあるのは tools/build-trial.py が置いた写し。
export * from './data.js';
import * as A from './data.js';

export const DAY_MINUTES = 85;                                   // 8:20〜9:45
export const TIMETABLE = A.TIMETABLE.filter(t => t.from < DAY_MINUTES);
export const EVENTS = A.EVENTS.filter(e => e.at < DAY_MINUTES);  // 正式版の1日14件のうち、1時間目までの4件
export const KOURYU = [];                                        // 交流学級は2時間目からなので無い

// 先生の体力：1日370分・14件ぶんの減り方を、85分・4件に合わせ直す
export const STAMINA_COST_RATE = 1.0;
export const STAMINA_PER_MIN = 0.12;

export const GRADE_D = { ...A.GRADE_D, label:'きびしい朝' };
export const WORDS = { ...A.WORDS, tired:'先生の体力がかなり減った。1時間目の終わりまで、なんとかもった。' };

// あそびかたは正式版の文面のまま、「1日」にかかわる所だけ言いかえる。
// 正式版の文が変わって見つからなくなったら、黙って古いことばを出さずに止まる（作るときの検査で分かる）
const drop = min => Math.round(A.CALM_DROP * min);
const SWAP = [
  ['「登校から帰りの会までの1日」', '「朝の登校から1時間目の終わりまで」'],
  [`1日（${A.DAY_MINUTES}分）で−${drop(A.DAY_MINUTES)}`, `1時間目の終わりまで（${DAY_MINUTES}分）で−${drop(DAY_MINUTES)}`],
  ['その日ずっと効きます', '終わりまでずっと効きます'],
  ['② 1日がはじまる', '② 登校がはじまる'],
  ['1日ぶんの体力は100しかありません', '体力は100しかありません'],
  ['帰りの会が終わると', '1時間目が終わると'],
];
export const TUTORIAL = JSON.parse(SWAP.reduce((t, [a, b]) => {
  if (!t.includes(a)) throw new Error('あそびかたに見つからない文: ' + a);
  return t.split(a).join(b);
}, JSON.stringify(A.TUTORIAL)));
