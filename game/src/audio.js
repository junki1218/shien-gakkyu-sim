// BGMと効果音。音源ファイルは持たず、Web Audio API で合成する。
// BGMは3つ：ふつう / 早送り / イベント発生中。

const MIDI = m => 440 * Math.pow(2, (m - 69) / 12);

// 音階（MIDI番号）
const CALM  = [60,62,64,67,69,72,74,76];      // ハ長調ペンタトニック寄り
const TENSE = [57,60,62,63,67,68,69,72];      // イ短調（第6音を下げて緊張感を出す）

// 1小節16ステップ。1=鳴らす
const PAT = {
  normal: { bpm: 78,  steps:[0,4,2,null,4,null,2,null,5,null,4,null,2,null,0,null], pad:[0,2,4], hat:false },
  fast:   { bpm: 150, steps:[0,4,2,4,5,4,2,4,7,4,5,4,2,4,0,2],                     pad:[0,4],   hat:true  },
  event:  { bpm: 66,  steps:[0,null,null,null,2,null,null,null,1,null,null,null,4,null,3,null], pad:[0,3], hat:false, minor:true },
};

export function createAudio() {
  let ctx = null, master = null, musicG = null, seG = null;
  let mode = 'off', timer = null, step = 0, nextAt = 0, enabled = true;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = enabled ? 0.9 : 0; master.connect(ctx.destination);
    musicG = ctx.createGain(); musicG.gain.value = 0.0; musicG.connect(master);
    seG    = ctx.createGain(); seG.gain.value    = 0.7; seG.connect(master);
    if (mode !== 'off') startLoop();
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
  function playStep(i, at) {
    const p = PAT[mode]; if (!p) return;
    const scale = p.minor ? TENSE : CALM;
    const k = p.steps[i % 16];
    if (k != null) {
      const f = MIDI(scale[k % scale.length]);
      if (mode === 'event') {
        tone(at, f/2, 1.9, { type:'sawtooth', gain:.07, cut:420 });   // 低いドローン
        if (i % 8 === 0) tone(at, f*2, 1.4, { type:'sine', gain:.05, cut:3000 });
      } else if (mode === 'fast') {
        tone(at, f, .13, { type:'square', gain:.055, cut:2200 });
        tone(at, f*2, .09, { type:'triangle', gain:.03, cut:4000 });
      } else {
        tone(at, f, .5, { type:'triangle', gain:.075, cut:1800 });
      }
    }
    if (p.hat && i % 2 === 1) noise(at, .035, .018, 9000, musicG);
    if (i % 16 === 0) {                                               // 小節あたまのコード
      const base = p.minor ? 45 : 48;
      p.pad.forEach((d, n) => tone(at, MIDI(base + d), mode === 'fast' ? 1.4 : 2.6,
        { type:'sine', gain:.045, cut:900, detune:n*4 }));
    }
  }

  function startLoop() {
    if (timer || !ctx) return;
    nextAt = ctx.currentTime + 0.08; step = 0;
    timer = setInterval(() => {
      if (!ctx || mode === 'off') return;
      const spb = 60 / PAT[mode].bpm / 4;                             // 16分音符
      while (nextAt < ctx.currentTime + 0.18) { playStep(step++, nextAt); nextAt += spb; }
    }, 45);
  }
  function stopLoop() { if (timer) { clearInterval(timer); timer = null; } }

  function setMode(m) {
    if (m === mode) return;
    const was = mode; mode = m;
    if (!ctx) return;
    if (m === 'off') { fade(0, .4); stopLoop(); return; }
    if (was === 'off' || !timer) { stopLoop(); startLoop(); }
    else { step = 0; nextAt = ctx.currentTime + 0.05; }               // 拍を取り直す
    fade(1, .5);
  }
  function fade(to, t) {
    if (!musicG) return;
    const g = musicG.gain;
    g.cancelScheduledValues(ctx.currentTime);
    g.setValueAtTime(Math.max(0.0001, g.value), ctx.currentTime);
    g.linearRampToValueAtTime(to, ctx.currentTime + t);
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

  return { init, setMode, se, setEnabled, isEnabled, ready };
}
