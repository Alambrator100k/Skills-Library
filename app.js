/* مكتبة الإمبراطور — app.js
   فانيلا، بدون أي مكتبة. البيانات كلها من data/*.json */

(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const CHUNK = 24;
  const CHUNKS = { anim: 24, prompts: 24, skills: 24, icons: 30, sections: 12 };

  const DATA = { anim: [], pal: [], themes: [], prompts: [], skills: [], grads: [], shadows: [], icons: [], sections: [] };
  const state = {
    route: 'home',
    query: '',
    filters: {
      anim: { cat: 'الكل', featured: false },
      colors: { tag: 'الكل' },
      themes: { mood: 'الكل' },
      grads: { kind: 'الكل' },
      shadows: { cat: 'الكل' },
      icons: { cat: 'الكل' },
      sections: { cat: 'الكل' },
      prompts: { cat: 'الكل' },
      skills: { cat: 'الكل', featured: true }
    },
    shown: { anim: CHUNK, prompts: CHUNK, skills: CHUNK, pal: 999, themes: 999, grads: 999, shadows: 999, icons: CHUNKS.icons, sections: CHUNKS.sections },
    favs: {}
  };

  const NAV = [
    { id: 'home', ar: 'الرئيسية', icon: 'i-home' },
    { id: 'anim', ar: 'الأنيميشن', icon: 'i-motion', key: 'anim' },
    { id: 'colors', ar: 'الألوان', icon: 'i-palette', key: 'pal' },
    { id: 'themes', ar: 'الثيمات', icon: 'i-theme', key: 'themes' },
    { id: 'grads', ar: 'التدرجات', icon: 'i-palette', key: 'grads' },
    { id: 'shadows', ar: 'الظلال', icon: 'i-theme', key: 'shadows' },
    { id: 'icons', ar: 'الأيقونات', icon: 'i-star', key: 'icons' },
    { id: 'sections', ar: 'أقسام جاهزة', icon: 'i-code', key: 'sections' },
    { id: 'prompts', ar: 'البرومبتات', icon: 'i-prompt', key: 'prompts' },
    { id: 'skills', ar: 'المهارات', icon: 'i-skill', key: 'skills' },
    { id: 'sources', ar: 'المصادر', icon: 'i-link' },
    { id: 'roadmap', ar: 'خريطة التطوير', icon: 'i-map' }
  ];
  const TABS = ['home', 'anim', 'colors', 'prompts', 'skills'];

  /* ───────── utils ───────── */
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const norm = (s) => String(s || '').toLowerCase()
    .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[\u064B-\u065F]/g, '');

  let toastTimer;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 1800);
  }
  async function copy(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      toast('اتنسخ ' + (label || ''));
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast('اتنسخ ' + (label || '')); }
      catch (_) { toast('النسخ مش متاح في المتصفح ده'); }
      ta.remove();
    }
  }
  const favKey = (type, id) => type + ':' + id;
  function isFav(type, id) { return !!state.favs[favKey(type, id)]; }
  function toggleFav(type, id) {
    const k = favKey(type, id);
    if (state.favs[k]) delete state.favs[k]; else state.favs[k] = 1;
    try { localStorage.setItem('lib_favs', JSON.stringify(state.favs)); } catch (e) {}
    paintFavCount();
    return !!state.favs[k];
  }
  function paintFavCount() {
    const n = Object.keys(state.favs).length;
    const el = $('#favCount');
    el.textContent = n;
    el.style.display = n ? 'grid' : 'none';
    $('#favBtn').classList.toggle('on', !!state.favs.__filter);
  }
  const starBtn = (type, id) =>
    `<button class="star ${isFav(type, id) ? 'on' : ''}" data-act="fav" data-type="${type}" data-id="${esc(id)}" aria-label="أضف للمفضلة">
       <svg class="ico"><use href="#${isFav(type, id) ? 'i-star-fill' : 'i-star'}"/></svg></button>`;

  /* ───────── theme ───────── */
  function applyTheme(mode) {
    const dark = mode === 'dark' || (mode === 'auto' && (new Date().getHours() < 6 || new Date().getHours() >= 18));
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const btn = $('#themeBtn');
    if (btn) btn.innerHTML = `<svg class="ico"><use href="#${dark ? 'i-sun' : 'i-moon'}"/></svg>`;
    const meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.setAttribute('content', dark ? '#0B1220' : '#F7F8FB');
  }
  function initTheme() {
    let mode = 'auto';
    try { mode = localStorage.getItem('lib_theme') || 'auto'; } catch (e) {}
    applyTheme(mode);
    $('#themeBtn').addEventListener('click', () => {
      const cur = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('lib_theme', cur); } catch (e) {}
      applyTheme(cur);
    });
  }

  /* ───────── nav ───────── */
  function renderNav() {
    $('#side').innerHTML = `<p class="side-title">المكتبة</p>` +
      NAV.map(n => `<a class="nav-item" href="#/${n.id}" data-nav="${n.id}">
        <svg class="ico"><use href="#${n.icon}"/></svg><span>${n.ar}</span>
        ${n.key ? `<b data-count="${n.key}">0</b>` : ''}</a>`).join('') +
      `<div class="side-note">كل حاجة هنا متحققة وشغالة. المهارات بروابط جيت هاب اتفحصت واحدة واحدة، والأنيميشن بيتشغّل قدامك قبل ما تاخده.<br><br>
        <a href="https://github.com/Alambrator100k/Skills-Library" target="_blank" rel="noopener">المستودع على جيت هاب</a></div>`;

    $('#tabbar').innerHTML = TABS.map(id => {
      const n = NAV.find(x => x.id === id);
      return `<a class="tab" href="#/${n.id}" data-nav="${n.id}">
        <svg class="ico"><use href="#${n.icon}"/></svg><span>${n.ar.replace('الأنيميشن', 'أنيميشن').replace('البرومبتات', 'برومبتات')}</span></a>`;
    }).join('');
  }
  function paintNav() {
    const r = state.route;
    $$('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === r));
    $$('[data-count]').forEach(b => { b.textContent = DATA[b.dataset.count].length.toLocaleString('ar-EG'); });
  }

  /* ───────── animation preview engine ───────── */
  let styleEl;
  function injectAnimCss() {
    styleEl = document.createElement('style');
    styleEl.textContent = DATA.anim.map(a => a.css).join('\n') + '\n' + DATA.grads.map(g => g.css).join('\n') + '\n' + DATA.shadows.map(g => g.css).join('\n') + '\n' + DATA.sections.map(g => g.css).join('\n');
    document.head.appendChild(styleEl);
  }
  const LOOP_CATS = ['حركة مستمرة', 'خلفيات'];

  function mountPreviews(root) {
    const stages = $$('.anim-stage', root);
    if (!stages.length) return;
    stages.forEach(stage => {
      if (stage.dataset.mounted) return;
      stage.dataset.mounted = '1';
      const id = stage.dataset.anim;
      const item = DATA.anim.find(a => a.id === id);
      if (!item) return;
      const sample = $('.sample', stage);
      const loop = LOOP_CATS.includes(item.cat);
      const cls = 'anim-' + id;
      if (loop) { sample.style.animationIterationCount = 'infinite'; sample.classList.add(cls); return; }
      let timer = null;
      const play = () => {
        sample.classList.remove(cls);
        void sample.offsetWidth;
        sample.classList.add(cls);
      };
      play();
      const io = new IntersectionObserver((ents) => {
        ents.forEach(e => {
          if (e.isIntersecting && !timer) timer = setInterval(play, Math.max(2400, item.dur + 1400));
          else if (!e.isIntersecting && timer) { clearInterval(timer); timer = null; }
        });
      }, { threshold: .15 });
      io.observe(stage);
      stage.dataset.timer = '1';
    });
  }

  /* ───────── views ───────── */
  const sampleFor = (a) => {
    if (a.preview === 'text') return `<div class="sample text">الإمبراطور</div>`;
    if (a.preview === 'pill') return `<div class="sample pill">اضغط هنا</div>`;
    if (a.preview === 'card') return `<div class="sample card"></div>`;
    if (a.preview === 'image') return `<div class="sample image"></div>`;
    if (a.preview === 'page') return `<div class="sample page"><b style="--i:0"></b><b style="--i:1"></b><b style="--i:2"></b><b style="--i:3"></b></div>`;
    if (a.preview === 'cursor') return `<div class="sample cursor"></div>`;
    if (a.preview === 'gallery') return `<div class="sample gallery"><i style="--i:0"></i><i style="--i:1"></i><i style="--i:2"></i></div>`;
    if (a.preview === 'letters') {
      const word = 'Motion';
      return `<div class="sample letters">` + word.split('').map((c, i) => `<span style="--i:${i}">${c}</span>`).join('') + `</div>`;
    }
    if (a.preview === 'svg') return `<svg class="sample svg" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="48" fill="none" stroke-width="4" stroke-dasharray="302"/><path d="M20 90 Q60 20 100 90" fill="none" stroke-width="4" stroke-dasharray="400"/></svg>`;
    return `<div class="sample"></div>`;
  };

  function animCard(a) {
    return `<article class="anim-card" data-card="${esc(a.id)}">
      <div class="anim-stage" data-anim="${esc(a.id)}" title="اضغط لإعادة التشغيل">
        ${sampleFor(a)}
        <span class="replay"><svg class="ico"><use href="#i-play"/></svg></span>
      </div>
      <div class="anim-body">
        <div class="anim-title">
          <b>${esc(a.ar)}</b>
          <small>${esc(a.en)}</small>
        </div>
        <p class="anim-desc">${esc(a.desc)}</p>
        <div class="anim-foot">
          <span class="tag">${esc(a.cat)}</span>
          <span class="tag">${a.dur}ms</span>
          ${(Array.isArray(a.tags) ? a.tags : String(a.tags || '').split(',')).map(t => t.trim()).filter(t => t && t !== a.cat).slice(0, 2).map(t => `<span class="tag">${esc(t)}</span>`).join('')}
          <span style="margin-inline-start:auto;display:flex;gap:4px">
            ${starBtn('anim', a.id)}
            <button class="btn sm ghost" data-act="code" data-id="${esc(a.id)}">
              <svg class="ico"><use href="#i-code"/></svg>الكود
            </button>
          </span>
        </div>
      </div>
      <div class="code-panel" data-panel="${esc(a.id)}">
        <pre><code>${esc(a.css)}</code></pre>
        <div class="code-actions">
          <button class="btn sm primary" data-act="copy-code" data-id="${esc(a.id)}">
            <svg class="ico"><use href="#i-copy"/></svg>انسخ CSS
          </button>
          <button class="btn sm" data-act="copy-html" data-id="${esc(a.id)}">
            <svg class="ico"><use href="#i-copy"/></svg>انسخ HTML
          </button>
        </div>
      </div>
    </article>`;
  }

  function viewHome() {
    const total = DATA.anim.length + DATA.pal.length + DATA.themes.length + DATA.grads.length + DATA.shadows.length + DATA.icons.length + DATA.sections.length + DATA.prompts.length + DATA.skills.length;
    const latestAnim = DATA.anim.slice(0, 3);
    return `<section class="hero">
      <span class="eyebrow">مكتبة واحدة بدل ما تدوّر في عشرة مواقع</span>
      <h1>كل حاجة بتبنيها،<br><em>بتفاصيلها الجاهزة.</em></h1>
      <p class="lead">أنيميشن CSS بمعاينة حقيقية شغالة جانب الكود، لوحات ألوان وثيمات كاملة، برومبتات مكتوبة بعناية، وأكثر من ٤٨٠ مهارة من جيت هاب بروابط اتفحصت واحدة واحدة. مفيش حاجة هنا «شكلها شغالة».</p>
      <div class="hero-actions">
        <a class="btn primary" href="#/anim"><svg class="ico"><use href="#i-motion"/></svg>ابدأ من الأنيميشن</a>
        <a class="btn" href="#/skills"><svg class="ico"><use href="#i-skill"/></svg>المهارات الجاهزة</a>
      </div>
      <div class="stats">
        <div class="stat"><b>${DATA.anim.length}</b><span>أنيميشن CSS</span></div>
        <div class="stat"><b>${DATA.pal.length}</b><span>لوحة ألوان</span></div>
        <div class="stat"><b>${DATA.themes.length}</b><span>ثيم كامل</span></div>
        <div class="stat"><b>${DATA.grads.length}</b><span>تدرّج جاهز</span></div>
        <div class="stat"><b>${DATA.shadows.length}</b><span>ظل جاهز</span></div>
        <div class="stat"><b>${DATA.icons.length}</b><span>أيقونة SVG</span></div>
        <div class="stat"><b>${DATA.sections.length}</b><span>قسم جاهز</span></div>
        <div class="stat"><b>${DATA.prompts.length}</b><span>برومبت جاهز</span></div>
        <div class="stat"><b>${DATA.skills.length}</b><span>مهارة متحققة</span></div>
      </div>
    </section>

    <section style="margin-top:34px">
      <div class="section-head">
        <div><h2>ابدأ من هنا</h2><p>كل قسم مقسّم عشان توصل للي محتاجه في ثانيتين.</p></div>
      </div>
      <div class="quick">
        <a class="qcard" href="#/anim"><svg class="ico"><use href="#i-motion"/></svg><b>الأنيميشن</b><span>${DATA.anim.length} حركة مقسّمة: ظهور، خروج، حركة مستمرة، نص، واجهة، خلفيات. كل واحدة بكودها.</span></a>
        <a class="qcard" href="#/colors"><svg class="ico"><use href="#i-palette"/></svg><b>الألوان</b><span>${DATA.pal.length} لوحة بخمس درجات، بأكواد HEX جاهزة للنسخ.</span></a>
        <a class="qcard" href="#/themes"><svg class="ico"><use href="#i-theme"/></svg><b>الثيمات</b><span>${DATA.themes.length} ثيم كامل بخلفية وسطح ونص ولون إجراء، ومعاينة حية لكل واحد.</span></a>
        <a class="qcard" href="#/grads"><svg class="ico"><use href="#i-palette"/></svg><b>التدرجات</b><span>${DATA.grads.length} تدرّج CSS جاهز: خطي ودائري ومخروطي وشبكي، بمعاينة حية وكود للنسخ.</span></a>
        <a class="qcard" href="#/shadows"><svg class="ico"><use href="#i-theme"/></svg><b>الظلال</b><span>${DATA.shadows.length} ظل box-shadow جاهز: ناعم، حاد، طبقات، توهج وداخلي — بمعاينة حية.</span></a>
        <a class="qcard" href="#/icons"><svg class="ico"><use href="#i-star"/></svg><b>الأيقونات</b><span>${DATA.icons.length} أيقونة SVG بأشكال وألوان مختلفة، وكودها جاهز للنسخ.</span></a>
        <a class="qcard" href="#/sections"><svg class="ico"><use href="#i-code"/></svg><b>أقسام جاهزة</b><span>${DATA.sections.length} قسم صفحة كامل (هيرو، أسعار، آراء، فوتر…) بمعاينة حية وكود HTML+CSS.</span></a>
        <a class="qcard" href="#/prompts"><svg class="ico"><use href="#i-prompt"/></svg><b>البرومبتات</b><span>${DATA.prompts.length} برومبت مقسّمين على ١٠ مجالات: تصميم، كود، فيديو، أمان، وغيرهم.</span></a>
        <a class="qcard" href="#/skills"><svg class="ico"><use href="#i-skill"/></svg><b>المهارات</b><span>${DATA.skills.length} مهارة من جيت هاب، فيهم ${DATA.skills.filter(s => s.featured).length} مميزة، وأمر تثبيت جاهز لكل واحدة.</span></a>
        <a class="qcard" href="#/roadmap"><svg class="ico"><use href="#i-map"/></svg><b>خريطة التطوير</b><span>الخطة مكتوبة قدامك: إيه اللي خلص، وإيه اللي جاي، وإمتى.</span></a>
      </div>
    </section>

    <section style="margin-top:38px">
      <div class="section-head">
        <div><h2>من الأنيميشن</h2><p>اضغط على أي معاينة تعيد تشغيل الحركة.</p></div>
        <a class="btn sm" href="#/anim">كل الأنيميشن</a>
      </div>
      <div class="anim-grid">${latestAnim.map(animCard).join('')}</div>
    </section>`;
  }

  function viewAnim() {
    const f = state.filters.anim;
    let list = DATA.anim;
    if (f.cat !== 'الكل') list = list.filter(a => a.cat === f.cat);
    if (f.featured) list = list.filter(a => a.featured);
    const cats = ['الكل'].concat([...new Set(DATA.anim.map(a => a.cat))]);
    const shown = list.slice(0, state.shown.anim);
    return `<div class="section-head">
        <div><h2>الأنيميشن</h2><p>${DATA.anim.length} حركة CSS مكتوبة بإيد، كل واحدة معاينتها شغالة جانب كودها. اضغط المعاينة تعيد التشغيل.</p></div>
        <span class="muted" style="font-size:13px">${list.length} نتيجة</span>
      </div>
      <div class="chips">${cats.map(c => `<button class="chip ${f.cat === c ? 'on' : ''}" data-filter="anim:cat:${esc(c)}">${esc(c)}${c !== 'الكل' ? `<b>${DATA.anim.filter(a => a.cat === c).length}</b>` : ''}</button>`).join('')}</div>
      <div class="anim-grid">${shown.map(animCard).join('')}</div>
      ${list.length > shown.length ? `<div style="text-align:center;margin-top:22px"><button class="btn" data-act="more" data-type="anim">عرض المزيد (${list.length - shown.length})</button></div>` : ''}`;
  }

  function viewColors() {
    const tags = ['الكل'].concat([...new Set(DATA.pal.flatMap(p => p.tags))]);
    const f = state.filters.colors;
    const list = f.tag === 'الكل' ? DATA.pal : DATA.pal.filter(p => p.tags.includes(f.tag));
    return `<div class="section-head">
        <div><h2>لوحات الألوان</h2><p>${DATA.pal.length} لوحة، كل واحدة بخمس درجات وأكواد HEX. اضغط على أي درجة تنسخ كودها.</p></div>
        <a class="btn sm" href="#/themes">شوف الثيمات الكاملة</a>
      </div>
      <div class="chips">${tags.map(t => `<button class="chip ${f.tag === t ? 'on' : ''}" data-filter="colors:tag:${esc(t)}">${esc(t)}</button>`).join('')}</div>
      <div class="pal-grid">${list.map(p => `<article class="pal">
        <div class="swatches">${p.colors.map(c => `<button class="sw" style="background:${esc(c)}" data-act="copy-text" data-text="${esc(c)}" title="انسخ ${esc(c)}"><span>${esc(c)}</span></button>`).join('')}</div>
        <div class="pal-body"><b>${esc(p.ar)}</b><small>${esc(p.en)}</small><p>${esc(p.desc)}</p>
          <div class="anim-foot" style="padding-top:8px">
            <span class="tag">${esc(p.tags.join(' · '))}</span>
            <span style="margin-inline-start:auto">${starBtn('pal', p.en)}</span>
          </div>
        </div></article>`).join('')}</div>`;
  }

  function viewSections() {
    const cats = ['الكل'].concat([...new Set(DATA.sections.map(g => g.cat))]);
    const f = state.filters.sections;
    const list = f.cat === 'الكل' ? DATA.sections : DATA.sections.filter(g => g.cat === f.cat);
    const shown = list.slice(0, state.shown.sections);
    return `<div class="section-head">
        <div><h2>أقسام جاهزة</h2><p>${DATA.sections.length} قسم صفحة كامل: هيرو، ميزات، أسعار، جداول، لوحات تحكم، كروت إحصائية، آراء، أسئلة، معرض، فورم، فوتر. المعاينة هي نفس الـHTML والـCSS اللي بيتنسخوا.</p></div>
        <a class="btn sm" href="#/icons">شوف الأيقونات</a>
      </div>
      <div class="chips">${cats.map(c => `<button class="chip ${f.cat === c ? 'on' : ''}" data-filter="sections:cat:${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <div class="sec-grid">${shown.map(sectionCard).join('')}</div>
      ${list.length > shown.length ? moreBtn('sections', list.length - shown.length) : ''}`;
  }

  const iconCard = (g) => `<article class="icon-card">
        <div class="icon-preview"${g.color ? ` style="color:${esc(g.color)}"` : ''}>${g.svg}</div>
        <div class="icon-body">
          <b>${esc(g.ar)}</b><small>${esc(g.en)}</small>
          <p>${esc(g.desc)}</p>
        </div>
        <div class="icon-foot">
          ${starBtn('icon', g.id)}
          <button class="btn sm ghost" data-act="copy-icon" data-id="${esc(g.id)}"><svg class="ico"><use href="#i-copy"/></svg>SVG</button>
        </div>
      </article>`;

  const sectionCard = (g) => `<article class="sec-card">
        <div class="sec-preview">${g.html}</div>
        <div class="sec-body">
          <div class="grad-title"><b>${esc(g.ar)}</b><small>${esc(g.en)}</small></div>
          <p>${esc(g.desc)}</p>
          <div class="grad-foot">
            <span class="tag">${esc(g.cat)}</span>
            <span style="margin-inline-start:auto;display:flex;gap:4px">
              ${starBtn('section', g.id)}
              <button class="btn sm ghost" data-act="copy-section" data-id="${esc(g.id)}"><svg class="ico"><use href="#i-copy"/></svg>HTML + CSS</button>
            </span>
          </div>
        </div>
      </article>`;

  const moreBtn = (type, left) => `<div class="more-wrap" style="text-align:center;margin-top:22px"><button class="btn" data-act="more" data-type="${type}">عرض المزيد (${left})</button></div>`;

  function viewIcons() {
    const cats = ['الكل'].concat([...new Set(DATA.icons.map(g => g.cat))]);
    const f = state.filters.icons;
    const list = f.cat === 'الكل' ? DATA.icons : DATA.icons.filter(g => g.cat === f.cat);
    const shown = list.slice(0, state.shown.icons);
    return `<div class="section-head">
        <div><h2>الأيقونات</h2><p>${DATA.icons.length} أيقونة SVG بأشكال مختلفة — خط واحد وأشكال مليانة — وكل واحدة بلونها، وكودها جاهز للنسخ. من غير أي مكتبة.</p></div>
        <a class="btn sm" href="#/shadows">شوف الظلال</a>
      </div>
      <div class="chips">${cats.map(c => `<button class="chip ${f.cat === c ? 'on' : ''}" data-filter="icons:cat:${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <div class="icon-grid">${shown.map(iconCard).join('')}</div>
      ${list.length > shown.length ? moreBtn('icons', list.length - shown.length) : ''}`;
  }

  function viewShadows() {
    const cats = ['الكل'].concat([...new Set(DATA.shadows.map(g => g.cat))]);
    const f = state.filters.shadows;
    const list = f.cat === 'الكل' ? DATA.shadows : DATA.shadows.filter(g => g.cat === f.cat);
    return `<div class="section-head">
        <div><h2>الظلال</h2><p>${DATA.shadows.length} ظل box-shadow جاهز: ناعم، حاد، طبقات، توهج، داخلي وحواف. المعاينة شغالة بنفس القيمة اللي بتتنسخ.</p></div>
        <a class="btn sm" href="#/grads">شوف التدرجات</a>
      </div>
      <div class="chips">${cats.map(c => `<button class="chip ${f.cat === c ? 'on' : ''}" data-filter="shadows:cat:${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <div class="grad-grid">${list.map(g => `<article class="grad-card">
        <div class="sh-preview"><span class="sh-box shadow-${esc(g.id)}"></span></div>
        <div class="grad-body">
          <div class="grad-title"><b>${esc(g.ar)}</b><small>${esc(g.en)}</small></div>
          <p>${esc(g.desc)}</p>
          <div class="grad-foot">
            <span class="tag">${esc(g.cat)}</span>
            <span style="margin-inline-start:auto;display:flex;gap:4px">
              ${starBtn('shadow', g.id)}
              <button class="btn sm ghost" data-act="copy-shadow" data-id="${esc(g.id)}"><svg class="ico"><use href="#i-copy"/></svg>CSS</button>
            </span>
          </div>
        </div>
      </article>`).join('')}</div>`;
  }

  const GRAD_KIND_AR = { linear: 'خطي', radial: 'دائري', conic: 'مخروطي', mesh: 'شبكي' };

  function viewGrads() {
    const kinds = ['الكل'].concat([...new Set(DATA.grads.map(g => g.kind))]);
    const f = state.filters.grads;
    const list = f.kind === 'الكل' ? DATA.grads : DATA.grads.filter(g => g.kind === f.kind);
    return `<div class="section-head">
        <div><h2>التدرجات</h2><p>${DATA.grads.length} تدرّج CSS جاهز: خطي، دائري، مخروطي، وشبكي. كل واحد معاينته شغالة جنب كوده.</p></div>
        <a class="btn sm" href="#/themes">شوف الثيمات الكاملة</a>
      </div>
      <div class="chips">${kinds.map(k => `<button class="chip ${f.kind === k ? 'on' : ''}" data-filter="grads:kind:${esc(k)}">${esc(GRAD_KIND_AR[k] || k)}</button>`).join('')}</div>
      <div class="grad-grid">${list.map(g => `<article class="grad-card">
        <div class="grad-preview grad-${esc(g.id)}"><span>${esc(g.ar)}</span></div>
        <div class="grad-body">
          <div class="grad-title"><b>${esc(g.ar)}</b><small>${esc(g.en)}</small></div>
          <p>${esc(g.desc)}</p>
          <div class="grad-foot">
            <span class="tag">${esc(g.cat)}</span>
            <span class="tag">${esc(GRAD_KIND_AR[g.kind] || g.kind)}</span>
            <span style="margin-inline-start:auto;display:flex;gap:4px">
              ${starBtn('grad', g.id)}
              <button class="btn sm ghost" data-act="copy-grad" data-id="${esc(g.id)}"><svg class="ico"><use href="#i-copy"/></svg>CSS</button>
            </span>
          </div>
        </div>
      </article>`).join('')}</div>`;
  }

  function viewThemes() {
    const moods = ['الكل'].concat([...new Set(DATA.themes.map(t => t.mood.split(',')[0]))]);
    const f = state.filters.themes;
    const list = f.mood === 'الكل' ? DATA.themes : DATA.themes.filter(t => t.mood.includes(f.mood));
    return `<div class="section-head">
        <div><h2>الثيمات</h2><p>${DATA.themes.length} ثيم كامل: خلفية، سطح، نص، لون إجراء، وخط. المعاينة تحت كل واحد بتشتغل بنفس ألوانه.</p></div>
      </div>
      <div class="chips">${moods.map(m => `<button class="chip ${f.mood === m ? 'on' : ''}" data-filter="themes:mood:${esc(m)}">${esc(m)}</button>`).join('')}</div>
      <div class="theme-grid">${list.map(t => `<article class="theme">
        <div class="theme-preview" style="background:${esc(t.bg[0])};color:${esc(t.text)};font-family:${esc(t.font)},system-ui">
          <div class="tp-row"><span class="tp-dot" style="background:${esc(t.accent)}"></span><span class="tp-title">عنوان بالثيم</span></div>
          <div class="tp-sub" style="color:${esc(t.muted)}">نص ثانوي — ${esc(t.ar)}</div>
          <div class="tp-card" style="background:${esc(t.surface)};color:${esc(t.text)};border-radius:${t.radius}px">
            <span>سطح الكارت</span><span style="color:${esc(t.accent2)}">٩٢٪</span>
          </div>
          <div class="tp-btn" style="background:${esc(t.accent)};color:#fff;border-radius:${t.radius}px">إجراء أساسي</div>
        </div>
        <div class="theme-body"><b>${esc(t.ar)}</b><span class="tag">${esc(t.mood)}</span>
          <span class="tag">${esc(t.font.split(',')[0])}</span>
          <span style="margin-inline-start:auto;display:flex;gap:4px">
            ${starBtn('theme', t.en)}
            <button class="btn sm ghost" data-act="copy-theme" data-id="${esc(t.en)}"><svg class="ico"><use href="#i-copy"/></svg>CSS</button>
          </span>
        </div>
      </article>`).join('')}</div>`;
  }

  const promptCard = (p) => `<article class="prompt">
        <div class="prompt-top"><b>${esc(p.title)}</b><span class="cat">${esc(p.cat)}</span></div>
        <p class="clamp" data-body>${esc(p.body)}</p>
        <div class="prompt-foot">
          <button class="btn sm primary" data-act="copy-prompt" data-id="${esc(p.title)}"><svg class="ico"><use href="#i-copy"/></svg>انسخ البرومبت</button>
          <button class="btn sm ghost" data-act="expand">اقرأ الكل</button>
          <span style="margin-inline-start:auto">${starBtn('prompt', p.title)}</span>
        </div>
      </article>`;

  function viewPrompts() {
    const cats = ['الكل'].concat([...new Set(DATA.prompts.map(p => p.cat))]);
    const f = state.filters.prompts;
    const list = f.cat === 'الكل' ? DATA.prompts : DATA.prompts.filter(p => p.cat === f.cat);
    const shown = list.slice(0, state.shown.prompts);
    return `<div class="section-head">
        <div><h2>البرومبتات</h2><p>${DATA.prompts.length} برومبت جاهز على ١٠ مجالات. مكتوبين بصيغة: دور، مهمة، قيود، شكل المخرج.</p></div>
        <span class="muted" style="font-size:13px">${list.length} نتيجة</span>
      </div>
      <div class="chips">${cats.map(c => `<button class="chip ${f.cat === c ? 'on' : ''}" data-filter="prompts:cat:${esc(c)}">${esc(c)}${c !== 'الكل' ? `<b>${DATA.prompts.filter(p => p.cat === c).length}</b>` : ''}</button>`).join('')}</div>
      <div class="prompt-grid">${shown.map(promptCard).join('')}</div>
      ${list.length > shown.length ? `<div style="text-align:center;margin-top:22px"><button class="btn" data-act="more" data-type="prompts">عرض المزيد (${list.length - shown.length})</button></div>` : ''}`;
  }

  const skillCard = (s) => `<article class="skill">
        <div class="skill-top"><span class="skill-name">${esc(s.repoPath || s.repo)}</span><span class="cat">${esc(s.cat)}</span></div>
        <p>${esc(s.desc || 'بدون وصف في المصدر.')}</p>
        <div class="skill-foot">
          <code class="install">${esc(s.install)}</code>
          <button class="btn sm" data-act="copy-text" data-text="${esc(s.install)}" aria-label="انسخ أمر التثبيت"><svg class="ico"><use href="#i-copy"/></svg></button>
          <a class="btn sm primary" href="${esc(s.url)}" target="_blank" rel="noopener"><svg class="ico"><use href="#i-link"/></svg>افتح</a>
          ${starBtn('skill', s.url)}
        </div>
      </article>`;

  function viewSkills() {
    const cats = ['الكل'].concat([...new Set(DATA.skills.map(s => s.cat))]);
    const f = state.filters.skills;
    let list = DATA.skills;
    if (f.cat !== 'الكل') list = list.filter(s => s.cat === f.cat);
    if (f.featured) list = list.filter(s => s.featured);
    const shown = list.slice(0, state.shown.skills);
    return `<div class="section-head">
        <div><h2>المهارات</h2><p>${DATA.skills.length} مهارة من جيت هاب، كل رابط اتفحص وردّ 200. المميزة ${DATA.skills.filter(s => s.featured).length}. الأمر جاهز للنسخ.</p></div>
        <a class="btn sm" href="#/sources">المصادر</a>
      </div>
      <div class="chips">
        <button class="chip ${f.featured ? 'on' : ''}" data-filter="skills:featured:1">المميزة بس</button>
        ${cats.map(c => `<button class="chip ${f.cat === c ? 'on' : ''}" data-filter="skills:cat:${esc(c)}">${esc(c)}${c !== 'الكل' ? `<b>${DATA.skills.filter(s => s.cat === c).length}</b>` : ''}</button>`).join('')}
      </div>
      <div class="skill-list">${shown.map(skillCard).join('')}</div>
      ${list.length > shown.length ? `<div style="text-align:center;margin-top:22px"><button class="btn" data-act="more" data-type="skills">عرض المزيد (${list.length - shown.length})</button></div>` : ''}`;
  }

  const ROADMAP = [
    { when: 'اليوم — ١٢ ديسمبر', state: 'done', title: 'الأساس', badge: 'خلص', items: [
      '١٠٠ أنيميشن CSS مكتوبين بإيد، بمعاينة حية جانب الكود.',
      '٦١ لوحة ألوان و٢٤ ثيم كامل بمعاينة.',
      '٩٠ برومبت على ١٠ مجالات.',
      '٤٨١ مهارة من جيت هاب، كل رابط متفحص (HTTP 200)، و٢٤٩ مميزة.',
      'المكتبة نفسها: بحث فوري، تصفية، مفضلة، وضع ليلي/نهاري أوتوماتيك.'
    ]},
    { when: 'الأسبوع الأول', state: 'now', title: 'التوسيع المنظم', badge: 'شغال', items: [
      'الوصول لـ٣٠٠ أنيميشن: إضافة حركات Scroll وSVG وLottie جاهزة.',
      '١٠٠ ثيم كامل بأكواد CSS جاهزة للنسخ، مع نسخة فاتحة وداكنة لكل ثيم.',
      '٢٠٠ برومبت، ولكل برومبت نسخة إنجليزية جانب العربية.',
      '١٠٠٠ مهارة، مع فلتر «شغالة على Claude / Codex / Cursor».'
    ]},
    { when: 'الأسبوع الثاني', state: 'next', title: 'التجربة والتنظيم', badge: 'بعد كده', items: [
      'صفحة تفاصيل لكل أنيميشن: الكود، الشرح، ومعاينة على عناصر مختلفة (زرار، كارت، صورة).',
      'مجموعات جاهزة: «صفحة هبوط كاملة»، «لوحة تحكم»، «متجر» — ثيم + أنيميشن + برومبت.',
      'مولّد: تختار الحركة واللون والمدة وتاخد كود جاهز.',
      'بحث بالكلام الطبيعي بدل الكلمات المفتاحية.'
    ]},
    { when: 'الأسبوع الثالث', state: 'next', title: 'النمو للـ١٠٠٠٠', badge: 'الهدف', items: [
      '١٠٠٠ كود أنيميشن وتأثير، مقسّمين على ٢٥ تصنيف فرعي.',
      'استيراد من مكتبات جيت هاب المفتوحة مع ذكر المصدر والترخيص لكل عنصر.',
      'صفحة لكل تصنيف بمقدمة تشرح إمتى تستخدمه.',
      'لوحة إحصائيات: أكتر حاجة بتتنسخ، وأكتر تصنيف بيتزار.'
    ]},
    { when: 'بعد كده', state: 'next', title: 'المكتبة اللي بتشتغل لوحدها', badge: 'مستمر', items: [
      'تحديث أسبوعي للمهارات: فحص الروابط أوتوماتيك وشيل اللي اتقفل.',
      'تصدير مجموعة كملف واحد (ZIP) تنزّلها وتستخدمها أوفلاين.',
      'API بسيط: أي مشروع تاني يسحب منه الألوان والأنيميشن.',
      'نسخة إنجليزية كاملة للمكتبة.'
    ]}
  ];

  function viewRoadmap() {
    return `<div class="section-head">
        <div><h2>خريطة التطوير</h2><p>مكتوبة هنا وفي المستودع. كل مرحلة ليها نتيجة بتتشاف مش وعد.</p></div>
        <a class="btn sm" href="https://github.com/Alambrator100k/Skills-Library/blob/main/ROADMAP.md" target="_blank" rel="noopener">ROADMAP.md</a>
      </div>
      <div class="timeline">${ROADMAP.map(p => `<div class="phase ${p.state}">
        <h3>${esc(p.title)} <span class="when">${esc(p.when)}</span>
          <span class="badge ${p.state === 'done' ? 'ok' : ''}">${esc(p.badge)}</span></h3>
        <ul>${p.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>
      </div>`).join('')}</div>
      <div class="empty" style="margin-top:10px;text-align:right">
        <b>قاعدة الشغل:</b> مفيش عنصر بيتضاف قبل ما يشتغل ويتشاف. العدد مش هدف في حد ذاته — اللي يهم إن كل حاجة هنا تنفع تستخدمها فورًا.
      </div>`;
  }


  function viewFavs() {
    const keys = Object.keys(state.favs).filter(k => k !== '__filter');
    if (!keys.length) return `<div class="section-head"><div><h2>المفضلة</h2><p>لسه فاضي. دوس النجمة على أي عنصر وهيظهر هنا.</p></div></div>
      <div class="empty">اضغط النجمة جنب أي أنيميشن أو لون أو ثيم أو برومبت أو مهارة، وهتلاقيها كلها في الصفحة دي.</div>`;
    const byType = { anim: [], pal: [], theme: [], grad: [], shadow: [], icon: [], section: [], prompt: [], skill: [] };
    keys.forEach(k => {
      const i = k.indexOf(':');
      const type = k.slice(0, i), id = k.slice(i + 1);
      if (type === 'anim') { const a = DATA.anim.find(x => x.id === id); if (a) byType.anim.push(a); }
      if (type === 'pal') { const a = DATA.pal.find(x => x.en === id); if (a) byType.pal.push(a); }
      if (type === 'theme') { const a = DATA.themes.find(x => x.en === id); if (a) byType.theme.push(a); }
      if (type === 'grad') { const a = DATA.grads.find(x => x.id === id); if (a) byType.grad.push(a); }
      if (type === 'shadow') { const a = DATA.shadows.find(x => x.id === id); if (a) byType.shadow.push(a); }
      if (type === 'icon') { const a = DATA.icons.find(x => x.id === id); if (a) byType.icon.push(a); }
      if (type === 'section') { const a = DATA.sections.find(x => x.id === id); if (a) byType.section.push(a); }
      if (type === 'prompt') { const a = DATA.prompts.find(x => x.title === id); if (a) byType.prompt.push(a); }
      if (type === 'skill') { const a = DATA.skills.find(x => x.url === id); if (a) byType.skill.push(a); }
    });
    const sec = (title, route, items, render) => items.length ? `<div class="res-group">
        <h3>${title}<span>${items.length}</span></h3>
        <div class="grid">${items.map(render).join('')}</div>
        <a class="btn sm ghost" href="#/${route}" style="margin-top:10px">روح للقسم</a>
      </div>` : '';
    return `<div class="section-head"><div><h2>المفضلة</h2><p>${keys.length} عنصر محفوظ على الجهاز ده.</p></div></div>` +
      sec('أنيميشن', 'anim', byType.anim, animCard) +
      sec('ألوان', 'colors', byType.pal, p => `<article class="pal"><div class="swatches">${p.colors.map(c => `<span class="sw" style="background:${esc(c)}"></span>`).join('')}</div><div class="pal-body"><b>${esc(p.ar)}</b><small>${esc(p.en)}</small></div></article>`) +
      sec('ثيمات', 'themes', byType.theme, t => `<article class="theme"><div class="theme-preview" style="background:${esc(t.bg[0])};color:${esc(t.text)}"><div class="tp-title">${esc(t.ar)}</div><div class="tp-sub" style="color:${esc(t.muted)}">${esc(t.mood)}</div><div class="tp-btn" style="background:${esc(t.accent)};color:#fff">إجراء</div></div><div class="theme-body"><b>${esc(t.ar)}</b></div></article>`) +
      sec('تدرجات', 'grads', byType.grad, g => `<article class="grad-card"><div class="grad-preview grad-${esc(g.id)}"></div><div class="grad-body"><b>${esc(g.ar)}</b><p>${esc(g.desc)}</p></div></article>`) +
      sec('ظلال', 'shadows', byType.shadow, g => `<article class="grad-card"><div class="sh-preview"><span class="sh-box shadow-${esc(g.id)}"></span></div><div class="grad-body"><b>${esc(g.ar)}</b><p>${esc(g.desc)}</p></div></article>`) +
      sec('أيقونات', 'icons', byType.icon, g => `<article class="icon-card"><div class="icon-preview"${g.color ? ` style="color:${esc(g.color)}"` : ''}>${g.svg}</div><div class="icon-body"><b>${esc(g.ar)}</b><small>${esc(g.en)}</small></div></article>`) +
      sec('أقسام', 'sections', byType.section, g => `<article class="sec-card"><div class="sec-preview">${g.html}</div><div class="sec-body"><b>${esc(g.ar)}</b><small>${esc(g.en)}</small></div></article>`) +
      sec('برومبتات', 'prompts', byType.prompt, p => `<article class="prompt"><div class="prompt-top"><b>${esc(p.title)}</b><span class="cat">${esc(p.cat)}</span></div><p class="clamp">${esc(p.body)}</p><div class="prompt-foot"><button class="btn sm primary" data-act="copy-prompt" data-id="${esc(p.title)}">انسخ</button></div></article>`) +
      sec('مهارات', 'skills', byType.skill, s => `<article class="skill"><div class="skill-top"><span class="skill-name">${esc(s.repoPath || s.repo)}</span><span class="cat">${esc(s.cat)}</span></div><p>${esc(s.desc || '')}</p><div class="skill-foot"><code class="install">${esc(s.install)}</code><a class="btn sm primary" href="${esc(s.url)}" target="_blank" rel="noopener">افتح</a></div></article>`);
  }


  const SOURCES = [
    { group: 'مكتبات حركة وواجهات', items: [
      { n: 'Animate.css', u: 'https://github.com/animate-css/animate.css', d: 'أشهر مكتبة أنيميشن CSS جاهزة. مرجع للأسماء والمنحنيات.' },
      { n: 'Animista', u: 'https://animista.net/', d: 'مولّد أنيميشن CSS بتتحكم في المدة والمنحنى وتاخد الكود.' },
      { n: 'Hover.css', u: 'https://github.com/IanLunn/Hover', d: 'مكتبة تأثيرات مرور على الأزرار والروابط.' },
      { n: 'Magic Animations', u: 'https://github.com/miniMAC/magic', d: 'تأثيرات حركة غير تقليدية وسريعة.' },
      { n: 'anime.js', u: 'https://github.com/juliangarnier/anime', d: 'محرك حركة بالجافاسكريبت للحركات المركّبة.' },
      { n: 'GSAP', u: 'https://gsap.com/', d: 'أقوى محرك حركة للويب، للتايم لاين والـScroll.' },
      { n: 'Motion', u: 'https://motion.dev/', d: 'مكتبة حركة حديثة خفيفة، بديل لـFramer Motion.' },
      { n: 'AOS', u: 'https://github.com/michalsnik/aos', d: 'ظهور العناصر عند التمرير بأسطر قليلة.' },
      { n: 'Lottie', u: 'https://github.com/airbnb/lottie-web', d: 'تشغيل حركات After Effects كـJSON في المتصفح.' },
      { n: 'Tailwind Animate', u: 'https://github.com/jamiebuilds/tailwindcss-animate', d: 'إضافات حركة لمشاريع Tailwind.' },
      { n: 'css-doodle', u: 'https://github.com/css-doodle/css-doodle', d: 'رسم أنماط وخلفيات بالـCSS.' }
    ]},
    { group: 'قوائم مهارات وأدوات', items: [
      { n: 'awesome-agent-skills', u: 'https://github.com/VoltAgent/awesome-agent-skills', d: 'أكبر قائمة مهارات وكلاء، مختارة من فرق حقيقية.' },
      { n: 'awesome-claude-code', u: 'https://github.com/hesreallyhim/awesome-claude-code', d: 'أوامر وقواعد وأدوات لـClaude Code.' },
      { n: 'awesome-claude-skills (BehiSecc)', u: 'https://github.com/BehiSecc/awesome-claude-skills', d: 'قائمة مهارات مصنّفة بالمهام.' },
      { n: 'awesome-claude-skills (Composio)', u: 'https://github.com/ComposioHQ/awesome-claude-skills', d: 'مهارات وتكاملات جاهزة.' },
      { n: 'awesome-claude-skills (travisvn)', u: 'https://github.com/travisvn/awesome-claude-skills', d: 'مهارات مختارة ومجرّبة.' },
      { n: 'anthropics/skills', u: 'https://github.com/anthropics/skills', d: 'المهارات الرسمية من أنثروبيك.' }
    ]}
  ];

  function viewSources() {
    return `<div class="section-head">
        <div><h2>المصادر</h2><p>كل حاجة في المكتبة لها مصدر معروف. دي المكتبات والقوائم اللي بنجمع منها، وكلها متحققة.</p></div>
      </div>` +
      SOURCES.map(g => `<div class="res-group"><h3>${esc(g.group)}<span>${g.items.length}</span></h3>
        <div class="skill-list">${g.items.map(i => `<article class="skill">
          <div class="skill-top"><span class="skill-name">${esc(i.n)}</span></div>
          <p style="direction:rtl;text-align:right">${esc(i.d)}</p>
          <div class="skill-foot"><a class="btn sm primary" href="${esc(i.u)}" target="_blank" rel="noopener">
            <svg class="ico"><use href="#i-link"/></svg>افتح المصدر</a></div>
        </article>`).join('')}</div></div>`).join('') +
      `<div class="empty" style="text-align:right;margin-top:8px">
        <b>ملاحظة:</b> الأنيميشن اللي في المكتبة مكتوب بإيد هنا، مش منسوخ من المكتبات دي. المكتبات دي مصادر تعلّم ومراجع، وأي عنصر مستقبلي يتاخد منها هيتكتب معاه اسمه وترخيصه.
      </div>`;
  }

  function viewSearch() {
    const q = norm(state.query);
    const hit = (o) => norm([o.ar, o.en, o.title, o.name, o.repo, o.desc, o.body, (o.tags || []).join(' '), o.cat].join(' ')).includes(q);
    const groups = [
      ['anim', 'أنيميشن', DATA.anim.filter(hit)],
      ['colors', 'ألوان', DATA.pal.filter(hit)],
      ['themes', 'ثيمات', DATA.themes.filter(hit)],
      ['grads', 'تدرجات', DATA.grads.filter(hit)],
      ['shadows', 'ظلال', DATA.shadows.filter(hit)],
      ['icons', 'أيقونات', DATA.icons.filter(hit)],
      ['sections', 'أقسام', DATA.sections.filter(hit)],
      ['prompts', 'برومبتات', DATA.prompts.filter(hit)],
      ['skills', 'مهارات', DATA.skills.filter(hit)]
    ];
    const total = groups.reduce((n, g) => n + g[2].length, 0);
    if (!total) return `<div class="section-head"><div><h2>نتائج البحث</h2><p>مفيش نتائج لـ «${esc(state.query)}». جرّب كلمة أقصر أو بالإنجليزي.</p></div></div>`;
    return `<div class="section-head"><div><h2>نتائج «${esc(state.query)}»</h2><p>${total} نتيجة في المكتبة كلها.</p></div></div>` +
      groups.filter(g => g[2].length).map(([route, label, list]) => `<div class="res-group">
        <h3>${label}<span>${list.length}</span></h3>
        ${list.slice(0, 6).map(o => `<a class="res-row" href="#/${route}"><b>${esc(o.ar || o.title || o.repo || o.en || '')}</b>
          <small>${esc(o.cat || o.en || (o.tags || []).join(' · ') || '')}</small></a>`).join('')}
        ${list.length > 6 ? `<a class="btn sm ghost" href="#/${route}" data-search-jump="${esc(state.query)}">شوف باقي ${list.length - 6} في ${label}</a>` : ''}
      </div>`).join('');
  }

  /* ───────── render ───────── */
  let moreObs = null;
  function watchMore() {
    if (!('IntersectionObserver' in window)) return;
    if (moreObs) moreObs.disconnect();
    moreObs = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.click(); } });
    }, { rootMargin: '800px 0px' });
    $$('button[data-act="more"]').forEach((b) => { if (!b.disabled) moreObs.observe(b); });
  }

  function render() {
    const main = $('#main');
    const r = state.route;
    let html = '';
    if (r === 'anim') html = viewAnim();
    else if (r === 'colors') html = viewColors();
    else if (r === 'themes') html = viewThemes();
    else if (r === 'grads') html = viewGrads();
    else if (r === 'shadows') html = viewShadows();
    else if (r === 'icons') html = viewIcons();
    else if (r === 'sections') html = viewSections();
    else if (r === 'prompts') html = viewPrompts();
    else if (r === 'skills') html = viewSkills();
    else if (r === 'sources') html = viewSources();
    else if (r === 'roadmap') html = viewRoadmap();
    else if (r === 'favs') html = viewFavs();
    else if (r === 'search') html = viewSearch();
    else html = viewHome();
    main.innerHTML = html + `<footer class="foot">
      <a href="#/roadmap">خريطة التطوير</a>
      <a href="https://github.com/Alambrator100k/Skills-Library" target="_blank" rel="noopener">المستودع</a>
      <a href="#/anim">الأنيميشن</a><a href="#/skills">المهارات</a>
      <span>مكتبة الإمبراطور · كل عنصر متحقّق</span>
    </footer>`;
    paintNav();
    if (r === 'anim' || r === 'home') mountPreviews(main);
    watchMore();
    main.scrollTop = 0;
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }

  function listFor(type) {
    if (type === 'anim') {
      const f = state.filters.anim;
      let l = DATA.anim;
      if (f.cat !== 'الكل') l = l.filter(a => a.cat === f.cat);
      if (f.featured) l = l.filter(a => a.featured);
      return l;
    }
    if (type === 'prompts') {
      const f = state.filters.prompts;
      return f.cat === 'الكل' ? DATA.prompts : DATA.prompts.filter(p => p.cat === f.cat);
    }
    if (type === 'icons') {
      const f = state.filters.icons;
      return f.cat === 'الكل' ? DATA.icons : DATA.icons.filter(g => g.cat === f.cat);
    }
    if (type === 'sections') {
      const f = state.filters.sections;
      return f.cat === 'الكل' ? DATA.sections : DATA.sections.filter(g => g.cat === f.cat);
    }
    if (type === 'skills') {
      const f = state.filters.skills;
      let l = DATA.skills;
      if (f.cat !== 'الكل') l = l.filter(s => s.cat === f.cat);
      if (f.featured) l = l.filter(s => s.featured);
      return l;
    }
    return [];
  }

  function parseHash() {
    const h = location.hash.replace(/^#\/?/, '');
    const [route] = h.split('?');
    return NAV.some(n => n.id === route) || route === 'search' || route === 'favs' ? route : 'home';
  }

  /* ───────── events ───────── */
  function wire() {
    window.addEventListener('hashchange', () => {
      state.route = parseHash();
      state.shown = { anim: CHUNK, prompts: CHUNK, skills: CHUNK, pal: 999, themes: 999, grads: 999, shadows: 999, icons: CHUNKS.icons, sections: CHUNKS.sections };
      render();
    });

    $('#q').addEventListener('input', (e) => {
      const v = e.target.value.trim();
      state.query = v;
      if (v.length >= 2) {
        if (state.route !== 'search') location.hash = '#/search';
        else render();
      } else if (state.route === 'search') {
        location.hash = '#/home';
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && document.activeElement !== $('#q')) { e.preventDefault(); $('#q').focus(); }
    });

    $('#favBtn').addEventListener('click', () => { location.hash = '#/favs'; });

    $('#main').addEventListener('click', (e) => {
      const t = e.target.closest('[data-act],[data-filter],.anim-stage');
      if (!t) return;

      const filt = t.dataset.filter;
      if (filt) {
        const [sec, key, val] = filt.split(':');
        if (sec === 'skills' && key === 'featured') state.filters.skills.featured = !state.filters.skills.featured;
        else if (sec === 'skills') { state.filters.skills.cat = val; }
        else state.filters[sec][key] = val;
        state.shown[sec === 'colors' ? 'anim' : sec] = CHUNKS.anim;
        if (CHUNKS[sec]) state.shown[sec] = CHUNKS[sec];
        render();
        return;
      }

      const act = t.dataset.act;
      if (!act) {
        if (t.classList.contains('anim-stage')) replay(t);
        return;
      }
      if (act === 'fav') {
        const on = toggleFav(t.dataset.type, t.dataset.id);
        t.classList.toggle('on', on);
        t.innerHTML = `<svg class="ico"><use href="#${on ? 'i-star-fill' : 'i-star'}"/></svg>`;
        toast(on ? 'اتضاف للمفضلة' : 'اتشال من المفضلة');
        return;
      }
      if (act === 'code') {
        const panel = $(`[data-panel="${t.dataset.id}"]`);
        panel.classList.toggle('open');
        t.classList.toggle('primary', panel.classList.contains('open'));
        return;
      }
      if (act === 'copy-code') {
        const a = DATA.anim.find(x => x.id === t.dataset.id);
        if (a) copy(a.css, 'الكود');
        return;
      }
      if (act === 'copy-html') {
        const a = DATA.anim.find(x => x.id === t.dataset.id);
        if (a) {
          const cls = 'anim-' + a.id;
          const tag = a.preview === 'text' ? `<span class="${cls}">نصك هنا</span>`
            : a.preview === 'pill' ? `<button class="${cls}">اضغط هنا</button>`
            : `<div class="${cls}" style="width:120px;height:120px;border-radius:16px;background:#6366f1"></div>`;
          copy(tag, 'HTML');
        }
        return;
      }
      if (act === 'copy-text') { copy(t.dataset.text, ''); return; }
      if (act === 'copy-prompt') {
        const p = DATA.prompts.find(x => x.title === t.dataset.id);
        if (p) copy(p.body, 'البرومبت');
        return;
      }
      if (act === 'copy-section') {
        const g = DATA.sections.find(x => x.id === t.dataset.id);
        if (g) copy(g.html + '\n\n<style>\n' + g.css + '\n</style>', 'القسم');
        return;
      }
      if (act === 'copy-icon') {
        const g = DATA.icons.find(x => x.id === t.dataset.id);
        if (g) copy(g.color ? g.svg.replace(/currentColor/g, g.color) : g.svg, 'الأيقونة');
        return;
      }
      if (act === 'copy-shadow') {
        const g = DATA.shadows.find(x => x.id === t.dataset.id);
        if (g) copy(g.css, 'الظل');
        return;
      }
      if (act === 'copy-grad') {
        const g = DATA.grads.find(x => x.id === t.dataset.id);
        if (g) copy(g.css, 'التدرّج');
        return;
      }
      if (act === 'copy-theme') {
        const th = DATA.themes.find(x => x.en === t.dataset.id);
        if (th) {
          const css = `:root{\n  --bg:${th.bg[0]};\n  --bg-alt:${th.bg[1]};\n  --surface:${th.surface};\n  --text:${th.text};\n  --muted:${th.muted};\n  --accent:${th.accent};\n  --accent-2:${th.accent2};\n  --radius:${th.radius}px;\n  --font:${th.font},system-ui,sans-serif;\n}`;
          copy(css, 'الثيم');
        }
        return;
      }
      if (act === 'expand') {
        const p = $('[data-body]', t.closest('.prompt'));
        p.classList.toggle('clamp');
        t.textContent = p.classList.contains('clamp') ? 'اقرأ الكل' : 'اقفل';
        return;
      }
      if (act === 'more') {
        const type = t.dataset.type;
        const gridSel = { anim: '.anim-grid', prompts: '.prompt-grid', skills: '.skill-list', icons: '.icon-grid', sections: '.sec-grid' }[type];
        const renderOne = { anim: animCard, prompts: promptCard, skills: skillCard, icons: iconCard, sections: sectionCard }[type];
        const grid = $(gridSel);
        if (!grid || !renderOne) return;
        const list = listFor(type);
        const have = grid.children.length;
        if (have >= list.length) { const w = t.parentElement; if (w) w.remove(); return; }
        t.disabled = true;
        t.textContent = 'بيحمّل…';
        const chunk = list.slice(have, have + (CHUNKS[type] || CHUNK));
        let html = '';
        for (let k = 0; k < chunk.length; k++) { try { html += renderOne(chunk[k]); } catch (e) {} }
        try { grid.insertAdjacentHTML('beforeend', html); } catch (e) {}
        state.shown[type] = grid.children.length;
        if (type === 'anim') mountPreviews(grid);
        const left = list.length - grid.children.length;
        if (left <= 0) { const w = t.parentElement; if (w) w.remove(); }
        else { t.disabled = false; t.textContent = 'عرض المزيد (' + left + ')'; }
        watchMore();
        return;
      }
    });
  }

  function replay(stage) {
    const sample = $('.sample', stage);
    const cls = 'anim-' + stage.dataset.anim;
    const item = DATA.anim.find(a => a.id === stage.dataset.anim);
    if (!item) return;
    if (LOOP_CATS.includes(item.cat)) { sample.classList.remove(cls); void sample.offsetWidth; sample.classList.add(cls); return; }
    sample.classList.remove(cls);
    void sample.offsetWidth;
    sample.classList.add(cls);
  }

  /* ───────── boot ───────── */
  async function boot() {
    initTheme();
    renderNav();
    try {
      state.favs = JSON.parse(localStorage.getItem('lib_favs') || '{}');
    } catch (e) { state.favs = {}; }
    paintFavCount();

    // أي ملفات محتوى إضافية بتتقرأ تلقائيًا: animations-2.json، animations-3.json ...
    const ANIM_FILES = ['animations.json', 'animations-2.json', 'animations-3.json', 'animations-4.json', 'animations-5.json', 'animations-6.json', 'animations-7.json', 'animations-8.json', 'animations-9.json', 'animations-10.json', 'animations-11.json', 'animations-12.json', 'animations-13.json', 'animations-14.json'];
    const LOAD_FAILS = [];
    const load = async (url) => {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const r = await fetch(url, attempt ? { cache: 'reload' } : undefined);
          if (r.ok) return await r.json();
        } catch (e) {}
        await new Promise(res => setTimeout(res, 150 * (attempt + 1)));
      }
      LOAD_FAILS.push(url);
      return [];
    };
    const loadMany = async (urls, group) => {
      const out = [];
      for (let i = 0; i < urls.length; i += group) {
        const part = await Promise.all(urls.slice(i, i + group).map(load));
        part.forEach(p => out.push(...p));
      }
      return out;
    };
    // المرحلة الأولى: كل اللي الصفحة الأولى محتاجاه (بدون المهارات والبرومبتات، أكبر ملفين)
    const [animParts, pal, themes, grads, shadows, icons, sections] = await Promise.all([
      loadMany(ANIM_FILES, 3), load('palettes.json'), load('themes.json'),
      load('gradients.json'), load('shadows.json'), load('icons.json'), load('sections.json')
    ]);
    DATA.anim = animParts.flat();
    DATA.pal = pal || []; DATA.themes = themes || []; DATA.grads = grads || [];
    DATA.shadows = shadows || []; DATA.icons = icons || []; DATA.sections = sections || [];

    injectAnimCss();
    state.route = parseHash();
    render();
    paintNav();
    wire();

    const warnIfFailed = () => {
      if (!LOAD_FAILS.length) return;
      const warn = document.createElement('div');
      warn.className = 'load-warn';
      warn.innerHTML = 'بعض ملفات المكتبة مبتحمّلش دلوقتي (' + LOAD_FAILS.length + ' ملف). اعمل تحديث للصفحة.';
      document.body.insertBefore(warn, document.body.firstChild);
    };
    warnIfFailed();

    // المرحلة التانية: البرومبتات والمهارات بعد ما الصفحة تكون ظهرت
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
    idle(async () => {
      const [prompts, skills] = await Promise.all([load('prompts.json'), load('skills.json')]);
      DATA.prompts = prompts || []; DATA.skills = skills || [];
      paintNav();
      if (['prompts', 'skills', 'search', 'home', 'favs'].includes(state.route)) render();
      warnIfFailed();
    });
  }

  boot();
})();
