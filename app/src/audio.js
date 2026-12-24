// BGMと効果音。BGMは assets/bgm/ の mp3（音楽生成AIで作った曲）、効果音は Web Audio API で合成する。
// BGMは5つ：title（タイトル〜準備）/ normal / fast（早送り）/ event（できごと）/ crisis（離席・パニック）。
// どれを鳴らすかは main.js の audioMode() が毎フレーム決める。ここは切り替えとフェードだけを持つ。

const MIDI = m => 440 * Math.pow(2, (m - 69) / 12);

const BGM = ['title', 'normal', 'fast', 'event', 'crisis'];
const BGM_VOL = 0.55;          // 効果音（seG 0.7）より一段下げる。曲側は -20 LUFS にそろえてある
const FADE = 0.6;              // 曲の切り替えにかける秒数

export function createAudio() {
  let ctx = null, master = null, musicG = null, seG = null;
  let mode = 'off', enabled = true;
  const tracks = {};           // name → { el, g, ok }。ok＝再生の許可が取れた

  // 利用者の操作（タップ・クリック・キー）のたびに呼ばれる。
  // スマホのブラウザは「操作の瞬間に一度再生した音」しか、あとから鳴らさせない（iPhone は曲ごとに）。
  // 指が触れた瞬間（pointerdown）は操作と認められないことがあるので、何度呼ばれてもよい作りにして、
  // 許可が取れていないものを毎回取り直す。
  function init() {
    if (ctx) { if (ctx.state !== 'running') ctx.resume(); unlock(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = enabled ? 0.9 : 0; master.connect(ctx.destination);
    musicG = ctx.createGain(); musicG.gain.value = BGM_VOL; musicG.connect(master);
    seG    = ctx.createGain(); seG.gain.value    = 0.7; seG.connect(master);
    unlock();
    // 画面を離れたら止め、戻ったら続きから（スマホで裏に回したときに鳴り続けないように）
    document.addEventListener('visibilitychange', () => {
      const t = tracks[mode]; if (!t) return;
      if (document.hidden) t.el.pause(); else t.el.play().catch(() => {});
    });
  }

  // ---- 音のもと ----
  function tone(at, freq, dur, { type='triangle', gain=.18, cut=2600, out=null, detune=0 } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = type; o.frequency.value = freq; o.detune.value = detune;
    f.type = 'lowpass'; f.frequency.value = cut;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(f); f.connect(g); g.connect(out || musicG);
    o.start(at); o.stop(at + dur + 0.05);
  }
  function noise(at, dur, gain = .09, cut = 7000, out = null) {
    const n = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random()*2-1) * (1 - i/n);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = cut;
    const g = ctx.createGain(); g.gain.value = gain;
    src.connect(f); f.connect(g); g.connect(out || seG); src.start(at);
  }

  // ---- BGM ----
  function track(name) {
    if (tracks[name]) return tracks[name];
    const el = new Audio(`assets/bgm/${name}.mp3`);
    el.loop = true; el.preload = 'auto';
    const g = ctx.createGain(); g.gain.value = 0.0001;
    ctx.createMediaElementSource(el).connect(g); g.connect(musicG);
    return (tracks[name] = { el, g, ok: false });
  }
  // 5曲とも、操作の瞬間に一度だけ鳴らして許可を取る。いまの場面の曲はそのまま鳴らし、ほかは音量0のまま止める
  function unlock() {
    if (!ctx || BGM.every(n => tracks[n]?.ok)) return;
    for (const n of BGM) {
      const t = track(n); if (t.ok) continue;
      t.el.play().then(() => { t.ok = true; if (n !== mode) t.el.pause(); }).catch(() => {});
    }
    if (mode !== 'off') ramp(track(mode).g, 1, FADE);
  }
  const unlocked = () => !!ctx && ctx.state === 'running' && BGM.every(n => tracks[n]?.ok);
  function ramp(g, to, t) {
    const now = ctx.currentTime;
    g.gain.cancelScheduledValues(now);
    g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), now);
    g.gain.linearRampToValueAtTime(to, now + t);
  }
  function fadeIn(name) {
    const t = track(name);
    ramp(t.g, 1, FADE);
    t.el.play().catch(() => {});                                     // 読み込み失敗は黙って無音にする
  }
  function fadeOut(name) {
    const t = tracks[name]; if (!t) return;
    ramp(t.g, 0.0001, FADE);
    setTimeout(() => { if (mode !== name) t.el.pause(); }, FADE * 1000 + 50);  // 途中で戻ってきたら止めない
  }

  // 曲は止めた位置から続きを鳴らす（ふつう⇄できごと を何度も行き来するため）。
  // ただし離席・パニックは毎回あたまから（入りの勢いを使う）
  function setMode(m) {
    if (m === mode) return;
    const was = mode; mode = m;
    if (!ctx) return;
    if (was !== 'off') fadeOut(was);
    if (m === 'off') return;
    if (m === 'crisis' && tracks.crisis) tracks.crisis.el.currentTime = 0;
    fadeIn(m);
  }

  // ---- 効果音 ----
  const SE = {
    click:  t => tone(t, 880, .07, { type:'square', gain:.10, cut:3500, out:seG }),
    place:  t => { tone(t, 660, .09, { gain:.13, out:seG }); tone(t+.07, 990, .14, { gain:.13, out:seG }); },
    off:    t => { tone(t, 520, .09, { gain:.10, out:seG }); tone(t+.06, 390, .12, { gain:.10, out:seG }); },
    event:  t => { tone(t, 330, .5, { type:'sawtooth', gain:.11, cut:900, out:seG });
                   tone(t+.1, 247, .7, { type:'sawtooth', gain:.10, cut:700, out:seG });
                   noise(t, .25, .05, 300, seG); },
    good:   t => [523,659,784,1047].forEach((f,i)=>tone(t+i*.08, f, .3, { gain:.10, out:seG })),
    soso:   t => [523,587,659].forEach((f,i)=>tone(t+i*.09, f, .26, { gain:.09, out:seG })),
    bad:    t => { tone(t, 220, .35, { type:'sawtooth', gain:.12, cut:800, out:seG });
                   tone(t+.14, 165, .45, { type:'sawtooth', gain:.12, cut:600, out:seG }); },
    // 校内放送のチャイム（ミレドソ）。イベント本文と合わせる
    chime:  t => [76,74,72,67].forEach((m,i)=>{
                   tone(t+i*.42, MIDI(m), 1.5, { type:'sine', gain:.16, cut:3000, out:seG });
                   tone(t+i*.42, MIDI(m)*2.01, 1.1, { type:'sine', gain:.05, cut:5000, out:seG }); }),
    result: t => [523,659,784,1047,1319].forEach((f,i)=>tone(t+i*.12, f, .5, { gain:.11, out:seG })),
    tired:  t => tone(t, 180, .5, { type:'sine', gain:.10, cut:500, out:seG }),
    // 時間割の切り替わり。チャイム（できごと用）とまぎれないよう、短く明るい2音にする
    cutin:  t => { tone(t, 784, .16, { type:'triangle', gain:.11, out:seG });
                   tone(t+.11, 1175, .28, { type:'triangle', gain:.10, out:seG }); },
    // タイトルで「はじめる」を押したとき。きらっと上がる音
    // 「イベント」の看板：しゅっと下りて、どんと止まり、きらっと鳴る
    board:  t => { noise(t, .30, .09, 2200, seG);
                   tone(t+.30, 98, .38, { type:'sine', gain:.34, cut:600, out:seG });
                   tone(t+.30, 196, .16, { type:'triangle', gain:.14, cut:900, out:seG });
                   noise(t+.30, .10, .12, 700, seG);
                   [784,1175,1568].forEach((f,i) => tone(t+.46+i*.07, f, .34, { type:'triangle', gain:.10, out:seG })); },
    page:   t => { noise(t, .16, .10, 3200, seG); tone(t+.05, 620, .06, { type:'triangle', gain:.05, out:seG }); },   // 漫画をめくる
    start:  t => { [784,988,1175,1568].forEach((f,i)=>tone(t+i*.07, f, .32, { type:'triangle', gain:.10, out:seG }));
                   tone(t+.3, 2093, .7, { type:'sine', gain:.06, cut:6000, out:seG }); },
  };
  function se(name) { if (!ctx || !enabled || !SE[name]) return; SE[name](ctx.currentTime + 0.01); }

  function setEnabled(b) {
    enabled = b;
    if (master) master.gain.linearRampToValueAtTime(b ? 0.9 : 0, ctx.currentTime + 0.2);
  }
  const isEnabled = () => enabled;
  const ready = () => !!ctx;

  // 検証用：いま読み込んだ曲の 止まっているか / 再生位置 / 音量
  const tracksState = () => Object.fromEntries(Object.entries(tracks).map(([k, t]) =>
    [k, { ok: t.ok, paused: t.el.paused, at: Math.round(t.el.currentTime), gain: +t.g.gain.value.toFixed(2) }]));

  return { init, setMode, se, setEnabled, isEnabled, ready, unlocked, mode: () => mode, tracksState };
}
