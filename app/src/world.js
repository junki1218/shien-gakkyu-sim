// 3Dの教室とキャラクター。外部モデルは使わず、すべてコードで作る。
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// \u5d29\u308c\u305f\u72b6\u614b\u3060\u3051\u540d\u524d\u306e\u6a2a\u306b\u8a18\u53f7\u3092\u51fa\u3059\u3002\u5b89\u5fc3\u611f\u306e\u9ad8\u3044\u30fb\u4f4e\u3044\u306f\u3001\u8db3\u5143\u306e\u8f2a\u3068\u540d\u524d\u306e\u67a0\u306e\u8272\u3067\u51fa\u3059\uff08setRing\uff09
const MARK = { rest:'z', away:'\u2192', down:'\u25bc', panic:'!!', out:'\u2015' };
const RING = { yellow:'#F2D53C', pink:'#F29BC4' };

export function createWorld(container, kidsData, supportsData) {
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
  scene.add(new THREE.HemisphereLight('#FFF6E8', '#8C7A66', 1.5));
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
  (function buildRoom(){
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
  })();

  // ---------- 支援カードの置き物 ----------
  const props = {};
  function buildProp(id, x, z) {
    const g = new THREE.Group(); g.position.set(x,0,z); scene.add(g);
    const add = (w,h,d,c,px,py,pz,r=.05)=>rbox(w,h,d,c,px,py,pz,r,g);
    if (id==='schedule') { add(.1,1.3,.1,'#6C5A44',0,.65,0); add(1.25,.85,.1,'#3E73A0',0,1.3,.04,.05);
      for(let i=0;i<4;i++) add(.24,.24,.04,['#F2D53C','#8CC084','#E58FB1','#5AA9E6'][i], -.42+i*.28,1.3,.1,.03); }
    if (id==='earmuff') { add(.5,.5,.4,'#C49A66',0,.25,0,.05);
      const b=new THREE.Mesh(new THREE.TorusGeometry(.16,.055,10,24),mat('#2F3A4E'));
      b.position.set(0,.62,0); b.rotation.x=Math.PI/2; b.castShadow=true; g.add(b);
      add(.14,.2,.14,'#2F3A4E',-.17,.56,0,.04); add(.14,.2,.14,'#2F3A4E',.17,.56,0,.04); }
    if (id==='cooldown') { add(.1,1.15,2.2,'#9AA8B8',-.9,.58,0,.04); add(1.9,1.15,.1,'#9AA8B8',0,.58,-1.1,.04);
      add(2.2,.04,2.0,'#A6D7AF',0,.02,0,.02);
      const bean=new THREE.Mesh(new THREE.SphereGeometry(.5,24,16),mat('#6FA3D8'));
      bean.scale.set(1,.55,1); bean.position.set(.15,.27,-.2); bean.castShadow=true; g.add(bean); }
    if (id==='timetimer') { add(.1,.9,.1,'#6C5A44',0,.45,0);       // 残り時間が赤い面で見える
      const d=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,.09,24),mat('#F0F3F8'));
      d.position.set(0,1.0,0); d.rotation.x=Math.PI/2; d.castShadow=true; g.add(d);
      const w=new THREE.Mesh(new THREE.CircleGeometry(.26,24,0,Math.PI*1.3),mat('#E07A7A'));
      w.position.set(0,1.0,.06); g.add(w); }
    if (id==='timer') {                                              // 音で知らせるキッチンタイマー（教師机の上）
      const b=new THREE.Mesh(new THREE.SphereGeometry(.17,22,16),mat('#F2D53C',.6));
      b.scale.set(1,.85,.8); b.position.set(0,.86,0); b.castShadow=true; g.add(b);
      add(.1,.06,.1,'#E07A7A',0,1.02,0,.03);
      const w=new THREE.Mesh(new THREE.CircleGeometry(.07,20),mat('#FBF7EE'));
      w.position.set(0,.86,.137); g.add(w); }
    if (id==='blanket') { add(.72,.24,.52,'#C49A66',0,.12,0,.06);     // かごに、たたんだ毛布
      add(.64,.12,.46,'#F6E3A8',0,.3,0,.06); add(.6,.1,.42,'#F3D08A',.02,.4,.01,.05); }
    if (id==='piccard') {                                           // リングでとじた絵カード（教師机の上）
      [-.3,0,.3].forEach((r,i)=>{ const c=add(.2,.27,.02,'#FBF7EE',-.05+i*.05,.88,i*.012,.02); c.rotation.z=r;
        const m=add(.09,.09,.01,['#8CC084','#5AA9E6','#F2D53C'][i],-.05+i*.05,.9,i*.012+.015,.01); m.rotation.z=r; });
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.04,.012,8,16),mat('#9AA8B8'));
      ring.position.set(-.05,.75,.02); g.add(ring); }
    if (id==='sticker') { add(.1,1.0,.1,'#6C5A44',0,.5,0);           // シールの台紙
      add(.72,.5,.05,'#FBF7EE',0,1.15,.04,.04);
      for(let i=0;i<6;i++){ const c=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.02,18),
          mat(['#F2D53C','#E58FB1','#8CC084'][i%3]));
        c.rotation.x=Math.PI/2; c.position.set(-.22+(i%3)*.22,1.25-Math.floor(i/3)*.2,.075); g.add(c); } }
    if (id==='promise') { add(.1,1.0,.1,'#6C5A44',0,.5,0);           // クリップボードの約束カード
      add(.52,.7,.05,'#C49A66',0,1.15,.04,.04); add(.42,.56,.02,'#FBF7EE',0,1.13,.07,.02);
      add(.2,.07,.03,'#9AA8B8',0,1.48,.08,.02);
      for(let i=0;i<3;i++){ add(.1,.1,.01,['#5AA9E6','#F2D53C','#E58FB1'][i],-.1,1.3-i*.16,.085,.02);
        const c=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.015,16),mat('#8CC084'));
        c.rotation.x=Math.PI/2; c.position.set(.1,1.3-i*.16,.085); g.add(c); } }
    if (id==='bigbook') { add(.9,.5,.6,'#B38A58',0,.25,0,.05);       // 台の上に、開いた大きな教科書と ふつうの教科書
      add(.62,.03,.46,'#3E73A0',-.08,.515,0,.02);
      const l=add(.29,.03,.42,'#FBF7EE',-.23,.545,0,.015); l.rotation.z=.08;
      const r=add(.29,.03,.42,'#FBF7EE',.07,.545,0,.015); r.rotation.z=-.08;
      add(.16,.05,.22,'#3E73A0',.34,.53,.08,.02); }
    if (id==='seat') { add(.95,.07,.62,'#E2BC86',0,.47,0,.035); add(.85,.36,.5,'#B38A58',0,.26,-.02,.06);
      add(.5,.06,.45,'#7FB2D9',0,.27,-.78,.03); add(.5,.45,.06,'#7FB2D9',0,.5,-1.0,.03); }
    if (id==='taskbox') { add(1.0,.62,.6,'#C49A66',0,.31,0,.06);
      add(.8,.3,.5,'#F2D53C',0,.75,0,.05); add(.5,.06,.4,'#FBF7EE',0,.92,0,.02); }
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
    const S = adult ? 1.20 : 1.0;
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
    const p = makePerson(k.look);
    const m = markSprite();
    m.sp.position.set(0,1.42,0); p.g.add(m.sp); m.draw(k.name,'', '#8FB7EE');
    scene.add(p.g);
    const home = [k.seat[0], k.seat[1]-.78];
    // 足元の輪は体に付けず床に置く。座ると体が持ち上がるので、体に付けると宙に浮く
    const ring = new THREE.Mesh(new THREE.RingGeometry(.34,.42,36),
      new THREE.MeshBasicMaterial({ color:RING.yellow, transparent:true, opacity:.8, depthWrite:false }));
    ring.rotation.x = -Math.PI/2; ring.position.y = .015; ring.visible = false; scene.add(ring);
    people[k.id] = { ...p, mark:m, ring, ringKind:null, name:k.name, home, pos:[...home], target:null, pose:'sit',
                     t:Math.random()*6, ph:Math.random()*6.28, spd:.85+Math.random()*.5 };
    setPose(k.id,'sit');
  }
  kidsData.forEach(addKid);

  // 大人（担任・支援員）
  const teacher = makePerson({ skin:'#F2C9A0', hair:'#2E2A28', style:'bob', shirt:'#4C7A93' }, true);
  teacher.g.position.set(2.9,0,5.9); teacher.g.rotation.y = Math.PI; scene.add(teacher.g);
  const helper = makePerson({ skin:'#EFC79C', hair:'#3A3330', style:'short', shirt:'#9AA8B8' }, true);
  helper.g.position.set(8.4,0,1.3); scene.add(helper.g);
  const adults = [
    { ...teacher, base:[2.9,5.9], span:1.25, rate:.42, face:Math.PI, t:0 },
    { ...helper,  base:[8.4,1.3], span:.75, rate:.26, face:0,       t:3 },
  ];

  function setPose(id, pose) {
    const p = people[id]; if (!p) return; p.pose = pose;
    const sit = pose === 'sit' || pose === 'down';
    p.lL.rotation.x = p.lR.rotation.x = sit ? -Math.PI/2 : 0;
    p.lL.position.set(-.12, sit ? .30 : .12, sit ? .14 : 0);
    p.lR.position.set( .12, sit ? .30 : .12, sit ? .14 : 0);
    p.g.position.y = sit ? .20 : 0;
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
      p.g.rotation.y = 0;
    } else if (p.pose === 'sit') {
      const w = Math.max(0, Math.sin(p.t * .33 * p.spd + p.ph));   // 書く → 少し休む をくり返す
      const q = p.t * 4.4 * p.spd + p.ph;
      p.g.position.y = .20 + Math.sin(p.t*1.8)*.006;
      p.aL.rotation.x = -1.05 + Math.sin(p.t*1.6 + p.ph)*.07;      // 紙をおさえる手
      p.aR.rotation.x = -1.15 + Math.sin(q)*.34*w;                 // 書く手
      p.aR.rotation.z =  Math.sin(q*.7)*.16*w;
      p.aR.position.x = .27 - .05*w;
      p.hgrp.rotation.x = .10 + .10*w + Math.sin(p.t*1.1+p.ph)*.03;
      p.hgrp.rotation.z = Math.sin(p.t*.7+p.ph)*.05;
      p.g.rotation.y = Math.sin(p.t*.42+p.ph)*.06;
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
      if (p.ring) { p.ring.position.x = p.pos[0]; p.ring.position.z = p.pos[1]; p.ring.visible = !!p.ringKind && p.g.visible; }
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
           screenOf, setVisible, setHelper, pick, people };
}
