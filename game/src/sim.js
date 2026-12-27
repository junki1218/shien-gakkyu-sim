// ゲームの進行と、安心感・参加度・先生の体力の計算。
// 場面（支援学級／保育園）ごとの値は D で受け取る。何も渡さなければ支援学級（data.js）。
import * as SCHOOL from './data.js';

const clamp = v => Math.max(0, Math.min(100, v));

export function createSim(D = SCHOOL) {
  const { KIDS, SUPPORTS, EVENTS, TIMETABLE, DAY_MINUTES, PREP_POINTS, CLEAR_LINE,
         STAMINA_MAX, STAMINA_COST_RATE, START_HOUR, START_MIN,
         CALM_PER_MIN, BREAK_LINE, START_SPREAD, PANIC_LINE, AWAY_SHOCK, PANIC_SHOCK, BACK_LINE, BREAK_COOL, CALL_COOL, AWAY_RECALL,
         COOL_SEATS, COOL_MINS, COOL_SELF, COOL_SELF_MAX, COOL_LINE, COOL_CALM, COOL_ENGAGE, LATE_MULT,
         HARM_PER_MIN, YELLOW_BELOW, PINK_FROM, KOURYU, KOURYU_MIN_LEFT, PRETALK_EVENTS, LUNCH_HEAL,
         AWAY_EVENT, WITHDRAW_EVENT, PANIC_EVENT, CHECKIN_EVENT, COOL_EVENT, STAMINA_PER_MIN, GRADES, GRADE_D, WORDS: W,
         DRIFT_RATE, CALM_DROP, CLOCK_RATE, REQUESTS = [], REQUEST_LOSS = 0 } = D;
  const OUT_KIND = D.OUT_KIND ?? 'pe';       // 部屋の外にいる時間。部屋の支援は使えない
  const s = {
    phase: 'prep',          // prep | play | event | result
    clock: 0,               // 開始からの分
    speed: 1,               // 0=一時停止 1=ふつう 2=2倍速
    held: false,            // メニュー・あそびかたを開いているあいだ。「〇分かかる対応」の早送り中でも、時間を完全に止める
    skipTo: 0,              // 「〇分かかる対応」で早送りする先
    skipFrom: 0,            // その早送りが始まった時刻（「遅れた」印は、このあいだに時刻が来たできごとだけ）
    stamina: STAMINA_MAX,   // 先生の体力
    placed: [],
    // 始まりの安心感は、毎回少しずつ違う。
    // 同じ置き方をしても同じ時刻に同じ子が崩れるのでは、「その日の調子」が無いことになる。
    kids: KIDS.map(k => ({ id:k.id, name:k.name,
                           calm: clamp(k.calm + (Math.random() * 2 - 1) * START_SPREAD),
                           engage: k.engage,
                           traits:k.traits, hard:k.hard, mark:'',
                           quiet: !!k.quiet,            // 自分からは呼ばず、崩れない子（保育園の6人）
                           drain: k.drain ?? 1,         // 共通の下がりにかける倍率
                           fade: k.fade ?? 0,           // 参加度が1分に自然に下がる量（保育園だけ）
                           status:'',          // '' | away（離席）| withdraw（ふさぎ込み）| panic
                                               //    | cool（クールダウン中・時間つき）
                                               //    | parked（クールダウンで終わりまで）| out（別室）
                           coolUntil:0, coolAt:-99, brokeAt:-99, calledAt:-99, kouryu:false })),
    means: { t2:true, cooldown:false, quiet:true },  // パニックに使える手段。1回使うと二度と使えない
    queue: [],                            // 離席・パニックで割り込む対応
    notice: null,                         // 画面にそっと出す知らせ（ふさぎ込みなど）
    over: null,                           // ゲームオーバーになった子の名前
    fired: [],           // 出した台本のできごと（id）
    late: [],            // 早送りのあいだに時刻を過ぎた台本のできごと（id）
    log: [],
    missed: {},          // 置いていなかったために押せなかった支援の回数（ふりかえりで使う）
    leaveAt: {},         // 交流学級へ出る時刻が、できごとを閉じた時点で決まった子（KOURYU の after）
    ev: null,
  };

  const kid = id => s.kids.find(k => k.id === id);
  const support = id => SUPPORTS.find(x => x.id === id);
  const pointsLeft = () => PREP_POINTS - s.placed.reduce((a,id) => a + support(id).cost, 0);
  const has = id => s.placed.includes(id);
  // 保護者から申請のあった合理的配慮（data の REQUESTS）。ok＝用意した
  const requests = () => REQUESTS.map(r => ({ ...r, ok: has(r.id) }));
  const skipping = () => s.skipTo > s.clock;
  // クールダウンスペースは COOL_SEATS 人まで。パニックで終わりまで過ごす子も1席ぶん使う。
  const coolUsed = () => s.kids.filter(k => k.status === 'cool' || k.status === 'parked').length;
  const coolFree = () => has('cooldown') ? Math.max(0, COOL_SEATS - coolUsed()) : 0;
  // その選択肢を押せるか。支援を置いていない／クールダウンが満員なら押せない（画面には出る）
  const canPick = c => (!c.needs || has(c.needs)) && (!c.cool || coolFree() > 0);
  // その支援を、いまの時間割で使えるか（SUPPORTS の where）。体育館に持っていけるのは any だけ
  const usableNow = id => {
    const w = support(id)?.where ?? 'any', k2 = seg().kind;
    if (Array.isArray(w)) return w.includes(k2);
    return w === 'any' || (w === 'class' ? k2 !== OUT_KIND : k2 === 'study' || k2 === 'craft');
  };

  function toggle(id) {
    if (s.phase !== 'prep') return;
    const i = s.placed.indexOf(id);
    if (i >= 0) s.placed.splice(i,1);
    else if (support(id).cost <= pointsLeft()) s.placed.push(id);
  }

  const fitCount = k => s.placed.filter(id => support(id).tags.some(t => k.traits.includes(t))).length;
  const segAt = t => TIMETABLE.find(x => t >= x.from && t < x.to) || TIMETABLE[TIMETABLE.length-1];
  const seg = () => segAt(s.clock);

  // 交流学級（KOURYU）。窓の時間に入ったら出ていき、終わりの時刻に戻る。崩れている最中は落ち着いてから出る
  const kouryuFrom = r => s.leaveAt[r.who] ?? r.from;
  function updateKouryu() {
    for (const r of KOURYU) {
      const k = kid(r.who); if (!k) continue;
      if (s.clock < kouryuFrom(r) || s.clock >= r.to) k.kouryu = false;
      else if (!k.kouryu && k.status === '' && r.to - s.clock >= KOURYU_MIN_LEFT) { k.kouryu = true; k.mark = markOf(k); }
    }
  }
  // 2人のできごとで、その子が教室の席にいるか。ふさぎ込んでいる子は席にいる。
  // 交流学級の子はここまで来ない（awayFromRoom で先に「出さない」と決まる）
  // WAIT_PLACE（保育園）：できごとを起こすのが2人だけなので、1人のできごとも、その子が落ち着いているときだけ出す
  const inPlace = k => !!k && !['away','panic','parked','out','cool'].includes(k.status) && !(D.WAIT_PLACE && k.status);
  // 台本のできごとの子が、そのできごとの時刻（at）に交流学級へ行っている予定だったか。いま行っている子も含む。
  // 出すのが遅れて戻ったあとになった／落ち着くのを待って出るのが遅れた、でも、予定の時刻で決める
  const awayFromRoom = e => [].concat(e.who).some(id => {
    if (kid(id)?.kouryu) return true;
    const r = KOURYU.find(x => x.who === id);
    return !!r && e.at >= kouryuFrom(r) && e.at < r.to;
  });

  function timeLabel() {
    const total = START_HOUR*60 + START_MIN + Math.floor(s.clock);
    return `${Math.floor(total/60)}:${String(total%60).padStart(2,'0')}`;
  }

  // 先生の体力が切れてくると、同じ対応でも効きが悪くなる
  const tired = () => s.stamina >= 35 ? 1 : s.stamina >= 18 ? 0.75 : 0.55;

  // 安心感は、だれでも 1分に CALM_PER_MIN（data.js）ずつ下がる。
  // 支援が減らすのは「その時間ならではの負担」のほうで、この共通の下がりは消せない。
  // 上げられるのは、できごとへの対応と、クールダウンでの休けいだけ。

  // ---- 毎フレームの変化（dt = ゲーム内の分）----
  function drift(dt) {
    const k2 = seg().kind;
    s.stamina = Math.max(0, s.stamina - STAMINA_PER_MIN * dt);
    for (const k of s.kids) {
      // 教室の外（別室）と、終わりまでクールダウンにいる子は、授業の流れの外にいる
      if (k.status === 'out') { k.calm = clamp(k.calm + 0.6 * dt); k.engage = 0; k.mark = markOf(k); continue; }
      if (k.kouryu) { k.mark = markOf(k); continue; }    // 交流学級：交流学級の担任が見ている。数値は止める
      // クールダウン中：落ち着いていくが、授業から離れるので参加度は落ちつづける
      if (k.status === 'cool' || k.status === 'parked') {
        k.calm = clamp(k.calm + COOL_CALM * dt);
        // タイムタイマーは「ここまで休もう」と決めて送ったときだけ効く。自分で逃げた子には誰も合わせていない
        const slow = has('timetimer') && !k.coolSelf ? 0.55 : 1;
        k.engage = clamp(k.engage - COOL_ENGAGE * slow * dt);
        if (k.status === 'cool' && s.clock >= k.coolUntil) { k.status = ''; k.coolUntil = 0; }
        k.mark = markOf(k); continue;
      }
      let dc = -CALM_PER_MIN * k.drain * (k.quiet && k.calm < D.QUIET_LOW ? D.QUIET_SLOW : 1), de = -k.fade;          // だれでも、1分に CALM_PER_MIN ずつ下がる

      if (D.SEG_LOAD) {                        // 時間ごとの負担を、表（data 側）から読む
        const L = D.SEG_LOAD[k2] ?? {};
        dc += L.calm ?? 0; de += L.engage ?? 0;
        if (k.quiet) { dc += L.quietCalm ?? 0; de += L.quietEngage ?? 0; }
        for (const x of L.loads ?? []) {
          if (!k.traits.includes(x.trait)) continue;
          const ok = x.by.some(id => has(id) && usableNow(id));
          dc += ok ? x.yes : x.no;
          if (!ok) de += x.engage ?? 0;
        }
      } else if (k2 === 'arrive') {
        if (k.traits.includes('crowd') || k.traits.includes('sound'))
          dc -= has('cooldown') || has('seat') ? 0.04 : 0.20;      // 玄関と廊下の混雑
        // 「次に何をするか」と「いつ終わるか」は別の分からなさ。カードも1枚1役にしてある
        if (k.traits.includes('change'))
          dc -= has('schedule') ? 0.03 : 0.15;                     // 次が分からない
        if (k.traits.includes('transition'))
          dc -= has('timetimer') ? 0.03 : 0.15;                    // 終わりが分からない
      } else if (k2 === 'kai') {
        de += 0.02;
        if (k.traits.includes('change')) dc -= has('schedule') ? 0.04 : 0.19;
        if (k.traits.includes('crowd'))  dc -= has('seat') ? 0.03 : 0.11;
      } else if (k2 === 'study') {
        de -= 0.15;                                          // 席に座り続ける負荷
        if (k.traits.includes('difficult')) {
          de -= has('taskbox') ? 0.04 : 0.28;
          dc -= has('taskbox') ? 0.03 : 0.20;
        }
        if (k.traits.includes('sound'))     dc -= has('earmuff') || has('seat') ? 0.04 : 0.19;
      }
      // 給食：席にいる子は、安心感も参加度も少しずつ戻る（崩れている子は戻らない）
      if (!D.SEG_LOAD && k2 === 'lunch' && !k.status) { dc += LUNCH_HEAL; de += LUNCH_HEAL; }

      // 合った支援は、上の「その時間ならではの負担」を小さくする（共通の下がりは だれでも同じ）
      // 支援は置いた場所でしか効かない（where。体育館に教室の支援は無い）
      const here = s.placed.filter(usableNow);
      const fitHere = here.filter(id => support(id).tags.some(t => k.traits.includes(t)));
      de += fitHere.length * 0.035;                          // 参加度のほうは、支援で上向きになる
      // 合った支援は、置いてあるだけで安心感をゆっくり戻す（heal は data.js のカードごとの値）。
      // 声をかけ続けなくても持ちこたえられるのは、ここが効いているから。
      dc += fitHere.reduce((a, id) => a + (support(id).heal ?? 0), 0);
      dc -= here.filter(id => support(id).harm?.includes(k.id)).length * HARM_PER_MIN;

      dc *= DRIFT_RATE; de *= DRIFT_RATE;                    // 時間でゆれる量は、まとめてここでゆるめる
      k.calm   = clamp(k.calm + dc*dt);
      k.engage = clamp(k.engage + (k.status === 'withdraw' ? Math.min(de, 0) : de) * dt);
      if (k.status && k.status !== 'panic' && k.calm >= BACK_LINE) k.status = '';   // 戻ってこられた
      // つらくなったら、声をかけなくても自分でクールダウンへ行く。席が空いていれば。
      // ただし自力で行けるのは COOL_SELF_MAX 回まで。
      // それを超えたら、先生が気づいて送らないかぎり教室で踏みとどまることになる。
      if (!k.status && !k.quiet && k.calm < COOL_LINE && (k.coolSelfCount ?? 0) < COOL_SELF_MAX && usableNow('cooldown')
          && s.clock - k.coolAt >= COOL_SELF * 2 && sendCool(k, COOL_SELF, true))
        k.coolSelfCount = (k.coolSelfCount ?? 0) + 1;
      k.mark = markOf(k);
    }
    escalate();
  }

  // ---- 崩れの段階 ----
  // 安心感が BREAK_LINE を切る → その子の崩れ方（離席／ふさぎ込み）。
  // 離席している子が PANIC_LINE を切る → パニック。手段が尽きていればゲームオーバー。
  const story = (t, name) => t.replace(/\{name\}/g, name);
  // 2人のできごとは {name1}・{name2}。1人のできごとの {name} も、台本から来たものはここで名前にする
  const names = (t, ids) => t == null ? t
    : ids.reduce((a, id, i) => a.split(`{name${i + 1}}`).join(kid(id).name), t.replace(/\{name\}/g, kid(ids[0]).name));
  // self=true は、先生が気づく前にその子が自分で逃げたとき。
  // 「ここまで休もう」と約束できていないので、タイマーの助けは届かない。
  function sendCool(k, min, self = false) {
    if (coolFree() <= 0) return false;                 // 定員 COOL_SEATS 人。あふれたら送れない
    k.status = 'cool'; k.coolUntil = s.clock + min; k.coolAt = s.clock;
    k.coolSelf = self; k.mark = markOf(k);
    return true;
  }
  const meansLeft = () => ['t2','cooldown','quiet']
                     .filter(m => s.means[m] && (m !== 'cooldown' || coolFree() > 0));

  // 一度対応したのに、まだ席に戻れていない子のところへ行くとき。対応の中身は最初と同じ。
  const AWAY_AGAIN = { ...AWAY_EVENT, ...D.AWAY_AGAIN_TEXT };

  // 子どもごとの話しかけ（C-*）。5 たいいく では体育館の版（gym）を出す。どちらも無ければ共通の CHECKIN_EVENT
  function pretalk(id) {
    const p = PRETALK_EVENTS.find(x => x.who === id);
    if (!p) return CHECKIN_EVENT;
    return seg().kind === OUT_KIND && p.gym ? { ...p, text: p.gym.text ?? p.text, choices: p.gym.choices ?? p.choices } : p;
  }

  function makeEvent(tpl, k, choices) {
    const kind = tpl === PANIC_EVENT ? 'panic' : (tpl === AWAY_EVENT || tpl === AWAY_AGAIN) ? 'away'
               : tpl === WITHDRAW_EVENT ? 'withdraw' : 'checkin';
    const list = choices ?? tpl.choices;          // 定員ぎれの選択肢を落とすのは fire() の仕事
    return { id:tpl.id, who:k.id, kind, title:tpl.title,
             text: story(tpl.text, k.name),
             choices: list.map(c => ({ ...c, res: story(c.res, k.name) })) };
  }

  function escalate() {
    let again = true, guard = 0;
    while (again && guard++ < 24) {
      again = false;
      for (const k of s.kids) {
        if (k.status === 'out' || k.status === 'parked' || k.status === 'panic' || k.kouryu) continue;

        if (k.status === 'away' && k.calm < PANIC_LINE) {        // 離席 → パニック
          k.status = 'panic'; k.engage = 0; k.mark = markOf(k);
          for (const o of s.kids)
            if (o.id !== k.id && o.status !== 'out' && o.status !== 'parked' && !o.kouryu)
              o.calm = clamp(o.calm - PANIC_SHOCK);
          const left = meansLeft();
          if (!left.length) { s.over = k.name; finish(); return; }   // 打つ手がない
          s.queue.unshift(makeEvent(PANIC_EVENT, k,
            PANIC_EVENT.choices.filter(c => left.includes(c.means))));
          again = true; continue;
        }

        if (k.status !== '' || k.quiet) continue;
        if (k.calm >= BREAK_LINE) continue;
        if (s.clock - k.brokeAt < BREAK_COOL) continue;
        k.brokeAt = s.clock;

        if (k.hard === 'away') {                                  // 離席：教室ぜんたいに広がる
          k.status = 'away'; k.mark = markOf(k);
          for (const o of s.kids)
            if (o.status !== 'out' && o.status !== 'parked' && !o.kouryu) o.calm = clamp(o.calm - AWAY_SHOCK);
          s.queue.push(makeEvent(AWAY_EVENT, k));
          again = true;
        } else {                                                  // ふさぎ込み：本人だけが沈む
          k.status = 'withdraw'; k.engage = 0;
          s.notice = { at:s.clock, kind:'withdraw', who:k.id,
                       text: W.notice(k.name) };
        }
        k.mark = markOf(k);
      }
    }
  }

  // こちらから子どものところへ行く（右パネルの名前を押す）。
  // ふさぎ込んでいる子には専用の対応、崩れていない子には「事前の話しかけ」（その子の C-*）。
  // 事前の話しかけができるのは、黄色の枠（安心感 YELLOW_BELOW 未満）の子だけ（感想⑤）。
  // 待っているだけでは安心感の下がりに追いつかないので、これが攻めの手になる。
  // 離席している子は、ドアの前に立ったまま待っている。そこへ行けないと、パニックまで見ているしかない
  // （2026-12-07 に報告された「対応できずに詰む」の正体）。だから離席の子には、間をあけずに何度でも行ける。
  // 体力が尽きかけていても、出ていこうとする子のところへは行く。
  const canCall = k => {
    if (!k || s.phase !== 'play' || skipping() || k.kouryu) return false;
    if (['out','parked','panic'].includes(k.status)) return false;
    if (k.status === 'away') return s.clock - k.calledAt >= AWAY_RECALL;
    if (k.status === '' && k.calm >= YELLOW_BELOW) return false;   // まだ落ち着いている子には、話しかけない
    return s.clock - k.calledAt >= CALL_COOL && s.stamina >= 3;
  };
  function callable(id) { return canCall(kid(id)); }
  function callOn(id) {
    const k = kid(id);
    if (!canCall(k)) return false;
    const tpl = k.status === 'withdraw' ? WITHDRAW_EVENT
              : k.status === 'away'     ? AWAY_AGAIN
              : k.status === 'cool'     ? COOL_EVENT : pretalk(k.id);
    if (!fire(makeEvent(tpl, k))) return false;
    k.calledAt = s.clock;
    return true;
  }

  function markOf(k) {
    if (k.status === 'panic')    return 'panic';
    if (k.status === 'out')      return 'out';
    if (k.status === 'cool')     return 'rest';
    if (k.status === 'parked')   return 'rest';
    if (k.status === 'away')     return 'away';
    if (k.status === 'withdraw') return 'down';
    if (k.kouryu)                return 'kouryu';
    if (k.calm < YELLOW_BELOW) return 'yellow';     // 名前の札を黄色の枠で囲む
    if (k.calm >= PINK_FROM)   return 'pink';
    return '';
  }

  // 別室へ出した子と、終わりまでクールダウンにいる子は、教室の平均には入れない。
  // その子の 0 が全体を引きずると「出したほうが悪化する」という逆のことを教えてしまう。
  const inRoom = () => {
    const r = s.kids.filter(k => !['out','parked'].includes(k.status) && !k.kouryu);
    return r.length ? r : s.kids;
  };
  const avg = key => { const r = inRoom(); return Math.round(r.reduce((a,k) => a + k[key], 0) / r.length); };

  // ---- 進行 ----
  function tick(realDt) {
    if (s.phase !== 'play' || s.held) return;
    if (s.speed === 0 && !skipping()) return;
    const rate = skipping() ? CLOCK_RATE.skip : s.speed === 2 ? CLOCK_RATE.fast : CLOCK_RATE.normal;
    const wasSkipping = skipping();
    let dt = realDt * rate;
    if (wasSkipping) dt = Math.min(dt, s.skipTo - s.clock);
    const before = s.clock;
    s.clock = Math.min(DAY_MINUTES, s.clock + dt);
    updateKouryu();
    // 他の子に対応していたあいだ（この早送りのあいだ）に時刻が来たできごとは、出すときに「遅れた」印を付ける。
    // 2人がそろわずに待っていた、早送りより前からのできごとには付けない
    if (wasSkipping)
      for (const e of EVENTS)
        if (!s.fired.includes(e.id) && !s.late.includes(e.id) && e.at > s.skipFrom && e.at < s.clock) s.late.push(e.id);
    drift(s.clock - before);                                      // 1日の終わりで止めたぶんは進めない
    if (s.phase !== 'play') return;                               // escalate でゲームオーバーになった
    if (skipping()) return;                                       // 早送り中はイベントを出さない
    while (s.queue.length) {                                      // 離席・パニックが先
      const e = s.queue.shift();
      const who = kid(e.who);
      // 積んでから出すまでの間に、その子の様子が変わっていることがある。
      // もう離席していない子の「離席しました」を出さない。
      if (['out','parked'].includes(who.status)) continue;
      if (e.kind === 'away'     && who.status !== 'away')     continue;
      if (e.kind === 'withdraw' && who.status !== 'withdraw') continue;
      if (e.kind === 'panic') {
        // 同時に2人がパニックになると、ここへ来るまでに手段が尽きていることがある。
        // 積んだときではなく、出すときに数え直す。
        const left = meansLeft();
        if (!left.length) { s.over = who.name; finish(); return; }
        e.choices = e.choices.filter(c => left.includes(c.means));
      }
      if (fire(e)) return;
    }
    for (const due of EVENTS) {
      if (s.fired.includes(due.id) || s.clock < due.at) continue;
      // 前提の支援を置いていない（requires）／交流学級に行っている子のできごとは、出さずに出したことにする
      if (due.requires && !has(due.requires)) { s.fired.push(due.id); continue; }
      if (awayFromRoom(due)) { s.fired.push(due.id); continue; }
      // 2人のできごとは、その時間が終わったら（そろっていても）あきらめる。
      // 時間内でも、2人とも教室の席にいるときだけ出す。そろうまで待つ
      if (Array.isArray(due.who)) {
        if (s.clock >= segAt(due.at).to) { s.fired.push(due.id); continue; }
        if (due.who.some(id => !inPlace(kid(id)))) continue;
      }
      if (D.WAIT_PLACE && !Array.isArray(due.who)) {
        if (s.clock >= segAt(due.at).to) { s.fired.push(due.id); continue; }
        if (!inPlace(kid(due.who))) continue;
      }
      s.fired.push(due.id);
      if (fire(s.late.includes(due.id) ? { ...due, late:true } : due)) return;
      break;
    }
    if (s.clock >= DAY_MINUTES) finish();
  }

  // できごとを画面に出す唯一の口。置いていない／満員のクールダウンをすすめる選択肢は、
  // ここで必ず落とす（台本のできごとも、その場で生まれたできごとも同じ道を通す）。
  function fire(e) {
    // 置いていない支援・満員のクールダウンをすすめる選択肢も、画面には出す（押せないだけ）。
    // 「これがあれば選べたのに」を見せるため。押せる手が1つも無いできごとは出さない。
    // ただし「支援は置いてあるが、使い方がよくない手」（bad で needs 付き）は、置いていない回には出さない（S-24）。
    // 押せないだけの手と違って「これがあれば」にならないため。choose(idx) の添字がずれないよう、出す前に絞る
    // 台本ではないできごと（見に行く・離席など）は、いまの時間割で使えない支援の手も出さない（I-01。パニックの手段は別）
    const scripted = e.at != null;
    const choices = e.choices.filter(c => !(c.kind === 'bad' && c.needs && !has(c.needs))
                                       && (scripted || e.kind === 'panic' || !c.needs || usableNow(c.needs)));
    if (!choices.some(canPick)) return false;
    // who は1人でも2人でも whos に並べる。who は1人目（顔とスポットの中心）
    const whos = [].concat(e.who);
    const nm = t => names(t, whos);
    s.ev = { event:{ ...e, who: whos[0], whos, title: nm(e.title), text: nm(e.text),
                     choices: choices.map(c => ({ ...c, text: nm(c.text), res: nm(c.res) })) },
             choice:null, stage:'ask' };
    s.phase = 'event';
    return true;
  }

  function choose(idx) {
    if (s.phase !== 'event' || s.ev.stage !== 'ask') return;
    const e = s.ev.event, c = e.choices[idx];
    if (!c || !canPick(c)) return;                       // 押せない選択肢は選ばせない
    // 「クールダウンで休ませる」は、何分いてもらうかを次の段で決める
    if (c.cool) { s.ev.pick = c; s.ev.mins = COOL_MINS.slice(); s.ev.stage = 'mins'; return; }
    apply(e, c, 0);
  }

  // 休ませる時間（5／10／15分）を決める。早送りはしない——休むのは子どもで、先生は授業を続ける。
  function chooseMins(min) {
    if (s.phase !== 'event' || s.ev.stage !== 'mins') return;
    apply(s.ev.event, s.ev.pick, min);
  }

  function apply(e, c, min) {
    const f = tired();
    // 置いていなかった支援を数える（同じできごとで同じ支援は1回）
    // bad の手は fire() で落としてあるので、ここの kind !== 'bad' は念のための二重の守り
    for (const id of new Set(e.choices.filter(x => x.needs && !has(x.needs) && x.kind !== 'bad').map(x => x.needs)))
      s.missed[id] = (s.missed[id] ?? 0) + 1;
    const target = kid(e.who);
    // 2人のできごと：eff が { sou:{calm,engage}, haruto:{…} } なら子ごと。{calm,engage} なら2人とも同じ。
    // 子ごとの形で名前の無い子は、そのできごとの当事者でも まわりの子と同じ扱い（その手が1人に向いた手のとき）
    const whos = e.whos ?? [e.who];
    // 1人のできごとでも、当事者でない子の名前があれば、その子にだけ別に効く（N8 のタイマーが鳴ってメイがつらくなる）。
    // その子が教室にいなければ効かない
    const flat = c.eff.calm !== undefined || c.eff.engage !== undefined;
    const effOf = id => flat ? c.eff : c.eff[id] ?? null;
    const extra = flat ? [] : Object.keys(c.eff).filter(id => !whos.includes(id) && kid(id)
                                                         && !['out','parked'].includes(kid(id).status) && !kid(id).kouryu);
    const deltas = [];
    for (const id of [...whos, ...extra]) {
      const ef = effOf(id); if (!ef) continue;
      let dc = (ef.calm ?? 0) * ((ef.calm ?? 0) > 0 ? f : 1);
      if (e.late && dc < 0) dc *= LATE_MULT;   // 対応が遅れたぶん、下がりが大きい
      const de = (ef.engage ?? 0) * ((ef.engage ?? 0) > 0 ? f : 1);
      const k = kid(id);
      k.calm = clamp(k.calm + dc); k.engage = clamp(k.engage + de);
      deltas.push({ id, name:k.name, dc, de });
    }
    const hit = new Set(deltas.map(d => d.id));
    const dc = deltas[0]?.dc ?? 0, de = deltas[0]?.de ?? 0;
    for (const k of s.kids) {                  // まわりの子への波及は本人より小さい
      if (!hit.has(k.id) && !['out','parked'].includes(k.status) && !k.kouryu) {
        k.calm   = clamp(k.calm   + (c.cls?.calm   ?? 0) * 0.6 * (c.cls?.calm   > 0 ? f : 1));
        k.engage = clamp(k.engage + (c.cls?.engage ?? 0) * 0.6 * (c.cls?.engage > 0 ? f : 1));
      }
      k.mark = markOf(k);
    }
    if (c.means) {                             // パニックの手段は1回きり
      s.means[c.means] = false;
      target.coolUntil = 0; target.engage = 0;
      if (c.means === 'quiet') {
        // まわりを動かす手。その子は教室に残り、落ち着いたところから続けられる。
        target.status = ''; target.brokeAt = s.clock;
      } else {
        target.status = c.means === 't2' ? 'out' : 'parked';
      }
    } else if (c.cool) {                       // クールダウンスペースへ送る
      sendCool(target, min);
    } else if (c.back) {                       // 休みを切り上げて席に戻す（2人のできごとなら、戻る必要のある子みんな）
      for (const id of whos) {
        const k = kid(id);
        if (['cool','away','withdraw'].includes(k.status)) { k.status = ''; k.coolUntil = 0; k.coolAt = s.clock; }
      }
    } else {
      for (const id of whos) {                 // 席に戻れた／顔を上げた
        const k = kid(id);
        if ((k.status === 'away' || k.status === 'withdraw') && k.calm >= BACK_LINE) k.status = '';
      }
    }
    if (e.kind === 'away') target.calledAt = s.clock;
    for (const k of s.kids) k.mark = markOf(k);
    const cost = ((c.st ?? 5) + (c.min ?? 0) * 0.8) * STAMINA_COST_RATE;
    s.stamina = Math.max(0, s.stamina - cost);
    const res = c.res.replace(/\{min\}/g, String(min))
              + (e.late && deltas.some(d => d.dc < 0) ? '\n（対応が遅れたぶん、下がりが大きかった）' : '');
    s.log.push({ at:timeLabel(), title:e.title, who:whos.map(id => kid(id).name).join('・'),
                 text: c.cool ? `${c.text}（${min}分）` : c.text,
                 kind:c.kind, min:c.min ?? 0,
                 cool: !!c.cool, mins: c.cool ? min : 0,
                 dc:Math.round(dc), de:Math.round(de), st:Math.round(cost),
                 deltas: deltas.map(d => ({ id:d.id, who:d.name, dc:Math.round(d.dc), de:Math.round(d.de) })) });
    s.ev.choice = { ...c, res, dc, de, deltas, cost:Math.round(cost), mins:min };
    s.ev.stage = 'res';
  }

  // 「〇分かかる対応」を選んだら、その分だけ時計を早送りする
  function resume() {
    const c = s.ev?.choice;
    // 交流学級へ出るきっかけのできごと（KOURYU の after）を閉じた。出るのは今（leave があれば その分あと）
    for (const r of KOURYU)
      if (r.after && r.after === s.ev?.event.id) s.leaveAt[r.who] = s.clock + (c?.leave ?? 0);
    if (c?.min) { s.skipFrom = s.clock; s.skipTo = Math.min(DAY_MINUTES, s.clock + c.min); }
    s.ev = null;
    if (s.clock >= DAY_MINUTES) finish();
    // 一時停止していた人は、対応が終わっても止まったままでいたい。勝手に動かさない。
    else s.phase = 'play';
  }

  function finish() { s.phase = 'result'; s.speed = 0; s.skipTo = 0; }
  function start()  { s.phase = 'play'; s.speed = 1; s.means.cooldown = has('cooldown'); }

  function result() {
    const calm = avg('calm'), engage = avg('engage'), st = Math.round(s.stamina);
    // 申請のあった配慮を用意しなかったぶんの減点。教室のようす（calm・engage）はそのまま返し、ランクだけを引いた数で決める
    const asked = requests(), loss = asked.filter(r => !r.ok).length * REQUEST_LOSS;
    const cleared = !s.over && calm - loss >= CLEAR_LINE && engage - loss >= CLEAR_LINE;
    // ランク：安心感・参加度の両方が線以上の、いちばん上のもの。届かない日とゲームオーバーは D
    const rankAt = cut => s.over ? null : GRADES.find(x => calm - cut >= x.line && engage - cut >= x.line);
    const hit = rankAt(loss);
    const grade = hit ? hit.g : GRADE_D.g;
    const room = rankAt(0)?.g ?? GRADE_D.g;      // 減点の前のランク（劇のおわりの一言など、教室で実際に起きたことを書くときに使う）
    const rank = hit ? hit.label : s.over ? GRADE_D.over : GRADE_D.label;
    const note = s.over
                 ? W.over(s.over)
               : st < 20 ? '先生の体力が残っていない。この日のやり方は明日は続かない。'
               : st < 40 ? W.tired
               : '先生の体力にも余裕が残った。';
    const t = { prevent:0, onsite:0, bad:0 };
    for (const l of s.log) t[l.kind]++;
    return { calm, engage, stamina:st, cleared, grade, room, rank, note, tally:t, asked, loss,
             line:CLEAR_LINE, over:s.over, hints:hints(calm, engage, st, t, cleared, asked, loss) };
  }

  // ---- ふりかえりの「なぜ」----
  // 点だけ返しても次に何を変えればいいか分からないので、その日の記録から理由を読む。
  // 当てはまったものだけを、効いた順に並べる。
  function hints(calm, engage, st, t, cleared, asked, loss) {
    const h = [];
    if (loss)
      h.push(`保護者から申請のあった${asked.filter(r => !r.ok).map(r => `「${support(r.id).name}」（${kid(r.who).name}さん）`).join('と')}を用意しないまま、1時間目を終えた（−${loss}点）。` +
             `本人・保護者と話し合って、用意すると決めていた合理的配慮だった。負担が重すぎて用意できないと分かったときは、理由を伝えて、ほかの方法をもう一度話し合う。`);
    const uncovered = s.kids.filter(k => !k.quiet && fitCount(k) === 0);
    const coolMin = s.log.filter(l => l.cool).reduce((a, l) => a + (l.mins ?? 0), 0);

    const missed = Object.entries(s.missed).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 2);
    if (missed.length)
      h.push(missed.map(([id, n]) => `「${support(id).name}」があれば選べた対応が${n}回`).join('、') +
             `、目の前にあった。先に置いてあれば、体力の減りが小さい手で受けられた。`);
    if (uncovered.length)
      h.push(`${uncovered.map(k => k.name + 'さん').join('・')}には、合う支援が1枚も置かれていなかった。` +
             `支援カードは「その子の苦手」と重なったときだけ効く。`);
    if (t.bad >= 2)
      h.push(`その子に届かない対応を${t.bad}回えらんだ。安心感はそこで大きく落ちている。`);
    if (st < 40) {
      // 体力は時間だけでも減る（STAMINA_PER_MIN）。どこで減ったかを分けて書く（「見に行きすぎ」と決めつけない）
      const byTime = Math.round(STAMINA_PER_MIN * Math.min(s.clock, DAY_MINUTES));
      const byAct  = Math.max(0, STAMINA_MAX - st - byTime);
      h.push(`体力が${st}まで減った（時間で−${byTime}、対応で−${byAct}）。` +
             (byAct > byTime ? `見に行く・その場で対応する回数が多かった。` : ``) +
             `体力が35を切ると、同じ対応でも効きが落ちる。先に備えるほうが体力は減らない。`);
    }
    if (engage < CLEAR_LINE && coolMin >= 25)
      h.push(W.coolHint(coolMin));
    const waiting = s.kids.filter(k => k.quiet && k.calm < YELLOW_BELOW);      // 呼ばないまま待っていた子（保育園）
    if (waiting.length)
      h.push(W.quietHint(waiting.map(k => k.name + 'さん').join('・'), waiting.length));
    if (calm < CLEAR_LINE && t.prevent + t.onsite <= 3)
      h.push(`できごとに対応した回数が少ない。安心感は1分に${CALM_DROP}ずつ下がるので、` +
             `何もしなければ1時間目の終わりまで（${DAY_MINUTES}分）で−${Math.round(CALM_DROP * DAY_MINUTES)}になる。`);
    if (!h.length && cleared)
      h.push(`準備と、その場の対応と、先生の体力の3つが釣り合っていた。`);
    return h;
  }

  return { D, s, kid, support, SUPPORTS, KIDS, EVENTS, TIMETABLE,
           toggle, pointsLeft, has, requests, seg, segAt, timeLabel, skipping,
           avg, tick, choose, chooseMins, resume, start, finish, result, fitCount,
           callOn, callable, coolFree, coolUsed, canPick };
}
