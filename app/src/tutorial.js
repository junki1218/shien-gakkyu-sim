// チュートリアル画面。起動時に出て、右上の「？」でいつでも開き直せる。
// 文面は data.js の TUTORIAL にある。ここにあるのは図と、めくる仕組みだけ。
import { TUTORIAL } from './data.js';

const $ = id => document.getElementById(id);
const SEEN = 'shien-sim-app.tutorial-seen';   // 体験版（game/）と同じドメインなので、名前を分けて混ざらないようにする

// ---- ページごとの図（本物の画面の色をそのまま使った、小さな見本）----
const FIGS = {
  aim: `
    <div class="fg-aim">
      <div class="fg-row">
        <div class="fg-kid"><i style="background:#4E8FD0"></i>音</div>
        <div class="fg-kid"><i style="background:#E88FA8"></i>人の動き</div>
        <div class="fg-kid"><i style="background:#8CC084"></i>課題の量</div>
        <div class="fg-kid"><i style="background:#F2A541"></i>急な変更</div>
        <div class="fg-kid"><i style="background:#C9A0DC"></i>切り替え</div>
        <div class="fg-kid"><i style="background:#5FAE6E"></i>待つこと</div>
      </div>
      <div class="fg-arrow">先に備える ↓ その場で対応する</div>
      <div class="fg-row">
        <div class="fg-pill good">効果そのまま・体力は減らない</div>
        <div class="fg-pill weak">用意がないと選べない手もある・体力が減る</div>
      </div>
    </div>`,

  layout: `
    <div class="fg-layout">
      <div class="fg-l-top">
        <div><b>①</b> 8:40 とうこう ／ 安心感・参加度・先生の体力 ／ ❚❚ ▶▶ ☰</div>
        <div class="fg-prog"><i style="width:28%"></i></div>
      </div>
      <div class="fg-l-mid">
        <div class="fg-l-stage"><b>②</b> 教室のようす（準備のあいだは支援カードの一覧）</div>
        <div class="fg-l-panel"><b>③</b> 子どもたち</div>
      </div>
      <div class="fg-l-dlg"><b>④</b> セリフと、えらべる対応</div>
    </div>`,

  prep: `
    <div class="fg-prep">
      <div class="fg-p-head"><span>支援カードを えらぶ</span><span class="fg-pts">のこり 1 / 8 pt</span></div>
      <div class="fg-cards">
        <div class="fg-sc on"><i style="--c:#5AA9E6">絵</i><b>絵カードスケジュール</b><em>2 pt</em><u>置いた</u></div>
        <div class="fg-sc on"><i style="--c:#8CC084">イ</i><b>イヤーマフ</b><em>1 pt</em><u>置いた</u></div>
        <div class="fg-sc on"><i style="--c:#E58FB1">ク</i><b>クールダウンスペース</b><em>2 pt</em><u>置いた</u></div>
        <div class="fg-sc on"><i style="--c:#E07A7A">タ</i><b>タイムタイマー</b><em>2 pt</em><u>置いた</u></div>
        <div class="fg-sc glow"><i style="--c:#6FA3D8">ふ</i><b>ふわふわの毛布</b><em>1 pt</em><u>メイさんに 合う</u></div>
        <div class="fg-sc off"><i style="--c:#3E73A0">拡</i><b>拡大教科書</b><em>2 pt</em><u>pt が たりない</u></div>
      </div>
      <div class="fg-cap">太い枠と ✓＝置いた支援。6人を押すと合うカードが光る。ⓘ（長押し）でくわしく。</div>
    </div>`,

  event: `
    <div class="fg-ev">
      <div class="fg-ev-title">予定の変更</div>
      <div class="fg-ev-t">「きょうは 体育が ありません」と伝えたところで、ハルトさんの手が止まった。</div>
      <div class="fg-ch"><span class="fg-tag">準備した支援</span>絵カードの予定表を見せて、指で順番をたどる</div>
      <div class="fg-ch">ことばで もう一度 説明する</div>
      <div class="fg-ch"><span class="fg-min">5分</span>となりに座って、落ち着くまでいっしょに待つ</div>
      <div class="fg-locked">用意していれば 選べた：タイマー</div>
    </div>`,

  callon: `
    <div class="fg-call">
      <div class="fg-krow">
        <div class="fg-kn"><span>メイ</span><em>▼ ふさぎ込み</em></div>
        <div class="fg-kb"><i style="width:26%;background:#7FD6A8"></i></div>
        <div class="fg-kb"><i style="width:0%;background:#F2C14E"></i></div>
      </div>
      <div class="fg-down">名前を押す ↓</div>
      <div class="fg-ch"><span class="fg-min">体力 -4</span>メイさんに 声をかける</div>
      <div class="fg-cap">待っていても、この子からは呼んでくれない。</div>
    </div>`,

  break: `
    <div class="fg-break">
      <div class="fg-two">
        <div class="fg-box bad">30を切る → 離席<small>ハルト・ソウ・リン ／ 全員 −5（連鎖）／ 対応を求められる</small></div>
        <div class="fg-box pur">30を切る → ふさぎ込み<small>ユイ・ケイ・メイ ／ 参加度0 ／ 呼んでくれない</small></div>
      </div>
      <div class="fg-step">離席している子が <b>10</b> を切ると ↓</div>
      <div class="fg-box bad wide">パニック<small>参加度0 ／ ほかの子の安心感 −10</small></div>
      <div class="fg-two">
        <div class="fg-box">別室（T2）<small>1回きり</small></div>
        <div class="fg-box">クールダウン<small>置いてあれば 1回きり</small></div>
        <div class="fg-box">まわりを動かす<small>1回きり</small></div>
      </div>
      <div class="fg-box over2 wide">3つとも尽きたら<small>ゲームオーバー</small></div>
    </div>`,

  stamina: `
    <div class="fg-st">
      <div class="fg-g"><span>ゆとりあり</span><div class="fg-bar"><i style="width:82%;background:#8FB7EE"></i></div><em>82</em></div>
      <div class="fg-g"><span>のこりわずか</span><div class="fg-bar"><i style="width:31%;background:#E07A7A"></i></div><em>31</em></div>
      <div class="fg-cap">35を切ると赤くなる。ここから先は、同じ対応でも効きが落ちる。</div>
      <div class="fg-skip">
        <span class="fg-clock">8:52</span>
        <span class="fg-to">「5分つきそう」をえらぶと →</span>
        <span class="fg-clock on">8:57</span>
      </div>
      <div class="fg-cap">時計が5分進む。その5分は、あなたがその子に付きそっている時間で、<br>ほかの子からは目が離れている。</div>
    </div>`,

  result: `
    <div class="fg-res">
      <div class="fg-r-head">安心感 <b>78</b>　／　参加度 <b>71</b>　／　先生の体力 <b>54</b></div>
      <div class="fg-r-rank">おおむね安心して過ごせた（クリアは両方 60 以上）</div>
      <div class="fg-r-tally">
        <div><b>3</b>予防が効いた</div>
        <div><b>2</b>その場でしのいだ</div>
        <div><b>0</b>つらくさせた</div>
      </div>
    </div>`,
};

export function createTutorial({ onOpen, onClose } = {}) {
  const root = $('tutorial');
  const last = TUTORIAL.length - 1;
  let i = 0, open = false;

  root.innerHTML = `
    <div class="tt-box" role="dialog" aria-modal="true" aria-labelledby="tt-title">
      <div class="tt-head">
        <span class="tt-step" id="tt-step"></span>
        <h2 id="tt-title"></h2>
        <button class="tt-x" id="tt-x" title="閉じる">&times;</button>
      </div>
      <div class="tt-scroll" id="tt-scroll">
        <p class="tt-lead" id="tt-lead"></p>
        <div class="tt-fig" id="tt-fig"></div>
        <div class="tt-more-wrap">
          <button class="tt-more" id="tt-more" type="button" aria-expanded="false" aria-controls="tt-points">くわしく見る</button>
        </div>
        <ul class="tt-points hidden" id="tt-points"></ul>
      </div>
      <div class="tt-foot">
        <div class="tt-dots" id="tt-dots"></div>
        <label class="tt-skip"><input type="checkbox" id="tt-never"> 次からは出さない</label>
        <button class="tt-btn" id="tt-prev">もどる</button>
        <button class="tt-btn main" id="tt-next"></button>
      </div>
    </div>`;

  const dots = $('tt-dots');
  TUTORIAL.forEach((_, n) => {
    const d = document.createElement('button');
    d.className = 'tt-dot'; d.title = `${n + 1}ページ目`;
    d.onclick = () => go(n);
    dots.appendChild(d);
  });

  function setMore(show) {
    $('tt-points').classList.toggle('hidden', !show);
    const btn = $('tt-more');
    btn.setAttribute('aria-expanded', String(show));
    btn.textContent = show ? 'とじる' : 'くわしく見る';
  }
  $('tt-more').onclick = () => setMore($('tt-points').classList.contains('hidden'));

  function go(n) {
    i = Math.max(0, Math.min(last, n));
    const p = TUTORIAL[i];
    $('tt-step').textContent = `${i + 1} / ${TUTORIAL.length}`;
    $('tt-title').textContent = p.title;
    $('tt-fig').innerHTML = FIGS[p.fig] || '';
    $('tt-lead').textContent = p.lead;
    $('tt-points').innerHTML = p.points.map(t => `<li>${t}</li>`).join('');
    $('tt-more').classList.toggle('hidden', !p.points.length);
    setMore(false);
    $('tt-prev').disabled = i === 0;
    $('tt-next').textContent = i === last ? '準備をはじめる' : '次へ';
    [...dots.children].forEach((d, n) => d.classList.toggle('on', n === i));
    $('tt-scroll').scrollTop = 0;                  // ページをめくったら先頭から読ませる
  }

  function show(page = 0) {
    open = true; go(page);
    root.classList.remove('hidden');
    $('tt-next').focus();
    onOpen && onOpen();
  }

  function hide() {
    if (!open) return;
    open = false;
    if ($('tt-never').checked) { try { localStorage.setItem(SEEN, '1'); } catch (e) {} }
    root.classList.add('hidden');
    onClose && onClose();
  }

  $('tt-next').onclick = () => (i === last ? hide() : go(i + 1));
  $('tt-prev').onclick = () => go(i - 1);
  $('tt-x').onclick = hide;
  root.onclick = e => { if (e.target === root) hide(); };   // 外側を押しても閉じる

  addEventListener('keydown', e => {
    if (!open) return;
    if (e.key === 'Escape') { hide(); e.preventDefault(); }
    if (e.key === 'ArrowRight') { go(i + 1); e.preventDefault(); }
    if (e.key === 'ArrowLeft')  { go(i - 1); e.preventDefault(); }
  });

  let seen = false;
  try { seen = localStorage.getItem(SEEN) === '1'; } catch (e) {}

  return { show, hide, isOpen: () => open, seenBefore: seen };
}
