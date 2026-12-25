// 3Dの教室とキャラクター。外部モデルは使わず、すべてコードで作る。
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// \u5d29\u308c\u305f\u72b6\u614b\u3060\u3051\u540d\u524d\u306e\u6a2a\u306b\u8a18\u53f7\u3092\u51fa\u3059\u3002\u5b89\u5fc3\u611f\u306e\u9ad8\u3044\u30fb\u4f4e\u3044\u306f\u3001\u8db3\u5143\u306e\u8f2a\u3068\u540d\u524d\u306e\u67a0\u306e\u8272\u3067\u51fa\u3059\uff08setRing\uff09
const MARK = { rest:'z', away:'\u2192', down:'\u25bc', panic:'!!', out:'\u2015' };
const RING = { yellow:'#F2D53C', pink:'#F29BC4' };

// room：場面ごとの部屋（保育園は room-hoiku.js）。渡さなければ、下の buildRoom の教室になる
export function createWorld(container, kidsData, supportsData, room = null) {
  const renderer = new THREE.WebGLRenderer({ antialias:true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;   // PCFSoftShadowMap は three 0.187 で廃止された
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#2B3346');
  const hemi = new THREE.HemisphereLight('#FFF6E8', '#8C7A66', 1.5); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#FFF1DC', 2.2);
  sun.position.set(-4, 9, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left:-9, right:9, top:9, bottom:-9, near:.5, far:30 });
  sun.shadow.bias = -0.0005; sun.shadow.radius = 4; scene.add(sun);

  const cam = new THREE.PerspectiveCamera(34, 16/9, .1, 100);
  cam.position.set(5, 6.3, 12.6); cam.lookAt(5, 0.85, 3.4);

  const mat = (c, r=.85) => new THREE.MeshStandardMaterial({ color:c, roughness:r, metalness:0 });
  const rbox = (w,h,d,c,x,y,z,rad=.06,parent=scene) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w,h,d,3,Math.min(rad,w/2,h/2,d/2)), mat(c));
    m.position.set(x,y,z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  };

  // ---------- 教室 ----------
  function buildRoom(){
    for (let i=0;i<10;i++) for (let j=0;j<7;j++) {
      const t = rbox(.98,.1,.98,(i+j)%2?'#D9B98A':'#CDAA78', i+.5,-.05, j+.5,.04); t.castShadow = false;
    }
    rbox(10.4,2.4,.25,'#F1E8D8', 5,1.2,-.12,.1);
    rbox(.25,2.4,7.2,'#E8DECB', -.12,1.2,3.5,.1);
    rbox(.25,2.4,7.2,'#E8DECB', 10.12,1.2,3.5,.1);
    const cub = ['#F2A541','#5AA9E6','#8CC084','#C9A0DC','#E77C7C','#F2D53C','#5FAE6E','#E58FB1'];
    cub.forEach((c,k)=>{ rbox(.56,.9,.45,'#C49A66', 3.3+k*.6,.45,.3,.05); rbox(.4,.28,.05,c, 3.3+k*.6,.62,.53,.03); });
    rbox(4.4,.8,.08,'#C98F5A', 5.4,1.6,.05,.04);                       // 黒板わく
    for (let k=0;k<5;k++) rbox(.6,.5,.06,'#FBF7EE', 3.7+k*.85,1.6,.1,.03);
    for (let k=0;k<3;k++) rbox(.1,1.0,1.4,'#A7D4EE', 9.98,1.4,1.2+k*1.9,.05); // 窓
    rbox(.1,1.8,1.2,'#8A6A43', .02,.9,6.0,.05);                        // ドア
    for (const [x,z] of kidsData.map(k=>k.seat)) {                     // 机といす
      rbox(.95,.07,.62,'#E2BC86', x,.47,z,.035);
      rbox(.85,.36,.5,'#B38A58', x,.26,z-.02,.06);
      rbox(.5,.06,.45,'#7FB2D9', x,.27,z-.78,.03);
      rbox(.5,.45,.06,'#7FB2D9', x,.5,z-1.0,.03);
    }
    rbox(1.3,.72,.6,'#B38A58', 1.9,.36,6.4,.08);                        // 教師机
  }
  const stage = room ? room.build({ THREE, scene, rbox, mat, hemi, sun }) : buildRoom();

  // ---------- 支援カードの置き物 ----------
  const props = {};
  function buildProp(id, x, z) {
    const g = new THREE.Group(); g.position.set(x,0,z); scene.add(g);
    const add = (w,h,d,c,px,py,pz,r=.05,p=g)=>rbox(w,h,d,c,px,py,pz,r,p);
    const put = (geo,c,px,py,pz,rx=0,ry=0,rz=0,p=g,rough=.85) => {
      const m = new THREE.Mesh(geo, mat(c, rough));
      m.position.set(px,py,pz); m.rotation.set(rx,ry,rz);
      m.castShadow = m.receiveShadow = true; p.add(m); return m;
    };

    if (id==='schedule') {                                          // 縦長の青い掲示板に正方形の絵カード4枚（縦並び）
      add(.1,.9,.1,'#6C5A44',0,.45,-.06,.04);
      add(.42,.08,.36,'#6C5A44',0,.04,-.04,.03);
      const b = new THREE.Group(); b.position.set(0,1.22,0); b.rotation.x = -.12; g.add(b);
      add(.62,1.28,.09,'#3E73A0',0,0,0,.06,b);
      const cols = ['#F2D53C','#8CC084','#E58FB1','#5AA9E6'];
      cols.forEach((col,i)=>{
        const cy = .42 - i*.28;
        add(.23,.23,.045,col,0,cy,.06,.03,b);
        if (i===0) put(new THREE.CylinderGeometry(.055,.055,.02,14),'#FBF7EE',0,cy,.085,Math.PI/2,0,0,b);       // 太陽
        if (i===1) { add(.06,.09,.02,'#FBF7EE',-.035,cy,.085,.01,b); add(.06,.09,.02,'#FBF7EE',.035,cy,.085,.01,b); } // 本
        if (i===2) { const p=add(.04,.13,.02,'#FBF7EE',0,cy,.085,.01,b); p.rotation.z=-.55; }                    // えんぴつ
        if (i===3) put(new THREE.CylinderGeometry(.065,.045,.04,14),'#FBF7EE',0,cy-.01,.085,Math.PI/2,0,0,b);    // 給食の器
      });
    }
    if (id==='earmuff') {                                           // 子ども用の丸いイヤーマフ（立てて見やすく）
      const em = new THREE.Group(); em.position.set(-.12,0,0); g.add(em);
      add(.56,.44,.44,'#C49A66',0,.22,0,.05,em);
      const h = new THREE.Group(); h.position.set(0,.46,0); h.rotation.y = .28; em.add(h);
      // 太いヘッドバンド（紺＋内側に水色の差し色）
      put(new THREE.TorusGeometry(.21,.052,12,24,Math.PI),'#2F3A4E',0,.20,0,0,0,0,h);
      put(new THREE.TorusGeometry(.185,.028,10,20,Math.PI),'#5AA9E6',0,.20,.01,0,0,0,h);
      // 左右の丸いカップ（紺の外殻＋水色のクッション）
      [-1,1].forEach(s=>{
        const cup = put(new THREE.SphereGeometry(.125,18,14),'#2F3A4E',s*.22,.15,0,0,0,0,h);
        cup.scale.set(.68,1.12,.95);
        const pad = put(new THREE.TorusGeometry(.095,.036,10,20),'#5AA9E6',s*.17,.15,0,0,Math.PI/2,0,h);
        pad.scale.set(.95,1.15,1);
      });
    }
    if (id==='cooldown') {                                          // 低いついたて2枚＋緑マット＋青いビーズクッション（入口広め）
      add(.11,1.12,2.15,'#9AA8B8',-.92,.56,-.02,.05);
      add(1.92,1.12,.11,'#9AA8B8',0,.56,-1.08,.05);
      add(2.05,.07,1.95,'#A6D7AF',.06,.035,-.04,.04);
      const bean = put(new THREE.SphereGeometry(.52,24,18),'#6FA3D8',.16,.30,-.18);
      bean.scale.set(1.06,.56,1.02);
      const dent = put(new THREE.CylinderGeometry(.22,.22,.06,18),'#5C92C9',.16,.56,-.18);
      dent.castShadow = false;
    }
    if (id==='timetimer') {                                         // 四角い卓上ビジュアルタイマー（赤い3/4扇形・数字なし）
      const tt = new THREE.Group(); tt.position.set(-.18,0,-.05); g.add(tt);
      add(.48,.46,.42,'#C49A66',0,.23,0,.05,tt);
      const body = new THREE.Group(); body.position.set(0,.78,0); body.rotation.set(-.16,.24,0); tt.add(body);
      add(.62,.62,.16,'#B8C5D6',0,0,0,.09,body);                    // クールグレー外枠
      add(.50,.50,.04,'#F0F3F8',0,0,.07,.05,body);                  // オフホワイト文字盤
      const wedge = new THREE.Mesh(new THREE.CircleGeometry(.205,28,Math.PI/2,Math.PI*1.5), mat('#E07A7A',.8));
      wedge.position.set(0,0,.095); body.add(wedge);                // 赤い3/4扇形
      put(new THREE.CylinderGeometry(.045,.045,.045,16),'#8F9EB2',0,0,.105,Math.PI/2,0,0,body); // 中央ノブ
      for (let i=0;i<12;i++) {                                      // 短い目盛り（数字なし）
        const a = i*Math.PI/6;
        const tk = add(.016,.042,.012,'#8F9EB2',Math.sin(a)*.215,Math.cos(a)*.215,.094,.005,body);
        tk.rotation.z = -a;
      }
    }
    if (id==='timer') {                                             // 音で知らせる丸い黄色キッチンタイマー（ベル付き・教師机の上）
      const tm = new THREE.Group(); tm.position.set(.06,.92,0); tm.rotation.set(-.18,.08,0); g.add(tm);
      put(new THREE.CylinderGeometry(.21,.21,.13,26),'#F2D53C',0,0,0,Math.PI/2,0,0,tm,.72); // 丸い黄色本体
      put(new THREE.CylinderGeometry(.065,.075,.075,18),'#F2A541',0,.23,0,0,0,0,tm,.72);    // 上の大きなオレンジボタン
      add(.22,.11,.025,'#9EAFA4',0,-.01,.062,.018,tm);              // 無地の表示窓（数字なし）
      // 右上の小さなベル＋音の弧2本
      const bell = new THREE.Group(); bell.position.set(.17,.17,.02); bell.rotation.z = -.45; tm.add(bell);
      put(new THREE.ConeGeometry(.065,.095,16),'#F2A541',0,.01,0,0,0,0,bell,.72);
      put(new THREE.SphereGeometry(.024,10,8),'#E08928',0,-.04,0,0,0,0,bell,.72);
      put(new THREE.TorusGeometry(.085,.011,8,14,Math.PI*.55),'#F2A541',.03,.04,0,0,0,-.35,bell,.72);
      put(new THREE.TorusGeometry(.125,.011,8,14,Math.PI*.55),'#F2A541',.03,.04,0,0,0,-.35,bell,.72);
    }
    if (id==='blanket') {                                           // たたんだふわふわのうすい黄色の毛布（ボタンに隠れない位置へ微調整）
      const bl = new THREE.Group(); bl.position.set(.38,0,-.42); bl.rotation.y = -.28; g.add(bl);
      add(.68,.12,.52,'#C49A66',0,.06,0,.04,bl);                    // 低いトレイ
      add(.64,.13,.48,'#F6E3A8',0,.17,0,.06,bl);                    // 3層の丸くたたんだ毛布
      add(.62,.13,.46,'#F2D890',.01,.28,0,.06,bl);
      add(.60,.12,.44,'#F6E3A8',-.01,.38,0,.06,bl);
    }
    if (id==='piccard') {                                           // リングでとじた扇形の絵カード束（教師机の左端・立てて見やすく）
      const pc = new THREE.Group(); pc.position.set(-.08,.90,.02); pc.rotation.set(-.22,.18,0); g.add(pc);
      [-.32,0,.32].forEach((rot,i)=>{
        const c = new THREE.Group(); c.position.set((i-1)*.045,0,(i-1)*.025); c.rotation.z = -rot; pc.add(c);
        add(.28,.34,.024,'#5AA9E6',0,0,0,.025,c);                   // 水色のふち
        add(.22,.28,.028,'#FBF7EE',0,0,.003,.018,c);                // クリーム白カード面
        if (i===2) {                                                // 一番前にシンプルな青いコップ記号
          add(.09,.10,.015,'#5AA9E6',-.01,-.01,.02,.015,c);
          put(new THREE.TorusGeometry(.032,.011,8,14,Math.PI),'#5AA9E6',.04,-.01,.02,0,0,-Math.PI/2,c);
        }
      });
      put(new THREE.TorusGeometry(.065,.018,10,20),'#8E9AAB',-.12,.14,.04,0,.25,0,pc,.65); // グレーのリング
    }
    if (id==='sticker') {                                           // シール台紙（クリーム台紙＋ベージュ枠＋丸シール6枚＋1枚めくれ）
      add(.09,.82,.09,'#6C5A44',0,.41,-.05,.03);
      const st = new THREE.Group(); st.position.set(0,1.12,0); st.rotation.x = -.12; g.add(st);
      add(.56,.74,.06,'#C9B99F',0,0,0,.05,st);                      // ベージュ外枠
      add(.48,.66,.04,'#F4EFE4',0,0,.025,.04,st);                   // クリーム台紙
      const scols = ['#F2D53C','#E58FB1','#E58FB1','#8CC084','#F2D53C','#E58FB1'];
      scols.forEach((col,i)=>{
        const sx = (i%2===0 ? -.11 : .11), sy = .19 - Math.floor(i/2)*.19;
        const m = put(new THREE.CylinderGeometry(.075,.075,.022,18),col,sx,sy,.055,Math.PI/2,0,0,st);
        if (i===5) { m.rotation.x = Math.PI/2 - .28; m.position.z = .072; } // 右下1枚が少しめくれている
        put(new THREE.SphereGeometry(.024,10,8),'#FBF7EE',sx,sy,.068,0,0,0,st);
      });
    }
    if (id==='promise') {                                           // クリップボードの約束カード（ハルトの頭と重ならない位置へ微調整）
      const pr = new THREE.Group(); pr.position.set(-.58,0,-.52); g.add(pr);
      add(.09,.82,.09,'#6C5A44',0,.41,-.05,.03,pr);
      const bd = new THREE.Group(); bd.position.set(0,1.14,0); bd.rotation.set(-.12,.16,0); pr.add(bd);
      add(.56,.74,.06,'#C49A66',0,0,0,.045,bd);                     // 木のクリップボード
      add(.44,.58,.03,'#FBF7EE',0,-.02,.035,.02,bd);                // 白カード
      add(.22,.08,.045,'#9AA8B8',0,.34,.05,.02,bd);                 // 上部クリップ
      ['#E88F7A','#F2D53C','#E58FB1'].forEach((col,i)=>{
        const py = .15 - i*.17;
        add(.10,.10,.018,col,-.10,py,.055,.02,bd);                  // 左：約束の絵記号
        put(new THREE.CylinderGeometry(.055,.055,.018,16),'#8CC084',.10,py,.055,Math.PI/2,0,0,bd); // 右：緑丸チェック
        add(.045,.016,.012,'#FBF7EE',.10,py,.066,.004,bd);
      });
    }
    if (id==='bigbook') {                                           // 大きな開いた拡大教科書＋となりに小さな開いた教科書
      const bb = new THREE.Group(); bb.position.set(-.38,0,-.22); g.add(bb);
      add(.98,.46,.62,'#B38A58',0,.23,0,.05,bb);                    // 台
      // 大きな拡大教科書（左）
      const big = new THREE.Group(); big.position.set(-.14,.47,-.02); big.rotation.set(.18,.08,0); bb.add(big);
      add(.58,.03,.44,'#3E73A0',0,0,0,.02,big);
      const bl = add(.26,.03,.40,'#FBF7EE',-.14,.025,0,.015,big); bl.rotation.z = .07;
      const br = add(.26,.03,.40,'#FBF7EE', .14,.025,0,.015,big); br.rotation.z = -.07;
      // ページ上の太い灰色線＋緑の木と黄色の太陽（文字なし）
      for (let i=0;i<3;i++) add(.18,.012,.024,'#9AA4B0',-.14,.045,-.12+i*.055,.005,big);
      add(.10,.014,.09,'#8CC084',-.16,.046,.08,.015,big);
      put(new THREE.CylinderGeometry(.032,.032,.014,12),'#F2D53C',-.08,.046,.07,0,0,0,big);
      for (let i=0;i<5;i++) add(.18,.012,.024,'#9AA4B0',.14,.045,-.12+i*.058,.005,big);
      // となりの小さなふつうの教科書（右）
      const sm = new THREE.Group(); sm.position.set(.30,.48,.08); sm.rotation.set(.18,-.12,0); bb.add(sm);
      add(.28,.025,.22,'#3E73A0',0,0,0,.015,sm);
      const sl = add(.125,.022,.19,'#FBF7EE',-.065,.02,0,.01,sm); sl.rotation.z = .07;
      const sr = add(.125,.022,.19,'#FBF7EE', .065,.02,0,.01,sm); sr.rotation.z = -.07;
      for (let i=0;i<4;i++) {
        add(.08,.008,.012,'#A6B0BC',-.065,.034,-.055+i*.036,.004,sm);
        add(.08,.008,.012,'#A6B0BC', .065,.034,-.055+i*.036,.004,sm);
      }
    }
    if (id==='seat') {                                              // 水色の低いついたて＋子ども用の机といす1組
      add(.09,.98,1.15,'#7FB2D9',-.62,.49,-.22,.04);                // 視覚刺激を遮る水色のついたて（左側）
      add(.95,.07,.62,'#E2BC86',0,.47,0,.035); add(.85,.36,.5,'#B38A58',0,.26,-.02,.06);
      add(.5,.06,.45,'#7FB2D9',0,.27,-.78,.03); add(.5,.45,.06,'#7FB2D9',0,.5,-1.0,.03);
    }
    if (id==='taskbox') {                                           // 開いた木のかご＋少量の色分け課題カードとブロック
      const tb = new THREE.Group(); tb.position.set(-.18,0,-.18); g.add(tb);
      add(.86,.08,.62,'#C49A66',0,.04,0,.03,tb);                    // 底板
      add(.86,.44,.07,'#C49A66',0,.26,-.28,.03,tb);                 // 奥壁
      add(.86,.44,.07,'#C49A66',0,.26, .28,.03,tb);                 // 手前壁
      add(.07,.44,.62,'#C49A66',-.40,.26,0,.03,tb);                 // 左壁
      add(.07,.44,.62,'#C49A66', .40,.26,0,.03,tb);                 // 右壁
      // 中身：少量の色分け課題カード2枚＋小さなブロック3個
      const c1 = add(.28,.34,.04,'#F2D53C',-.17,.30,.04,.02,tb); c1.rotation.x = -.25;
      const c2 = add(.28,.36,.04,'#5AA9E6',-.11,.33,-.06,.02,tb); c2.rotation.x = -.22;
      add(.16,.16,.16,'#8CC084',.16,.16,-.06,.03,tb);
      add(.15,.15,.15,'#E58FB1',.22,.15,.11,.03,tb);
      add(.13,.13,.13,'#F2D53C',.06,.14,.14,.025,tb);
    }
    room?.props?.[id]?.({ g, add, put, THREE });                    // 場面だけの置き物（保育園の足がたマークなど）
    g.visible = false; props[id] = g; return g;
  }
  supportsData.forEach(s => buildProp(s.id, s.spot[0], s.spot[1]));

  // ---------- 人 ----------
  function markSprite() {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 72;
    const tex = new THREE.CanvasTexture(cv);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map:tex, transparent:true, depthTest:false }));
    sp.scale.set(1.5,.42,1); sp.renderOrder = 10;
    return { sp, draw(name, mk, color) {
      const c = cv.getContext('2d'); c.clearRect(0,0,256,72);
      c.font = 'bold 30px "Hiragino Maru Gothic ProN","Yu Gothic UI",sans-serif';
      c.textBaseline = 'middle';
      const label = mk ? `${name} ${mk}` : name;
      const w = c.measureText(label).width + 28;
      c.fillStyle = 'rgba(16,22,36,.82)'; c.strokeStyle = color || '#8FB7EE'; c.lineWidth = 3;
      const x0 = 128 - w/2;
      c.beginPath(); c.roundRect(x0, 10, w, 52, 26); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(label, 128, 37);
      tex.needsUpdate = true;
    }};
  }

  function makePerson(look, adult=false) {
    const g = new THREE.Group();
    const S = adult ? 1.20 : look.size ?? 1.0;
    const skin = mat(look.skin, .75), hair = mat(look.hair, .8), shirt = mat(look.shirt, .85);
    const part = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x,y,z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    const body = part(new RoundedBoxGeometry(.46,.44,.32,3,.12), shirt, 0, .40, 0);
    // 首から上はひとまとめ。うなずきや首かしげをまとめて動かせる
    const hgrp = new THREE.Group(); hgrp.position.set(0,.88,0); g.add(hgrp);
    const head = new THREE.Mesh(new THREE.SphereGeometry(.29,24,18), skin);
    head.castShadow = head.receiveShadow = true; head.scale.set(1,.96,.92); hgrp.add(head);
    // 髪
    const hg = new THREE.Group(); hgrp.add(hg);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(.305,24,18,0,Math.PI*2,0,Math.PI*0.42), hair);
    cap.scale.set(1,1.02,.98); cap.position.z = -.012; cap.castShadow = true; hg.add(cap);
    const back = new THREE.Mesh(new THREE.SphereGeometry(.30,20,16,Math.PI,Math.PI,0,Math.PI*0.78), hair);
    back.scale.set(1,1,.98); back.castShadow = true; hg.add(back);
    const tuft = (x,y,z,r)=>{ const o=new THREE.Mesh(new THREE.SphereGeometry(r,14,12),hair); o.position.set(x,y,z); o.castShadow=true; hg.add(o); return o; };
    if (look.style==='twin') { tuft(-.3,-.05,-.02,.13); tuft(.3,-.05,-.02,.13); }
    if (look.style==='pony') tuft(0,-.06,-.28,.16);
    if (look.style==='long') { const o=tuft(0,-.22,-.1,.26); o.scale.set(1,1.2,.7); }
    if (look.style==='bob')  { tuft(-.27,-.14,-.02,.14); tuft(.27,-.14,-.02,.14); }
    if (look.style==='bun')  { tuft(-.18,.27,-.02,.115); tuft(.18,.27,-.02,.115); }
    if (look.style==='mush') { const o=tuft(0,.05,-.02,.30); o.scale.set(1.06,.78,1.02); }
    if (look.style==='spike'){ tuft(0,.2,0,.12); tuft(-.14,.17,.04,.09); tuft(.14,.17,.04,.09); }
    // 顔
    const eye = m => new THREE.Mesh(new THREE.SphereGeometry(.055,14,12), m);
    const dark = mat('#2A2430',.4);
    const eL = eye(dark), eR = eye(dark);
    eL.position.set(-.108,-.02,.25); eR.position.set(.108,-.02,.25); hgrp.add(eL,eR);
    const mouth = new THREE.Mesh(new RoundedBoxGeometry(.085,.032,.03,2,.012), dark);
    mouth.position.set(0,-.115,.263); hgrp.add(mouth);
    // 手足
    const limb = (m,r,len) => new THREE.Mesh(new THREE.CapsuleGeometry(r,len,6,10), m);
    const aL = limb(skin,.062,.26), aR = limb(skin,.062,.26);
    aL.position.set(-.27,.46,0); aR.position.set(.27,.46,0);
    const legM = mat('#44506B',.85);
    const lL = limb(legM,.075,.16), lR = limb(legM,.075,.16);
    lL.position.set(-.12,.12,0); lR.position.set(.12,.12,0);
    [aL,aR,lL,lR].forEach(o=>{ o.castShadow = o.receiveShadow = true; g.add(o); });
    g.scale.setScalar(S);
    return { g, head, hgrp, hg, eL, eR, mouth, aL, aR, lL, lR, S };
  }

  const people = {};
  function addKid(k) {
    const p = makePerson(room ? { ...k.look, size:room.sizeOf(k) } : k.look);
    const m = markSprite();
    m.sp.position.set(0,1.42,0); p.g.add(m.sp); m.draw(k.name,'', '#8FB7EE');
    scene.add(p.g);
    const home = [k.seat[0], k.seat[1]-.78];
    // 足元の輪は体に付けず床に置く。座ると体が持ち上がるので、体に付けると宙に浮く
    const ring = new THREE.Mesh(new THREE.RingGeometry(.34,.42,36),
      new THREE.MeshBasicMaterial({ color:RING.yellow, transparent:true, opacity:.8, depthWrite:false }));
    ring.rotation.x = -Math.PI/2; ring.position.y = room ? .06 : .015; ring.visible = false; scene.add(ring);
    people[k.id] = { ...p, mark:m, ring, ringKind:null, name:k.name, home, pos:[...home], target:null, pose:'sit', sitY: room ? .20 * p.S : .20, baseFace:0, lift:0,
                     t:Math.random()*6, ph:Math.random()*6.28, spd:.85+Math.random()*.5 };
    setPose(k.id,'sit');
  }
  kidsData.forEach(addKid);

  // 大人（担任・支援員）
  const teacher = makePerson({ skin:'#F2C9A0', hair:'#2E2A28', style:'bob', shirt:'#4C7A93' }, true);
  const T0 = room ? room.teacher.play : { x:2.9, z:5.9, span:1.25 };
  teacher.g.position.set(T0.x,0,T0.z); teacher.g.rotation.y = Math.PI; scene.add(teacher.g);
  const helper = makePerson({ skin:'#EFC79C', hair:'#3A3330', style:'short', shirt:'#9AA8B8' }, true);
  helper.g.position.set(8.35,0,1.35); scene.add(helper.g);
  const adults = [
    { ...teacher, base:[T0.x,T0.z], span:T0.span, rate:.42, face:T0.face ?? Math.PI, t:0 },
  ];

  // 支援員の巡回AI（机のあいだを歩き、子の横で少しかがんでのぞき込み・うなずき・指さし、ときどき前で教室を見わたす）
  // 家具・子ども・12種の小物すべてにめり込まない安全な通路レーン（z=1.72, z=3.66, x=4.20, x=6.00）のみを通る
  const HELPER_SPOTS = {
    haruto: { x:4.20, z:2.55, lx:3.3, lz:3.0, laneZ:1.72 },
    yui:    { x:4.20, z:2.55, lx:5.1, lz:3.0, laneZ:1.72 },
    kei:    { x:6.00, z:2.55, lx:6.9, lz:3.0, laneZ:1.72 },
    sou:    { x:4.20, z:4.55, lx:3.3, lz:5.0, laneZ:3.66 },
    mei:    { x:6.00, z:4.55, lx:5.1, lz:5.0, laneZ:3.66 },
    rin:    { x:6.00, z:4.55, lx:6.9, lz:5.0, laneZ:3.66 },
  };
  const HELPER_HOME = room ? room.helperHome('play') : { x:8.35, z:1.35 };
  const hAi = {
    x: HELPER_HOME.x, z: HELPER_HOME.z, yaw: 0,
    state: 'scan', timer: 2.2, animT: 0, visits: 0, lastKid: null, kidId: null,
    goalFace: 0, action: 'nod',
    wpX: [0,0,0,0], wpZ: [0,0,0,0], wpLen: 0, wpIdx: 0,
  };
  // 保育園：通るのは時間ごとの1本の通り道（lane）だけ。子どもの近くまで横に歩いて、そちらを向く
  let helperKind = 'play';
  const helperSpot = id => {
    if (!room) return HELPER_SPOTS[id];
    const p = people[id], h = room.helperSpot(helperKind, p.home);
    return { x:h.x, z:h.z, lx:p.home[0], lz:p.home[1], laneZ:h.z };
  };
  function kidPresent(id) {
    const p = people[id];
    if (!p || !p.g.visible) return false;
    return Math.hypot(p.pos[0]-p.home[0], p.pos[1]-p.home[1]) < .35;
  }
  function helperRouteTo(tx, tz, targetLaneZ) {
    // 毎フレーム new しないため固定バッファ wpX / wpZ に経路を積む
    let n = 0;
    if (room) {                                                     // 先に通り道へ出てから、横に動く
      hAi.wpX[0] = hAi.x; hAi.wpZ[0] = tz; hAi.wpX[1] = tx; hAi.wpZ[1] = tz; hAi.wpLen = 2; hAi.wpIdx = 0; return;
    }
    const curLaneZ = hAi.z > 3.1 ? 3.66 : 1.72;
    const push = (px, pz) => {
      if (n > 0 && Math.hypot(hAi.wpX[n-1]-px, hAi.wpZ[n-1]-pz) < .08) return;
      hAi.wpX[n] = px; hAi.wpZ[n] = pz; n++;
    };
    if (Math.abs(hAi.z - curLaneZ) > .15) push(hAi.x, curLaneZ);
    if (Math.abs(curLaneZ - targetLaneZ) > .2) {
      const bridgeX = Math.abs(tx - 4.20) < Math.abs(tx - 6.00) ? 4.20 : 6.00;
      push(bridgeX, curLaneZ);
      push(bridgeX, targetLaneZ);
    }
    push(tx, targetLaneZ);
    push(tx, tz);
    hAi.wpLen = n; hAi.wpIdx = 0;
  }
  function helperPickNext() {
    const avail = [];
    for (const id in room ? people : HELPER_SPOTS) if (kidPresent(id)) avail.push(id);
    // 2〜3人まわったら一度前方へ戻って教室を見わたす
    const goScan = !avail.length || (hAi.visits >= 2 && (hAi.visits >= 3 || Math.random() < .5));
    if (goScan) {
      hAi.visits = 0; hAi.kidId = null; hAi.state = 'walk_scan';
      const hm = room ? room.helperHome(helperKind) : HELPER_HOME;
      helperRouteTo(hm.x, hm.z, 1.72);
      return;
    }
    const pool = avail.length > 1 ? avail.filter(id => id !== hAi.lastKid) : avail;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const sp = helperSpot(pick);
    hAi.kidId = pick; hAi.lastKid = pick; hAi.visits++;
    hAi.goalFace = Math.atan2(sp.lx - sp.x, sp.lz - sp.z);
    hAi.action = Math.random() < .5 ? 'point' : 'nod';
    hAi.state = 'walk_kid';
    helperRouteTo(sp.x, sp.z, sp.laneZ);
  }
  function stepHelper(dt) {
    if (!helper.g.visible) return;
    hAi.animT += dt;
    const lerpAngle = (a, b, f) => {
      let d = (b - a + Math.PI * 3) % (Math.PI * 2) - Math.PI;
      return a + d * Math.min(1, f);
    };
    if (hAi.state === 'walk_kid' || hAi.state === 'walk_scan') {
      if (hAi.state === 'walk_kid' && hAi.kidId && !kidPresent(hAi.kidId)) { helperPickNext(); return; }
      const tx = hAi.wpX[hAi.wpIdx], tz = hAi.wpZ[hAi.wpIdx];
      const dx = tx - hAi.x, dz = tz - hAi.z;
      const dist = Math.hypot(dx, dz);
      if (dist > .06) {
        const v = Math.min(.92 * dt, dist);
        hAi.x += dx / dist * v; hAi.z += dz / dist * v;
        hAi.yaw = lerpAngle(hAi.yaw, Math.atan2(dx, dz), dt * 6);
        helper.g.position.set(hAi.x, Math.abs(Math.sin(hAi.animT * 5.2)) * .03, hAi.z);
        helper.g.rotation.set(0, hAi.yaw, 0);
        helper.lL.rotation.x =  Math.sin(hAi.animT * 5.2) * .45;
        helper.lR.rotation.x = -Math.sin(hAi.animT * 5.2) * .45;
        helper.aL.rotation.x = -Math.sin(hAi.animT * 5.2) * .36;
        helper.aR.rotation.x =  Math.sin(hAi.animT * 5.2) * .36;
        helper.hgrp.rotation.set(0, 0, Math.sin(hAi.animT * 1.1) * .04);
      } else {
        hAi.wpIdx++;
        if (hAi.wpIdx >= hAi.wpLen) {
          if (hAi.state === 'walk_kid') { hAi.state = 'lean'; hAi.timer = 2.6 + Math.random() * 1.4; hAi.animT = 0; }
          else { hAi.state = 'scan'; hAi.timer = 2.8 + Math.random() * 1.2; hAi.animT = 0; }
        }
      }
    } else if (hAi.state === 'lean') {
      if (hAi.kidId && !kidPresent(hAi.kidId)) { helperPickNext(); return; }
      hAi.timer -= dt;
      hAi.yaw = lerpAngle(hAi.yaw, hAi.goalFace, dt * 6);
      helper.g.position.set(hAi.x, 0, hAi.z);
      // 少しかがんでのぞき込む（前傾）＋うなずき／机を指さす
      helper.g.rotation.set(.18, hAi.yaw, 0);
      helper.lL.rotation.x = helper.lR.rotation.x = 0;
      const nod = Math.sin(hAi.animT * 3.6) * .12;
      helper.hgrp.rotation.set(.26 + (hAi.action === 'nod' ? nod : nod * .45), 0, 0);
      if (hAi.action === 'point') {
        helper.aR.rotation.x = -.95 + Math.sin(hAi.animT * 2.8) * .12;  // 机を指さす
        helper.aL.rotation.x = -.25;
      } else {
        helper.aL.rotation.x = -.35;
        helper.aR.rotation.x = -.35;
      }
      if (hAi.timer <= 0) helperPickNext();
    } else {                                                          // scan: 元の位置で教室を見わたす
      hAi.timer -= dt;
      hAi.yaw = lerpAngle(hAi.yaw, -.25, dt * 4);
      helper.g.position.set(hAi.x, Math.sin(hAi.animT * 1.4) * .008, hAi.z);
      helper.g.rotation.set(0, hAi.yaw, 0);
      helper.lL.rotation.x = helper.lR.rotation.x = 0;
      helper.aL.rotation.x = Math.sin(hAi.animT * 1.2) * .08;
      helper.aR.rotation.x = -Math.sin(hAi.animT * 1.2) * .08;
      helper.hgrp.rotation.set(.04, Math.sin(hAi.animT * 1.25) * .48, 0); // 頭を左右に向けて見わたす
      if (hAi.timer <= 0) helperPickNext();
    }
  }

  function setPose(id, pose) {
    const p = people[id]; if (!p) return; p.pose = pose;
    const sit = pose === 'sit' || pose === 'down';
    const low = pose === 'floor' || pose === 'huddle';                // 床にすわる・ひざをかかえる（保育園）
    p.lL.rotation.x = p.lR.rotation.x = sit || low ? -Math.PI/2 : 0;
    p.lL.position.set(-.12, sit ? .30 : low ? .26 : .12, sit ? .14 : low ? .16 : 0);
    p.lR.position.set( .12, sit ? .30 : low ? .26 : .12, sit ? .14 : low ? .16 : 0);
    p.g.position.y = sit ? p.sitY : 0;
    p.eL.scale.y = p.eR.scale.y = pose === 'sleep' ? .14 : 1;          // 寝ている子は目をとじる
    if (pose !== 'sleep') { p.g.rotation.x = 0; p.mark.sp.position.set(0, 1.42, 0); }
    else {                                                            // あおむけに寝る。頭は奥（-z）
      p.g.rotation.set(-Math.PI/2, 0, 0); p.mark.sp.position.set(0, .95, .62);
      p.aL.rotation.set(0,0,0); p.aR.rotation.set(0,0,0);
    }
    const ears = pose === 'ears';
    p.aL.rotation.z = ears ? -2.1 : 0; p.aR.rotation.z = ears ? 2.1 : 0;
    p.aL.position.set(ears?-.22:-.27, ears?.74:.46, ears?.02:0);
    p.aR.position.set(ears? .22: .27, ears?.74:.46, ears?.02:0);
  }

  function walkTo(id, x, z) { const p = people[id]; if (p) p.target = [x,z]; }
  // 立ち止まったときに向く方向（ラジアン）。null で ふつう（0＝教室の前を向く）に戻す。
  // 朝の会で前に出た日直を、みんなのほうへ向かせるのに使う。
  function setFace(id, a) { const p = people[id]; if (!p) return; p.face = a; if (!p.target) p.g.rotation.y = a ?? 0; }
  function placeAt(id, x, z) { const p = people[id]; if (!p) return; p.pos = [x,z]; p.target = null; p.g.position.x = x; p.g.position.z = z; }
  // 保育園：その子の いまの場所と向き。home を動かすので、atHome・支援員の動きも付いてくる
  function setHome(id, x, z, face = 0) {
    const p = people[id]; if (!p) return;
    p.home = [x, z]; p.baseFace = face; p.face = face;
  }
  function setLift(id, y) { const p = people[id]; if (p) p.lift = y; }     // ふとんの上など、床より高いところ
  // 時間が変わったとき：家具を入れ替え、先生と支援員の場所も変える。jump なら子どもも一気に移す（園庭への出入り）
  let roomKind = null;
  function setRoom(kind) {
    if (!room || roomKind === kind) return;
    const moved = roomKind !== null && room.setOf(roomKind) !== room.setOf(kind);
    roomKind = kind; helperKind = kind;
    stage.setKind(kind);
    for (const s of supportsData) {                                 // 置き物も、その時間の家具とぶつからない場所へ
      const [x, z] = room.propAt(s.id, kind) ?? s.spot; props[s.id].position.set(x, 0, z);
    }
    const t = room.teacher[kind] ?? room.teacher.play, a = adults[0];
    a.base = [t.x, t.z]; a.span = t.span; a.face = t.face ?? Math.PI;
    a.g.position.z = t.z;
    const hm = room.helperHome(kind);
    if (moved) { hAi.x = hm.x; hAi.z = hm.z; }                       // 家具が入れ替わる瞬間に移す（歩かせると、机やふとんを突きぬける）
    hAi.kidId = null; hAi.visits = 0; hAi.state = 'walk_scan'; helperRouteTo(hm.x, hm.z, 1.72);
    ringY = room.ringY?.[kind] ?? .06;
  }
  let ringY = .06;
  function goHome(id) { const p = people[id]; if (p) walkTo(id, p.home[0], p.home[1]); }
  function atHome(id) { const p = people[id]; return Math.hypot(p.pos[0]-p.home[0], p.pos[1]-p.home[1]) < .12; }
  function setVisible(id, on) { const p = people[id]; if (p) p.g.visible = on; }
  function setHelper(on) { helper.g.visible = on; }
  function setMark(id, key, color) { const p = people[id]; if (p) p.mark.draw(p.name, MARK[key] || '', color); }
  function setProps(ids) { for (const k in props) props[k].visible = ids.includes(k); }
  // 足元の輪（安心感の高い・低いの目印）。kind は 'yellow' | 'pink' | null
  function setRing(id, kind) {
    const p = people[id]; if (!p || p.ringKind === kind) return;
    p.ringKind = kind;
    if (kind) p.ring.material.color.set(RING[kind]);
  }

  function anim(p, dt, moving) {
    p.t += dt;
    if (p.pose === 'down') {                                       // ふさぎ込み：机に伏せる
      p.g.position.y = .20;
      p.hgrp.rotation.x = .62; p.hgrp.rotation.z = Math.sin(p.t*.5+p.ph)*.02;
      p.aL.rotation.x = -1.35; p.aR.rotation.x = -1.35;
      p.aL.rotation.z = .35;   p.aR.rotation.z = -.35;
      p.g.rotation.y = p.baseFace;
    } else if (p.pose === 'huddle') {                              // ひざをかかえて、顔をふせる
      p.g.position.y = -.15 * p.S + p.lift;
      p.hgrp.rotation.x = .72; p.hgrp.rotation.z = Math.sin(p.t*.5+p.ph)*.02;
      p.aL.rotation.x = p.aR.rotation.x = -1.2;
      p.aL.rotation.z = .4; p.aR.rotation.z = -.4;
      if (!moving) p.g.rotation.y = p.baseFace;
    } else if (p.pose === 'floor') {                               // 床にすわって、聞く・見る・遊ぶ
      p.g.position.y = -.15 * p.S + p.lift + Math.sin(p.t*1.8)*.005;
      const w = Math.max(0, Math.sin(p.t * .4 * p.spd + p.ph));
      p.aL.rotation.x = -.75 + Math.sin(p.t*1.4+p.ph)*.08; p.aR.rotation.x = -.75 + Math.sin(p.t*3.4*p.spd+p.ph)*.3*w;
      p.aL.rotation.z = p.aR.rotation.z = 0; p.aR.position.x = .27;
      p.hgrp.rotation.x = .06 + .1*w; p.hgrp.rotation.z = Math.sin(p.t*.7+p.ph)*.07;
      if (!moving) p.g.rotation.y = p.baseFace + Math.sin(p.t*.42+p.ph)*.08;
    } else if (p.pose === 'sleep') {                               // 寝息
      p.g.rotation.set(-Math.PI/2, 0, 0);
      p.g.position.y = .30 * p.S + p.lift + Math.sin(p.t*1.1+p.ph)*.008;
      p.hgrp.rotation.set(0, 0, Math.sin(p.t*.12+p.ph)*.25);
    } else if (p.pose === 'dance') {                               // リズム：その場で体をゆらして、足ぶみ
      const b = p.t * 4.2;
      p.g.position.y = Math.abs(Math.sin(b))*.06;
      p.lL.rotation.x = Math.max(0, Math.sin(b))*-.7; p.lR.rotation.x = Math.max(0, -Math.sin(b))*-.7;
      p.aL.rotation.x = -.9 + Math.sin(b)*.7; p.aR.rotation.x = -.9 - Math.sin(b)*.7;
      p.aL.rotation.z = p.aR.rotation.z = 0;
      p.hgrp.rotation.set(0, 0, Math.sin(b*.5)*.12);
      p.g.rotation.y = p.baseFace;
    } else if (p.pose === 'sit') {
      const w = Math.max(0, Math.sin(p.t * .33 * p.spd + p.ph));   // 書く → 少し休む をくり返す
      const q = p.t * 4.4 * p.spd + p.ph;
      p.g.position.y = p.sitY + Math.sin(p.t*1.8)*.006;
      p.aL.rotation.x = -1.05 + Math.sin(p.t*1.6 + p.ph)*.07;      // 紙をおさえる手
      p.aR.rotation.x = -1.15 + Math.sin(q)*.34*w;                 // 書く手
      p.aR.rotation.z =  Math.sin(q*.7)*.16*w;
      p.aR.position.x = .27 - .05*w;
      p.hgrp.rotation.x = .10 + .10*w + Math.sin(p.t*1.1+p.ph)*.03;
      p.hgrp.rotation.z = Math.sin(p.t*.7+p.ph)*.05;
      p.g.rotation.y = p.baseFace + Math.sin(p.t*.42+p.ph)*.06;
    } else if (moving) {
      p.lL.rotation.x = Math.sin(p.t*9)*.6; p.lR.rotation.x = -Math.sin(p.t*9)*.6;
      p.aL.rotation.x = -Math.sin(p.t*9)*.5; p.aR.rotation.x = Math.sin(p.t*9)*.5;
      p.g.position.y = Math.abs(Math.sin(p.t*9))*.04;
    } else if (p.pose === 'ears') {
      p.g.position.y = Math.abs(Math.sin(p.t*6))*.02;
      p.hgrp.rotation.z = Math.sin(p.t*5)*.06;
      p.hgrp.rotation.x = -.06;
    } else {
      p.lL.rotation.x = p.lR.rotation.x = 0;
      p.aL.rotation.x = Math.sin(p.t*1.5+p.ph)*.12; p.aR.rotation.x = -Math.sin(p.t*1.5+p.ph)*.12;
      p.aR.rotation.z = 0; p.aR.position.x = .27;
      p.g.position.y = Math.sin(p.t*1.6)*.01;
      p.hgrp.rotation.x = Math.sin(p.t*.9+p.ph)*.05;
      p.hgrp.rotation.z = Math.sin(p.t*.6+p.ph)*.06;
    }
  }

  function step(dt) {
    for (const id in people) {
      const p = people[id];
      let moving = false;
      if (p.target && p.pose !== 'sit') {
        const dx = p.target[0]-p.pos[0], dz = p.target[1]-p.pos[1];
        const d = Math.hypot(dx,dz);
        if (d > .08) {
          const v = Math.min(2.2*dt, d);
          p.pos[0] += dx/d*v; p.pos[1] += dz/d*v; moving = true;
          p.g.rotation.y = Math.atan2(dx, dz);
        } else { p.target = null; p.g.rotation.y = p.face ?? 0; }
      }
      p.g.position.x = p.pos[0]; p.g.position.z = p.pos[1];
      if (p.ring) { p.ring.position.x = p.pos[0]; p.ring.position.z = p.pos[1]; if (room) p.ring.position.y = ringY; p.ring.visible = !!p.ringKind && p.g.visible; }
      anim(p, dt, moving);
    }
    for (const a of adults) {
      a.t += dt;
      const x = a.base[0] + Math.sin(a.t * a.rate) * a.span;      // 左右にゆっくり歩く
      const v = Math.cos(a.t * a.rate) * a.span * a.rate;         // 進む向きと速さ
      a.g.position.x = x;
      a.g.rotation.y = a.face + (v > 0 ? -.35 : .35) * Math.min(1, Math.abs(v)*3);
      const w = Math.min(1, Math.abs(v) * 4);
      a.lL.rotation.x =  Math.sin(a.t*3.2)*.42*w;
      a.lR.rotation.x = -Math.sin(a.t*3.2)*.42*w;
      a.aL.rotation.x = -Math.sin(a.t*3.2)*.34*w + Math.sin(a.t*1.3)*.1*(1-w);
      a.aR.rotation.x =  Math.sin(a.t*3.2)*.34*w - Math.sin(a.t*1.3)*.1*(1-w);
      a.g.position.y = Math.abs(Math.sin(a.t*3.2))*.03*w + Math.sin(a.t*1.5)*.012*(1-w);
      a.hgrp.rotation.z = Math.sin(a.t*.8)*.05;
    }
    stepHelper(dt);
    stage?.step?.(dt, people);
  }

  function render() { renderer.render(scene, cam); }

  // 教室の左右が、どんな縦横比の画面でも必ず入るようにする。
  // 基準は「横長 1.6 の画面に FOV 34° で見たときの横の広さ」。それより縦長なら、
  //   ① まず画角を広げる（60° まで。それ以上はゆがんで見える）
  //   ② それでも足りなければ、カメラを視線の向きのまま後ろへ下げる
  // 縦にとても長い画面（タブレットのたて持ち・一部のスマホ）では、②がないと左右が切れていた。
  const FOV = 34, WIDE = 1.6, FOV_MAX = 60;
  const LOOK = new THREE.Vector3(5, 0.85, 3.4), BACK = cam.position.clone().sub(LOOK);
  const deg = r => r * 180 / Math.PI, rad = d => d * Math.PI / 180;
  const HALF_W = Math.tan(rad(FOV / 2)) * WIDE;  // 基準の横の広さ（tan で持つ）
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    const a = w / h;
    let fov = FOV, back = 1;
    if (a < WIDE) {
      fov = 2 * deg(Math.atan(HALF_W / a));
      if (fov > FOV_MAX) {
        fov = FOV_MAX;
        back = HALF_W / (Math.tan(rad(FOV_MAX / 2)) * a);   // 横の広さが基準と同じになるまで下がる
      }
    }
    cam.position.copy(LOOK).addScaledVector(BACK, back); cam.lookAt(LOOK);
    cam.fov = fov;
    renderer.setSize(w, h, false); cam.aspect = a; cam.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();
  // スマホでは準備→授業で教室の高さが変わる（窓の大きさは変わらない）。それにも付いていく
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(container);

  // 画面上の位置（スポット用）
  function screenOf(id) {
    const p = people[id]; if (!p) return null;
    const v = new THREE.Vector3(p.pos[0], 1.3, p.pos[1]).project(cam);
    return { x:(v.x+1)/2*container.clientWidth, y:(1-v.y)/2*container.clientHeight };
  }

  // 画面のその位置にいちばん近い子（指で押すので、だいたい合っていれば拾う）
  function pick(x, y, reach = 46) {
    let best = null, bd = reach;
    for (const id of Object.keys(people)) {
      if (!kidsData.some(k => k.id === id) || !people[id].g.visible) continue;
      const p = screenOf(id); if (!p) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bd) { bd = d; best = id; }
    }
    return best;
  }

  return { step, render, resize, setPose, setMark, setRing, setProps, walkTo, placeAt, goHome, atHome, setFace,
           screenOf, setVisible, setHelper, pick, people, setHome, setLift, setRoom };
}
