// 保育園の部屋と園庭。家具・立つ場所・子どもの動かし方。
// 広さとカメラは支援学級の教室と同じ（床 10×7、手前が +z）。時間（kind）ごとに家具を入れ替える。
// three.js は world.js から受け取るので、このファイルは Node のテストからも読める。

// 時間 → 家具の組
export const SET_OF = { arrive:'play', play:'play', kai:'circle', rhythm:'circle', craft:'tables', yard:'yard',
                        lunch:'tables', ehon:'circle', nap:'nap', snack:'tables', kaeri:'circle' };
const setOf = kind => SET_OF[kind] ?? 'play';

const { PI, sin, cos } = Math;
// 半円（あつまり・リズム・えほん・おかえり）。先生は手前のまん中。左はしがレン、右はしがコハル
const ARC = (deg) => { const a = deg * PI / 180, x = 4.9 + 2.7 * sin(a), z = 4.55 - 2.35 * cos(a); return [x, z, -a * .75]; };
const arc = { ren:ARC(-82), hiro:ARC(-58), ao:ARC(-35), yuzu:ARC(-12), taku:ARC(12), mio:ARC(35), mana:ARC(58), koharu:ARC(82) };
const desk = { ao:[2.55,2.62,0], hiro:[3.55,2.62,0], ren:[1.82,3.42,PI/2], yuzu:[4.28,3.42,-PI/2],
               mio:[5.85,2.62,0], mana:[6.85,2.62,0], taku:[5.12,3.42,PI/2], koharu:[7.55,3.42,-PI/2] };
const bed  = { ao:[2.5,3.0], mana:[3.8,3.0], mio:[5.1,3.0], yuzu:[6.4,3.0], hiro:[2.5,5.35], ren:[3.8,5.35], taku:[5.1,5.35], koharu:[6.4,5.35] };
const each = (o, f) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v, k)]));

// その子が輪に入っているときの場所 [x, z, 向き, 姿勢]。向きは 0＝手前（カメラのほう）、+で右
const playIn = {
  ren:[2.55,3.25,1.2,'floor'], hiro:[3.25,2.1,0,'floor'], ao:[4.05,3.15,-1.0,'floor'],
  mio:[5.75,2.75,1.1,'floor'], mana:[6.5,1.95,0,'floor'], koharu:[7.25,3.0,-1.0,'floor'],
  yuzu:[4.75,4.35,.3,'floor'], taku:[6.0,4.35,-.3,'floor'],
};
export const STATIONS = {
  play:   playIn,
  arrive: playIn,
  kai:    each(arc, v => [...v, 'floor']),
  ehon:   each(arc, v => [...v, 'floor']),
  kaeri:  each(arc, v => [...v, 'floor']),
  rhythm: each(arc, v => [...v, 'dance']),
  craft:  each(desk, v => [...v, 'sit']),
  lunch:  each(desk, v => [...v, 'sit']),
  snack:  each(desk, v => [...v, 'sit']),
  nap:    each(bed, v => [v[0], v[1], 0, 'sleep']),
  yard: {
    ao:[2.55,3.05,.6,'floor'], mana:[3.45,2.75,0,'floor'], taku:[4.15,3.45,-.8,'floor'], koharu:[2.5,4.0,1.0,'floor'],
    hiro:[7.4,1.55,0,'idle'], mio:[6.35,1.75,1.2,'idle'], ren:[6.35,2.85,.9,'idle'], yuzu:[5.3,2.1,0,'idle'],
  },
};
// 輪に入っていないとき。コハルは1か所で見ている。レンは動きまわる（何か所かを順に歩く）
export const EDGE = {
  koharu: {
    play:[7.85,5.05,-.7,'floor'], arrive:[2.15,6.2,.7,'idle'], kai:[7.95,5.25,-1.1,'huddleLite'], rhythm:[8.0,5.25,-1.1,'idle'],
    craft:[7.9,5.0,-1.0,'idle'], lunch:[7.9,5.0,-1.0,'idle'], snack:[7.9,5.0,-1.0,'idle'],
    ehon:[7.95,5.25,-1.1,'floor'], nap:[6.4,5.35,0,'floor'], kaeri:[7.95,5.25,-1.1,'idle'], yard:[3.0,6.15,1.1,'idle'],
  },
  ren: {
    play:[[2.0,4.8],[3.2,5.6],[2.2,5.7]], arrive:[[2.0,4.6],[4.3,4.4],[6.5,4.3],[3.4,1.5]],
    kai:[[2.1,5.4],[3.4,5.2],[2.6,4.9]], rhythm:[[2.1,5.4],[3.6,4.4],[2.4,4.9]],
    craft:[[2.2,5.1],[4.3,5.2],[3.3,5.3]], lunch:[[2.2,5.1],[4.3,5.2],[3.2,5.4]], snack:[[2.2,5.0],[2.0,5.7],[3.4,5.2]],
    ehon:[[4.0,4.9],[3.0,5.2]], nap:[3.8,5.35,0,'floor'], kaeri:[[2.1,5.4],[2.9,5.0]],
    yard:[[8.6,4.9],[5.75,4.5],[8.9,3.4],[5.3,1.3]],
  },
};
// とびだそうとする子が立つところ（部屋は左のテラスの戸、園庭は右の門）
const AWAY = { room:[[1.4,5.75],[2.0,6.3]], yard:[[9.35,4.9],[9.3,4.2]] };
// とうえんの時間に、したくをして歩きまわる先
const SPOTS = [[2.4,1.4],[3.4,1.5],[4.4,1.4],[5.2,1.6],[2.2,3.1],[4.9,3.6],[5.4,2.7],[5.7,4.1],[4.3,4.3],[7.1,4.2]];

// 補助の先生の通り道。半円と机の時間は、子どもの前をふさがないように奥を通る
const LANE = { play:4.98, circle:1.5, tables:1.6, nap:3.62, yard:4.95 };
const LANE_X = { play:[3.0,6.9], circle:[2.4,7.0], tables:[2.6,7.0], nap:[2.6,7.1], yard:[2.2,4.8] };
const HOME_X = { play:6.7, circle:6.7, tables:4.7, nap:7.1, yard:4.6 };

// 置き物の場所を、時間の家具に合わせて変えるもの（書いてなければ data-hoiku.js の spot）
const PROP_AT = {
  yard: { mark:[8.45,2.75], role:[8.45,1.35], tools:[5.35,3.4] },     // テラスの板・すべり台・右の門をよける
};

// 歩くときによける家具 [左, 奥, 右, 手前]。体の幅のぶん広げてある
const WALLS = {
  play:   [[2.62,2.45,3.98,3.82], [5.82,2.25,7.18,3.25]],             // つみきの山・ままごとの台
  tables: [[1.95,2.82,4.15,4.05], [5.23,2.82,7.43,4.05]],             // 長い机
  yard:   [[6.86,1.8,7.94,4.25]],                                     // すべり台
  kabu:   [[4.2,3.0,5.6,4.4]],                                        // 劇の かぶ（リズム・おかえり）
  cool:   [[7.76,1.42,8.18,3.78], [7.8,1.42,10,1.82]],                // おちつきコーナーの仕切り
};
const crosses = (a, b, [x0, z0, x1, z1]) => {                          // 線分 a→b が、四角の中を通るか
  let t0 = 0, t1 = 1;
  for (const [p, d, lo, hi] of [[a[0], b[0] - a[0], x0, x1], [a[1], b[1] - a[1], z0, z1]]) {
    if (Math.abs(d) < 1e-9) { if (p <= lo || p >= hi) return false; continue; }
    const u = (lo - p) / d, v = (hi - p) / d;
    t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
  }
  return t1 - t0 > 1e-6;
};
// 家具をよけて歩くときの、つぎの目標。まっすぐ行けるならそのまま、行けなければ四角の角を回るいちばん近い道の1つめ
export function detour(from, to, walls) {
  const clear = (a, b) => !walls.some(w => crosses(a, b, w));
  if (clear(from, to)) return to;
  const m = .04, pts = [from, to];
  for (const [x0, z0, x1, z1] of walls) pts.push([x0 - m, z0 - m], [x1 + m, z0 - m], [x0 - m, z1 + m], [x1 + m, z1 + m]);
  const dist = pts.map(() => Infinity), prev = pts.map(() => -1), done = pts.map(() => false); dist[0] = 0;
  for (;;) {
    let i = -1; pts.forEach((_, k) => { if (!done[k] && dist[k] < Infinity && (i < 0 || dist[k] < dist[i])) i = k; });
    if (i < 0) return to;                                               // 道が無い（家具の中にいる）ときは、まっすぐ出る
    if (i === 1) break;
    done[i] = true;
    pts.forEach((p, k) => {
      const d = dist[i] + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]);
      if (!done[k] && d < dist[k] && clear(pts[i], p)) { dist[k] = d; prev[k] = i; }
    });
  }
  let k = 1; while (prev[k] > 0) k = prev[k];
  return pts[k];
}
export function wallsOf(kind, cool) {
  const s = setOf(kind);
  return [...(WALLS[s] ?? []), ...(kind === 'rhythm' || kind === 'kaeri' ? WALLS.kabu : []), ...(cool && s !== 'yard' ? WALLS.cool : [])];
}

export const ROOM = {
  sizeOf: k => ({ 3:.80, 4:.87, 5:.94 })[k.age] ?? .87,
  ringY: { nap:.13 },
  setOf, propAt: (id, kind) => PROP_AT[setOf(kind)]?.[id] ?? null,
  teacher: {
    play:{ x:4.8, z:6.05, span:1.1 },  arrive:{ x:3.6, z:6.05, span:.9 },
    kai:{ x:4.9, z:6.0, span:.3 }, rhythm:{ x:4.9, z:6.0, span:.5 }, ehon:{ x:4.9, z:6.0, span:.15 }, kaeri:{ x:4.9, z:6.0, span:.3 },
    craft:{ x:4.8, z:6.0, span:1.1 }, lunch:{ x:4.8, z:6.0, span:1.1 }, snack:{ x:4.8, z:6.0, span:1.1 },
    nap:{ x:8.0, z:5.2, span:.02, face:-PI*.6 }, yard:{ x:6.2, z:5.4, span:.4 },
  },
  helperHome: kind => ({ x:HOME_X[setOf(kind)], z:LANE[setOf(kind)] }),
  helperSpot(kind, home) {
    const s = setOf(kind), [lo, hi] = LANE_X[s];
    return { x:Math.max(lo, Math.min(hi, home[0] + (home[0] < 4.9 ? .55 : -.55))), z:LANE[s] };
  },

  // ---- 保育園だけの置き物（world.js の buildProp から呼ばれる。g は床に置いた入れもの）----
  props: {
    mark({ g, add, put }) {                                    // 足がたの目印2組
      [['#5AA9E6', -.05], ['#F2D53C', .5]].forEach(([c, z]) => {
        put2(add, put, c, 0, z);
      });
      function put2(add, put, c, x, z) {
        [-1, 1].forEach(s => {
          const heel = add(.15, .03, .2, c, x + s * .13, .025, z + .08, .07);
          const toe = add(.18, .03, .2, c, x + s * .14, .025, z - .1, .08);
          heel.castShadow = toe.castShadow = false;
        });
      }
    },
    role({ add, put }) {                                       // おてつだいバッジを掛けた小さなスタンドと、じょうろ
      add(.5, .5, .36, '#C49A66', 0, .25, 0, .05);
      add(.08, .5, .08, '#8A6A43', -.1, .72, 0, .03);
      put(cyl(.17, .17, .05, 24), '#F2D53C', -.1, .98, .06, PI/2);
      put(cyl(.11, .11, .06, 24), '#FBF7EE', -.1, .98, .07, PI/2);
      const r1 = add(.07, .2, .03, '#E0604C', -.16, .79, .06, .01), r2 = add(.07, .2, .03, '#E0604C', -.04, .79, .06, .01);
      r1.rotation.z = -.25; r2.rotation.z = .25;
      put(cyl(.1, .12, .18, 16), '#6FB6A8', .16, .59, .02);
      const n = put(cyl(.025, .035, .2, 10), '#6FB6A8', .29, .63, .02); n.rotation.z = -.9;
    },
    sample({ add }) {                                          // 見本の写真を立てた台
      add(1.0, .42, .34, '#C49A66', 0, .21, 0, .05);
      ['#8CC084', '#F2A541', '#E58FB1'].forEach((c, i) => {
        const f = add(.27, .34, .05, '#8A6A43', -.32 + i * .32, .6, 0, .02); f.rotation.x = -.14;
        const p = add(.21, .27, .02, '#FBF7EE', -.32 + i * .32, .6, .03, .01); p.rotation.x = -.14;
        const d = add(.09 + i * .03, .09 + i * .03, .02, c, -.32 + i * .32, .6, .045, .03); d.rotation.x = -.14;
      });
    },
    tools({ add, put }) {                                      // へら・手ぶくろ・ぬれタオルをのせたトレイ
      add(.62, .46, .44, '#C49A66', 0, .23, 0, .05);
      add(.6, .05, .42, '#9EC7E8', 0, .49, 0, .03);
      const s1 = add(.05, .03, .3, '#D9A441', -.2, .54, 0, .015), s2 = add(.05, .03, .3, '#D9A441', -.12, .54, .02, .015);
      s1.rotation.y = .2; s2.rotation.y = -.1;
      add(.14, .05, .2, '#8CC084', .03, .54, .02, .025);
      add(.17, .08, .2, '#FBF7EE', .2, .55, 0, .03);
      put(cyl(.035, .035, .03, 12), '#E07A7A', -.2, .55, -.12);
    },
    plate({ add, put }) {                                      // 大きなお皿と、ひと口ぶんの小さなお皿
      add(.72, .46, .46, '#C49A66', 0, .23, 0, .05);
      put(cyl(.2, .15, .04, 26), '#FBF7EE', -.15, .49, 0);
      put(cyl(.1, .08, .035, 22), '#F2A541', .2, .49, .06);
      put(cyl(.03, .03, .03, 12), '#8CC084', .2, .52, .06);
      put(cyl(.11, .11, .03, 22), '#E2BC86', -.15, .52, 0);
    },
    piccard({ add }) { add(.5, .72, .42, '#C49A66', -.08, .36, 0, .05); },   // 支援学級では教師机の上。ここは小さな台
  },

  build,
};
let THREE = null;
const cyl = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n);

// ---------- 部屋と園庭 ----------
function build({ THREE: T, scene, rbox, mat, hemi, sun }) {
  THREE = T;
  const group = () => { const g = new T.Group(); scene.add(g); return g; };
  const room = group(), yard = group();
  const sets = { play:group(), circle:group(), tables:group(), nap:group() };
  const only = { rhythm:group(), kaeri:group(), craft:group(), lunch:group(), snack:group(), play:group() };
  const box = (p, w, h, d, c, x, y, z, r = .05) => rbox(w, h, d, c, x, y, z, r, p);
  const put = (p, geo, c, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new T.Mesh(geo, mat(c)); m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
    m.castShadow = m.receiveShadow = true; p.add(m); return m;
  };

  // ---- 部屋の外がわ ----
  for (let i = 0; i < 10; i++) for (let j = 0; j < 7; j++) {
    const t = box(room, .98, .1, .98, (i + j) % 2 ? '#E6CDA3' : '#DDC094', i + .5, -.05, j + .5, .04); t.castShadow = false;
  }
  box(room, 10.4, 2.4, .25, '#FBF1DE', 5, 1.2, -.12, .1);
  box(room, .25, 2.4, 7.2, '#F3E6CF', -.12, 1.2, 3.5, .1);
  box(room, .25, 2.4, 7.2, '#F3E6CF', 10.12, 1.2, 3.5, .1);
  // 奥の窓。むこうに園庭の緑が見える
  for (let k = 0; k < 3; k++) {
    const x = 5.95 + k * .98;
    box(room, .96, 1.1, .08, '#B98B5C', x, 1.55, .03, .04);
    box(room, .84, .62, .05, '#A9DBF2', x, 1.72, .07, .03);
    box(room, .84, .34, .05, '#9CCB86', x, 1.23, .075, .03);
  }
  // 8人ぶんの低いロッカー。色は服の色とそろえる
  ['#E0604C', '#F0C04A', '#4E8FD0', '#E88FA8', '#6C7FC4', '#C9A0DC', '#8CC084', '#F2A541'].forEach((c, k) => {
    const x = 1.85 + k * .46;
    box(room, .44, .72, .42, '#D2A973', x, .36, .3, .04);
    box(room, .32, .3, .05, '#8F6B45', x, .42, .5, .03);
    put(room, cyl(.07, .07, .04, 18), c, x, .65, .52, PI / 2);
    box(room, .22, .2, .12, c, x, .38, .5, .05);                       // かばん
  });
  // 壁の絵（文字は入れない）
  [['#F7C6C0', '#E0604C'], ['#CFE6F6', '#5AA9E6'], ['#DDEFD2', '#5FAE6E'], ['#FCE7B8', '#F2A541']].forEach(([bg, c], k) => {
    box(room, .56, .5, .04, '#FBF7EE', 1.95 + k * .74, 1.55 + (k % 2) * .06, .05, .02);
    box(room, .44, .38, .03, bg, 1.95 + k * .74, 1.55 + (k % 2) * .06, .08, .02);
    put(room, new T.SphereGeometry(.1, 14, 10), c, 1.95 + k * .74, 1.55 + (k % 2) * .06, .1).scale.z = .25;
  });
  // ピアノ
  box(room, 1.3, .95, .42, '#5B4636', 9.0, .48, .3, .05);
  box(room, 1.2, .07, .3, '#FBF7EE', 9.0, .62, .58, .02);
  for (let k = 0; k < 9; k++) box(room, .05, .04, .17, '#2A2430', 8.5 + k * .125, .67, .53, .01);
  // 左のテラスの戸
  box(room, .1, 1.9, 1.5, '#B98B5C', .02, .95, 6.0, .05);
  box(room, .06, 1.5, 1.2, '#BFE3F2', .07, 1.0, 6.0, .04);
  // 右の窓
  for (let k = 0; k < 2; k++) box(room, .1, .9, 1.3, '#A7D4EE', 9.98, 1.5, 4.4 + k * 1.6, .05);

  // ---- 丸いラグ（遊び・半円で使う）----
  for (const [p, x, z, r] of [[sets.play, 4.75, 3.1, 2.25], [sets.circle, 4.9, 3.75, 2.55]]) {
    const a = put(p, cyl(r, r, .03, 56), '#F6E3C0', x, .015, z), b = put(p, cyl(r * .8, r * .8, .032, 56), '#BFDCC4', x, .017, z);
    const c = put(p, cyl(r * .42, r * .42, .034, 44), '#F9F1DD', x, .019, z);
    a.castShadow = b.castShadow = c.castShadow = false;
  }

  // ---- じゆうあそび：つみき・ままごと・電車・どんぐり ----
  {
    const p = only.play, cols = ['#E07A7A', '#F2D53C', '#5AA9E6', '#8CC084', '#F2A541', '#C9A0DC'];
    [[3.3, .15, 2.95], [3.3, .45, 2.95], [3.3, .75, 2.95], [3.62, .15, 2.85], [3.0, .15, 2.78], [3.62, .45, 2.85], [3.45, .15, 3.4], [2.95, .15, 3.5]]
      .forEach(([x, y, z], i) => { box(p, .28, .28, .28, cols[i % 6], x, y, z, .04).rotation.y = i * .35; });
    put(p, new T.ConeGeometry(.2, .28, 4), '#E07A7A', 3.3, 1.03, 2.95, 0, PI / 4);
    box(p, 1.0, .42, .6, '#F0D9B5', 6.5, .21, 2.75, .05);                  // ままごとの台
    [[-.28, '#E07A7A'], [0, '#FBF7EE'], [.28, '#8CC084']].forEach(([dx, c]) => put(p, cyl(.1, .08, .07, 18), c, 6.5 + dx, .46, 2.78));
    const loop = put(p, new T.TorusGeometry(.42, .035, 8, 36), '#9A7650', 5.35, .06, 4.62, PI / 2); loop.scale.set(1.35, 1, 1);
    [['#5AA9E6', 0], ['#F2D53C', .24]].forEach(([c, d]) => box(p, .22, .16, .13, c, 5.25 + d, .15, 4.2, .04));
    for (let k = 0; k < 7; k++) put(p, new T.SphereGeometry(.075 - k * .006, 12, 10), '#9A6236', 7.35 + k * .17, .07, 5.62);  // どんぐりの列
  }

  // ---- リズム・おかえり：劇のおおきな かぶ ----
  for (const p of [only.rhythm, only.kaeri]) {
    const b = put(p, new T.SphereGeometry(.5, 28, 20), '#FDFBF4', 4.9, .42, 3.7); b.scale.set(1.12, .86, 1);
    put(p, new T.SphereGeometry(.24, 18, 12), '#EBD3E6', 4.9, .8, 3.7).scale.set(1, .4, 1);
    [-.55, -.2, .2, .55].forEach((a, i) => {
      const l = put(p, new T.SphereGeometry(.16, 14, 12), i % 2 ? '#6DB36A' : '#8CC884', 4.9 + sin(a) * .42, 1.05 + cos(a) * .12, 3.7 + (i % 2) * .06, 0, 0, -a);
      l.scale.set(.62, 1.7, .4);
    });
  }

  // ---- 長い机2つと いす8こ ----
  for (const [x, k] of [[3.05, 0], [6.33, 1]]) {
    const p = sets.tables;
    box(p, 1.9, .07, .92, '#E9C893', x, .45, 3.42, .035);
    [[-.82, -.34], [.82, -.34], [-.82, .34], [.82, .34]].forEach(([a, b]) => box(p, .08, .42, .08, '#B98B5C', x + a, .21, 3.42 + b, .03));
    const seatC = k ? '#F2B98A' : '#8FC3E4';
    [[x - .5, 2.62, 0], [x + .5, 2.62, 0], [x - 1.23, 3.42, PI / 2], [x + 1.22, 3.42, -PI / 2]].forEach(([cx, cz, a]) => {
      const c = new T.Group(); c.position.set(cx, 0, cz); c.rotation.y = a; p.add(c);
      box(c, .44, .05, .4, seatC, 0, .22, 0, .03); box(c, .44, .36, .05, seatC, 0, .4, -.22, .03);
      box(c, .34, .2, .3, '#C49A66', 0, .1, 0, .03);
    });
    const spots = [[x - .5, 3.15], [x + .5, 3.15], [x - .68, 3.55], [x + .68, 3.55]];
    spots.forEach(([sx, sz], i) => {
      // せいさく：緑の葉っぱと画用紙
      box(only.craft, .3, .012, .24, '#FBF7EE', sx, .492, sz, .005);
      put(only.craft, new T.SphereGeometry(.07, 12, 8), i % 2 ? '#6DB36A' : '#8CC884', sx, .505, sz).scale.set(.7, .12, 1.2);
      // きゅうしょく：カレーと白いごはん、コップ
      put(only.lunch, cyl(.14, .1, .04, 22), '#FBF7EE', sx, .505, sz);
      put(only.lunch, new T.SphereGeometry(.08, 12, 8), '#C98A3C', sx - .03, .52, sz).scale.set(1, .3, 1);
      put(only.lunch, new T.SphereGeometry(.05, 12, 8), '#FFFFFF', sx + .06, .525, sz).scale.set(1, .4, 1);
      put(only.lunch, cyl(.045, .04, .1, 14), '#9EC7E8', sx + .2, .53, sz - .06);
      // おやつ：むしパン
      put(only.snack, cyl(.11, .09, .03, 20), '#F2D53C', sx, .5, sz);
      put(only.snack, new T.SphereGeometry(.065, 14, 10), '#F0D08A', sx, .54, sz).scale.set(1, .8, 1);
      put(only.snack, cyl(.045, .04, .1, 14), '#FBF7EE', sx + .18, .53, sz - .05);
    });
    if (!k) put(only.craft, cyl(.07, .07, .12, 16), '#E07A7A', x, .55, 3.42); else put(only.craft, cyl(.07, .07, .12, 16), '#5AA9E6', x, .55, 3.42);
  }

  // ---- ふとん8枚 ----
  const futon = {};
  const cover = { ren:'#F2B3A6', koharu:'#F6DD9A', ao:'#A9CDEB', mio:'#F3C4D2', hiro:'#B9C3E8', mana:'#DFC8EC', yuzu:'#C4E0BC', taku:'#F8CF96' };
  for (const id in bed) {
    const [x, z] = bed[id], p = sets.nap;
    box(p, .92, .09, 1.55, '#FBF7EE', x, .045, z - .5, .04);
    box(p, .5, .09, .3, '#FFFFFF', x, .13, z - 1.06, .05);
    const q = box(p, .84, .34, .86, cover[id], x, .2, z - .2, .1);
    futon[id] = q;
  }

  // ---- 園庭 ----
  {
    const p = yard;
    const gr = box(p, 13, .1, 8.6, '#E3CB9A', 5, -.05, 3.2, .04); gr.castShadow = false;
    const lawn = box(p, 13, .1, 1.7, '#A6D08E', 5, -.03, .35, .04); lawn.castShadow = false;
    const deck = box(p, 10.6, .1, 1.3, '#C99B68', 5, 0, 6.45, .03); deck.castShadow = false;             // テラス
    for (let k = 0; k < 5; k++) { const l = box(p, 10.6, .012, .02, '#A87B4C', 5, .052, 5.95 + k * .25, .004); l.castShadow = false; }
    for (let k = 0; k < 17; k++) box(p, .16, .75, .07, k % 2 ? '#F7F1E4' : '#EADFC8', -.6 + k * .7, .4, -.35, .03); // さく
    box(p, 11.6, .09, .06, '#F7F1E4', 5, .55, -.4, .03);
    // 砂場
    const sand = box(p, 2.9, .06, 2.0, '#F0DDB0', 3.3, .02, 3.3, .03); sand.castShadow = false;
    [[3.3, 2.28, 3.0, .13], [3.3, 4.32, 3.0, .13], [1.85, 3.3, .13, 2.15], [4.75, 3.3, .13, 2.15]].forEach(([x, z, w, d]) => box(p, w, .16, d, '#B07F4E', x, .08, z, .04));
    put(p, new T.ConeGeometry(.32, .3, 20), '#E2C98F', 3.35, .18, 3.35);
    put(p, cyl(.1, .075, .15, 16), '#E07A7A', 3.95, .12, 2.85); put(p, cyl(.1, .075, .15, 16), '#5AA9E6', 2.9, .12, 3.75);
    // すべり台（奥のはしごから、手前へすべる）
    [[-.32, -.05], [.32, -.05]].forEach(([dx]) => { box(p, .09, 1.35, .09, '#5AA9E6', 7.4 + dx, .67, 2.05, .03); });
    box(p, .78, .08, .6, '#F2D53C', 7.4, 1.15, 2.25, .03);
    [-.36, .36].forEach(dx => box(p, .06, .34, .6, '#5AA9E6', 7.4 + dx, 1.36, 2.25, .03));
    const sl = box(p, .62, .07, 1.75, '#F2A541', 7.4, .64, 3.28, .03); sl.rotation.x = .6;
    [-.33, .33].forEach(dx => { const s = box(p, .06, .18, 1.75, '#E88F2E', 7.4 + dx, .7, 3.28, .03); s.rotation.x = .6; });
    for (let k = 0; k < 3; k++) box(p, .6, .05, .06, '#F7F1E4', 7.4, .28 + k * .32, 2.02, .02);
    // 木と ベンチ、花だん
    for (const [x, z, s] of [[3.7, .7, 1], [9.3, 1.1, .85]]) {
      put(p, cyl(.13 * s, .17 * s, 1.1 * s, 12), '#8A6A43', x, .55 * s, z);
      put(p, new T.SphereGeometry(.7 * s, 20, 16), '#7DBB6C', x, 1.55 * s, z); put(p, new T.SphereGeometry(.5 * s, 18, 14), '#93CB80', x + .45 * s, 1.3 * s, z + .15);
      put(p, new T.SphereGeometry(.48 * s, 18, 14), '#8CC47A', x - .45 * s, 1.35 * s, z + .1);
    }
    box(p, 1.1, .07, .36, '#C99B68', 2.35, .32, 1.35, .03); [-.42, .42].forEach(dx => box(p, .09, .3, .3, '#8A6A43', 2.35 + dx, .15, 1.35, .03));
    for (let k = 0; k < 6; k++) { put(p, cyl(.015, .015, .2, 6), '#5FAE6E', 5.0 + k * .24, .12, .55); put(p, new T.SphereGeometry(.07, 10, 8), ['#E58FB1', '#F2D53C', '#E07A7A'][k % 3], 5.0 + k * .24, .25, .55); }
    // 右の門
    box(p, .12, 1.0, .12, '#B98B5C', 9.95, .5, 3.7, .03); box(p, .12, 1.0, .12, '#B98B5C', 9.95, .5, 5.4, .03);
    box(p, .07, .7, 1.5, '#F7F1E4', 9.95, .42, 4.55, .03);
  }

  let cur = null, dim = 0, dimTo = 0;
  const bgRoom = new T.Color('#2B3346'), bgYard = new T.Color('#BFE3F2');
  return {
    setKind(kind) {
      cur = kind; const s = setOf(kind), out = s === 'yard';
      room.visible = !out; yard.visible = out;
      for (const k in sets) sets[k].visible = k === s;
      only.play.visible = s === 'play'; only.rhythm.visible = kind === 'rhythm'; only.kaeri.visible = kind === 'kaeri';
      only.craft.visible = kind === 'craft'; only.lunch.visible = kind === 'lunch'; only.snack.visible = kind === 'snack';
      scene.background = out ? bgYard : bgRoom;
      dimTo = kind === 'nap' ? 1 : 0; if (out) dim = 0;
    },
    step(dt, people) {
      dim += (dimTo - dim) * Math.min(1, dt * 1.6);                 // おひるねは、カーテンをしめて うす暗く
      hemi.intensity = 1.5 - .62 * dim; sun.intensity = 2.2 - 1.45 * dim;
      if (cur === 'nap') for (const id in futon) {                   // 入っている子のふとんは ふくらむ
        const on = people[id]?.pose === 'sleep', q = futon[id], y = on ? 1 : .3;
        q.scale.y += (y - q.scale.y) * Math.min(1, dt * 4); q.position.y = .09 + .17 * q.scale.y;
      }
    },
  };
}

// ---------- 子どもの動かし方（毎フレーム、game.js から呼ぶ）----------
// レンとコハルは、参加度が上がると輪に入り、下がると輪の外へ出る（入る 52 以上／出る 45 未満）。
export const JOIN_AT = 52, LEAVE_AT = 45;
export function createRoomSync(world, sim) {
  const pose = {}, joined = {}, step = {}, wait = {}, spot = {};
  let lastKind = null, walls = [];
  const setPose = (id, p) => { if (pose[id] !== p) { pose[id] = p; world.setPose(id, p); } };
  const go = (id, x, z, face, seat) => {                 // 歩いて行き、着いたらその姿勢になる
    world.setHome(id, x, z, face);
    if (world.atHome(id)) { world.placeAt(id, x, z); world.setFace(id, face); setPose(id, seat); }
    else { setPose(id, 'idle'); walk(id, x, z); }
  };
  // 家具をよけて歩く。毎フレーム呼ぶ（角に着くと、つぎの角か行き先に変わる）。もう着いているなら動かさない
  const walk = (id, x, z) => {
    const at = world.people[id].pos;
    if (Math.hypot(at[0] - x, at[1] - z) < .09) return;
    let p = detour(at, [x, z], walls);
    if ((p[0] !== x || p[1] !== z) && Math.hypot(at[0] - p[0], at[1] - p[1]) < .1) {   // 角に着いた：ぴったり合わせて、つぎの角へ
      world.placeAt(id, p[0], p[1]); p = detour(p, [x, z], walls);
    }
    world.walkTo(id, p[0], p[1]);
  };
  return function sync(dt, evWho, ev) {
    const s = sim.s, kind = sim.seg().kind, nap = kind === 'nap', out = kind === 'yard';
    const jump = lastKind !== null && lastKind !== kind && (out || lastKind === 'yard');   // 園庭への出入りは、場面ごと切り替える
    if (kind !== lastKind) {
      lastKind = kind; world.setRoom(kind);
      for (const id in step) { step[id] = 0; wait[id] = 0; }
    }
    // 園庭には、持っていける支援だけを出す
    world.setProps(s.placed.filter(id => !out || sim.support(id).where === 'any' || [].concat(sim.support(id).where).includes('yard')));
    walls = wallsOf(kind, s.placed.includes('cooldown'));
    const outs = s.kids.filter(k => k.status === 'away'), rests = s.kids.filter(k => ['cool', 'parked'].includes(k.status));
    for (const k of s.kids) {
      const id = k.id, st = STATIONS[kind][id];
      world.setVisible(id, k.status !== 'out');
      if (k.status === 'out') continue;
      if (k.quiet) joined[id] = true;
      else joined[id] = joined[id] ? k.engage >= LEAVE_AT : k.engage >= JOIN_AT;
      world.setLift(id, nap && !['away', 'cool', 'parked'].includes(k.status) ? .09 : 0);
      if (jump) {
        const e = joined[id] ? st : EDGE[id][kind], p = Array.isArray(e[0]) ? e[0] : e;
        world.placeAt(id, p[0], p[1]);
      }
      if (k.status === 'panic') { setPose(id, 'ears'); continue; }
      if (k.status === 'away') {
        const d = AWAY[out ? 'yard' : 'room'][Math.max(0, outs.indexOf(k)) % 2];
        setPose(id, 'idle'); walk(id, d[0], d[1]); continue;
      }
      if (rests.includes(k)) {
        const n = rests.indexOf(k);
        if (out) go(id, 2.0 + n * .5, 1.75, 0, 'idle');               // 園庭のあいだは、木かげのベンチのところ
        else go(id, 9.05, 2.15 + n * .62, -.5, 'floor');
        continue;
      }
      if (evWho.has(id)) {                                            // できごとの子：いまいる所で、こちらを向く
        setPose(id, ev?.pose === 'ears' ? 'ears' : nap ? 'floor' : 'idle'); world.setFace(id, 0); continue;
      }
      if (s.phase === 'prep') { go(id, ...STATIONS.play[id]); continue; }
      if (k.status === 'withdraw') {
        const e = EDGE[id][kind], p = Array.isArray(e[0]) ? e[0] : e;
        go(id, p[0], p[1], p[2] ?? 0, 'huddle'); continue;
      }
      if (kind === 'arrive' && (k.quiet || joined[id])) {              // とうえん：したくをして歩きまわる
        setPose(id, 'idle');
        wait[id] = (wait[id] ?? Math.random() * 3) - dt;
        if (wait[id] <= 0) { wait[id] = 2.5 + Math.random() * 3.5; const free = SPOTS.filter(p => !Object.values(spot).includes(p)); spot[id] = free[Math.floor(Math.random() * free.length)]; }
        if (spot[id]) walk(id, ...spot[id]);
        continue;
      }
      if (joined[id]) { go(id, ...st); continue; }
      const e = EDGE[id][kind];
      if (!Array.isArray(e[0])) { go(id, e[0], e[1], e[2], e[3] === 'huddleLite' ? 'floor' : e[3]); continue; }
      setPose(id, 'idle');                                            // レン：決まった何か所かを、順に歩く
      wait[id] = (wait[id] ?? 0) - dt;
      if (wait[id] <= 0) { wait[id] = 2.2 + Math.random() * 1.8; step[id] = ((step[id] ?? -1) + 1) % e.length; }
      const g = e[step[id]] ?? e[0]; walk(id, g[0], g[1]);
    }
    world.setHelper(!s.kids.some(k => k.status === 'out'));
  };
}
