// 保護者との面談の進行と採点（画面は持たない。画面は mendan.js、台本は data-mendan.js）。
//
// 使い方
//   const t = createTalk(NAO);
//   t.scene()        いまの場面 { no, total, id, title, lines, choices }
//   t.pick(choice)   返し方をえらぶ → { say, reply, heart, trust, agree, trap, repair, over }
//                    trust・agree は実際に動いた数（0〜100 の外へは出ない）。repair があれば、次はその中からえらぶ
//   t.next()         次の場面へ。終わりなら false
//   t.result()       { rank, name, comment, ending, trust, agree, low, memo, picks, over }
import { RANKS } from './data-mendan.js';

const clamp = n => Math.max(0, Math.min(100, n));

export function rankOf(trust, agree) {
  const low = Math.min(trust, agree);
  return RANKS.find(r => low >= r.min);
}

export function createTalk(C, { rand = Math.random } = {}) {
  const s = { trust:C.trust0, agree:0, at:0, memo:{}, last:null, picks:[], over:false, repairing:null };
  const val = x => (typeof x === 'function' ? x(s) : x);
  const mix = list => {                       // よい返し方の場所を、毎回かえる
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const show = list => mix(list).map(c => ({ kind:c.kind, say:val(c.say), raw:c }));

  let now = null;
  function scene() {
    if (now?.at === s.at) return now.view;
    const sc = C.scenes[s.at];
    now = { at:s.at, view:{ no:s.at + 1, total:C.scenes.length, id:sc.id, title:sc.title, lines:val(sc.lines), choices:show(sc.choices) } };
    return now.view;
  }

  function pick(choice) {
    const c = choice.raw, sc = C.scenes[s.at], t0 = s.trust, a0 = s.agree;
    s.trust = clamp(s.trust + c.trust); s.agree = clamp(s.agree + c.agree);
    Object.assign(s.memo, val(c.memo) ?? {});
    if (s.repairing) {
      s.repairing.fix = { kind:c.kind, say:choice.say, heart:c.heart };
      s.last.poor = c.kind === 'poor';
      s.repairing = null;
    } else {
      const best = sc.choices.find(x => x.kind === 'good');
      s.picks.push({ id:sc.id, title:sc.title, trap:!!sc.trap, kind:c.kind, say:choice.say, heart:c.heart, why:c.why, src:sc.src ?? [],
        best: c.kind === 'good' ? null : { say:val(best.say), why:best.why }, fix:null });
      s.last = { id:sc.id, kind:c.kind, poor:false };
      if (c.repair && s.trust > 0) s.repairing = s.picks.at(-1);
    }
    if (s.trust <= 0) s.over = true;           // 信頼がなくなったら、面談は後日に持ちこし
    return { kind:c.kind, say:choice.say, reply:val(c.reply), heart:c.heart,
      trust:s.trust - t0, agree:s.agree - a0, trap:!!sc.trap, repair:s.repairing ? show(c.repair) : null, over:s.over };
  }

  function next() {
    if (s.over || s.repairing || s.at >= C.scenes.length - 1) return false;
    s.at++; return true;
  }

  function result() {
    const r = s.over ? RANKS.at(-1) : rankOf(s.trust, s.agree), key = s.over ? 'over' : r.rank;
    return { rank:r.rank, name:r.name, comment:C.comment[key], ending:C.ending[key], over:s.over,
      trust:s.trust, agree:s.agree, low:Math.min(s.trust, s.agree), picks:s.picks,
      memo:C.memo.map(m => ({ key:m.key, label:m.label, text:s.memo[m.key] ?? null })) };
  }

  return { s, scene, pick, next, result };
}
