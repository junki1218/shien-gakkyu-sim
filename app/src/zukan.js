// 支援ずかん（おまけ）。場面をえらぶ画面から開く。文章は data-zukan.js、名前と絵は場面のデータ（SUPPORTS）から取る。
import * as GAKKYU from './data.js';
import * as HOIKU from './data-hoiku.js';
import { ZUKAN_GROUPS, ZUKAN_LEVEL, ZUKAN_SOURCES, zukanSources } from './data-zukan.js';

const $ = id => document.getElementById(id);
const find = (D, id) => D.SUPPORTS.find(s => s.id === id);

// 1件ぶんにまとめる。両方の場面に出る支援は、特別支援学級の名前を見出しにし、保育園での名前を添える
const ITEMS = ZUKAN_GROUPS.flatMap(g => g.items.map(it => {
  const a = find(GAKKYU, it.id), b = find(HOIKU, it.id), s = a ?? b;
  return { ...it, group: g.name, name: s.name, img: `assets/cards/${s.img}`,
    where: [a && '特別支援学級', b && '保育園'].filter(Boolean).join('・'),
    alt: a && b && a.name !== b.name ? b.name : '' };
}));
export const ZUKAN_COUNT = ITEMS.length;

export function createZukan({ audio, onClose } = {}) {
  const root = $('zukan');
  const se = n => audio?.se(n);
  let open = false, at = -1, from = null;      // at：いま開いている支援の番号（-1＝一覧）／from：閉じたときに戻すボタン

  root.innerHTML = `
    <div class="zk-box">
      <div class="zk-head">
        <button id="zk-back" class="zk-back" type="button">&#8249; 一覧</button>
        <h2 id="zk-title">支援ずかん</h2>
        <button id="zk-x" class="zk-x" type="button" aria-label="閉じる">&times;</button>
      </div>
      <div id="zk-body" class="zk-body" tabindex="-1"></div>
      <div id="zk-foot" class="zk-foot">
        <button id="zk-prev" type="button">&#8249; 前</button>
        <span id="zk-pos"></span>
        <button id="zk-next" type="button">次 &#8250;</button>
      </div>
    </div>`;
  const body = $('zk-body');

  // 出典1件：短い名前（リンク）と、著者・機関、年、正式な題名
  const cite = s => `<li><a href="${s.url}" target="_blank" rel="noopener noreferrer">${s.label}</a>
    <small>${s.who}${s.year ? `（${s.year}）` : ''}「${s.title}」</small></li>`;
  const badge = lv => `<span class="zk-lv ${lv}">${ZUKAN_LEVEL[lv].label}</span>`;

  function showList() {
    const back = at;
    at = -1;
    root.dataset.view = 'list';
    $('zk-title').textContent = '支援ずかん';
    body.innerHTML = `
      <p class="zk-lead">ゲームに出てくる${ITEMS.length}の支援と、期待できること。<b>合うかどうかは、子どもによってちがいます。</b></p>
      ${ZUKAN_GROUPS.map(g => `
        <section class="zk-group"><h3>${g.name}</h3><div class="zk-grid">
          ${ITEMS.map((it, n) => it.group !== g.name ? '' : `
            <button class="zk-card" type="button" data-n="${n}"><img src="${it.img}" alt="" decoding="async"><b>${it.name}</b></button>`).join('')}
        </div></section>`).join('')}
      <div class="zk-note">
        ${Object.entries(ZUKAN_LEVEL).map(([k, v]) => `<p>${badge(k)}${v.note}</p>`).join('')}
        <p>研究の多くは、自閉症のある子どもや若者を調べたものです。ほかの子に、同じように当てはまるとは限りません。</p>
        <p>「国の研究所」は、国立特別支援教育総合研究所の発達障害教育推進センターのことです。</p>
        <p>出典は 2026年12月25日に確かめました。「気をつけること」には、このゲームの台本づくりでまとめた注意も入っています。</p>
        <details class="zk-all"><summary>出典の一覧（${Object.keys(ZUKAN_SOURCES).length}件）</summary>
          <ul class="zk-src">${Object.values(ZUKAN_SOURCES).map(cite).join('')}</ul></details>
      </div>`;
    body.scrollTop = 0;
    // 1つ見て戻ったときは、見ていた支援のところへ戻す
    const card = back >= 0 && body.querySelector(`[data-n="${back}"]`);
    if (card) { card.scrollIntoView({ block:'center' }); card.focus({ preventScroll:true }); }
    else body.focus({ preventScroll:true });
  }

  function showItem(n) {
    at = (n + ITEMS.length) % ITEMS.length;
    const it = ITEMS[at], src = zukanSources(it);
    root.dataset.view = 'item';
    $('zk-title').textContent = it.group;
    $('zk-pos').textContent = `${at + 1} / ${ITEMS.length}`;
    body.innerHTML = `
      <article class="zk-item">
        <div class="zk-top">
          <img src="${it.img}" alt="" decoding="async">
          <div><h3>${it.name}</h3>
            <p class="zk-what">${it.what}</p>
            <p class="zk-where">出てくる場面：${it.where}${it.alt ? `（保育園では「${it.alt}」）` : ''}</p></div>
        </div>
        <div class="zk-main">
          <section class="zk-good"><h4>期待できること</h4><ul>${it.good.map(t => `<li>${t}</li>`).join('')}</ul></section>
          <section class="zk-care"><h4>気をつけること</h4><p>${it.care}</p></section>
          <section class="zk-basis"><h4>どこまで分かっているか ${badge(it.level)}</h4><p>${it.basis}</p>
            ${src.length ? `<h5>出典</h5><ul class="zk-src">${src.map(cite).join('')}</ul>` : ''}</section>
        </div>
      </article>`;
    body.scrollTop = 0;
    body.focus({ preventScroll:true });
  }

  function show(btn) {
    if (open) return;
    open = true; from = btn ?? null; at = -1;
    root.classList.remove('hidden');
    showList();
  }
  function hide() {
    if (!open) return;
    open = false;
    root.classList.add('hidden');
    onClose?.();
    from?.focus({ preventScroll:true });
  }

  body.addEventListener('click', e => {
    const c = e.target.closest('.zk-card');
    if (c) { se('page'); showItem(+c.dataset.n); }
  });
  $('zk-back').onclick = () => { se('click'); showList(); };
  $('zk-prev').onclick = () => { se('page'); showItem(at - 1); };
  $('zk-next').onclick = () => { se('page'); showItem(at + 1); };
  $('zk-x').onclick = () => { se('click'); hide(); };

  addEventListener('keydown', e => {
    if (!open) return;
    if (e.key === 'Escape') { at >= 0 ? showList() : hide(); e.preventDefault(); }
    if (at >= 0 && e.key === 'ArrowRight') { showItem(at + 1); e.preventDefault(); }
    if (at >= 0 && e.key === 'ArrowLeft')  { showItem(at - 1); e.preventDefault(); }
  });

  return { show, hide, isOpen: () => open };
}
