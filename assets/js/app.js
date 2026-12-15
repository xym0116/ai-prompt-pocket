/* ==========================================================================
   AI Prompt Pocket — 頁面與互動
   路由（網址 # 後面）：
     #/              首頁
     #/build/<id>    產生器（id 見 data.js 的 scenarios）
     #/refine        修改用 prompts
     #/guide         原則
   ========================================================================== */
(function () {
  'use strict';

  const D = window.APP_DATA;
  const app = document.getElementById('app');
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const ARROW = '<span class="arrow" aria-hidden="true">→</span>';
  const markBrackets = (s) => esc(s).replace(/【(.+?)】/g, '<mark class="ph">【$1】</mark>');

  /* ---------- 儲存（瀏覽器本機，不會上傳） ---------- */
  const KEY = 'aipp.v1.';
  const store = {
    get(id) { try { return JSON.parse(localStorage.getItem(KEY + id)); } catch (e) { return null; } },
    set(id, v) { try { localStorage.setItem(KEY + id, JSON.stringify(v)); } catch (e) { /* 無痕模式等情況，忽略 */ } }
  };

  /* ---------- 複製 ---------- */
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      ta.remove();
      return ok;
    }
  }
  let toastTimer;
  function toast(msg) {
    const t = $('.toast');
    t.textContent = msg;
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('is-on'), 2200);
  }
  function flashButton(btn, label) {
    if (!btn) return;
    const original = btn.dataset.label || btn.innerHTML;
    btn.dataset.label = original;
    btn.classList.add('is-done');
    btn.textContent = label;
    clearTimeout(btn._t);
    btn._t = setTimeout(() => { btn.classList.remove('is-done'); btn.innerHTML = original; }, 1600);
  }
  async function doCopy(text, btn, msg) {
    const ok = await copyText(text);
    if (ok) { flashButton(btn, '已複製 ✓'); toast(msg || '已複製到剪貼簿，貼到你的 AI 工具中吧'); }
    else toast('無法自動複製，請手動選取文字複製');
  }

  /* ---------- 風格縮圖 ---------- */
  function artHTML(kind, styleId) {
    if (kind === 'doc') {
      return '<span class="doc-art" aria-hidden="true">' +
        '<span class="doc-page"><i class="t"></i><i></i><i class="s"></i><i></i><i class="x"></i></span>' +
        '<span class="doc-page"><i class="t"></i><i class="s"></i><i></i><i class="a"></i><i></i><i class="x"></i></span></span>';
    }
    if (kind === 'script') {
      return '<span class="script-art" aria-hidden="true">' +
        ['00:00', '00:30', '01:45', '03:20'].map((t) => `<span><span>${t}</span><i></i></span>`).join('') + '</span>';
    }
    const inner = `<span class="art art--${kind} st-${styleId}" aria-hidden="true"><i class="a-grid"></i><i class="a-media"></i><i class="a-rule"></i><i class="a-title"></i><i class="a-sub"></i><i class="a-lines"><b></b><b></b><b></b></i><i class="a-bars"><b></b><b></b><b></b><b></b><b></b></i></span>`;
    return kind === 'web'
      ? `<span class="art-web" aria-hidden="true"><span class="art-chrome"><b></b><b></b><b></b></span>${inner}</span>`
      : inner;
  }

  /* ======================================================================
     首頁
     ====================================================================== */
  function renderHome() {
    const S = (id) => D.scenarios.find((s) => s.id === id);
    const refineCount = D.refine.reduce((n, g) => n + g.items.length, 0);

    const card = (s, variant, style) => {
      const head = `<span class="sc-top"><span class="label"><b>${s.no}</b> / ${s.en}</span></span><span><h3>${s.name}</h3></span>`;
      const body = `<p>${s.tagline}</p><span class="go">開始填寫 ${ARROW}</span>`;
      const art = `<span class="art-slot">${artHTML(s.art, style)}</span>`;
      if (variant === 'feature') {
        return `<a class="sc-card sc-card--feature" href="#/build/${s.id}"><span class="sc-text">${head}${body}</span>${art}</a>`;
      }
      return `<a class="sc-card sc-card--${variant}" href="#/build/${s.id}">${head}${art}${body}</a>`;
    };

    const segs = [
      '這是通識課的期末分組報告，主題是生成式 AI 對寫作業的影響。我們做了 120 份問卷。',
      '聽眾是各科系的大學生，大多用過 ChatGPT，但沒有研究背景。',
      '請逐頁輸出：一句話標題、最多 3 個重點、視覺建議、講者備註。',
      '15 分鐘、不超過 14 頁；不要捏造數據，缺資料處標示【需補資料】。'
    ];

    return `
<div class="page">
  <section class="hero">
    <div class="container">
      <div class="grid">
        <div class="hero-copy">
          <div class="hero-meta"><span class="line"></span><span class="label">給 AI 的 Prompt 產生器</span></div>
          <h1>找到對的 Prompt，<br>創造<span class="accent">不凡</span>的作品。</h1>
          <p class="tagline en">Your Creative Ideas, One Prompt Away.</p>
          <p class="lede">選擇你要做的東西、挑一種風格、填幾個欄位，就能得到一段完整的 prompt。簡報、講稿、專題海報、書面報告、網站，課堂與職場都適用。</p>
          <div class="hero-actions">
            <a class="btn btn--primary" href="#/build/slides">開始產生 Prompt ${ARROW}</a>
            <a class="btn" href="#/guide">先讀五個原則</a>
          </div>
        </div>
        <div class="hero-visual">
          <figure class="anatomy" style="margin:0" aria-label="一段好 prompt 的組成">
            <div class="anatomy-head">
              <span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>
              <span class="label">prompt · 簡報</span>
            </div>
            <div class="anatomy-body">
              ${segs.map((t, i) => `<div class="seg"><span class="n">0${i + 1}</span><p>${markBrackets(t)}</p></div>`).join('')}
            </div>
            <ol class="anatomy-legend">
              <li><span>01</span><strong>背景</strong></li>
              <li><span>02</span><strong>對象</strong></li>
              <li><span>03</span><strong>格式</strong></li>
              <li><span>04</span><strong>限制</strong></li>
            </ol>
          </figure>
        </div>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="container">
      <div class="section-head">
        <span class="label"><b>01</b> — What to create</span>
        <h2>你想做什麼？</h2>
        <p>每一種情境都有專屬的欄位與提示、可以挑選的風格，以及學生版、職場版兩種範例。</p>
      </div>
      <div class="scenarios">
        ${card(S('slides'), 'feature', 'editorial')}
        ${card(S('poster'), 'tall', 'swiss')}
        ${card(S('report'), 'third')}
        ${card(S('script'), 'third')}
        ${card(S('website'), 'third', 'data')}
        <a class="refine-band" href="#/refine">
          <span>
            <span class="label"><b>06</b> / Refine</span>
            <h3>修改用 Prompts</h3>
            <p>第一版從來不是終點。${refineCount} 段來回修改用的 prompt：批評、濃縮、換對象、只改指定部分⋯⋯所有情境都適用。</p>
            <span class="more">看全部修改用 prompts ${ARROW}</span>
          </span>
          <span class="diff" aria-hidden="true">
            <span style="display:block" class="cmt">只修改第 3 頁的標題，其他部分保持不變。</span>
            <span style="display:block" class="del">使用頻率</span>
            <span style="display:block" class="add">68% 的學生每週至少用一次 AI 寫作業</span>
          </span>
        </a>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="container">
      <div class="section-head">
        <span class="label"><b>02</b> — How it works</span>
        <h2>三個步驟</h2>
      </div>
      <div class="steps">
        <div class="step"><span class="big">1</span><h3>選情境與風格</h3><p>簡報、講稿、海報、報告或網站，再挑一種視覺風格或文體。</p></div>
        <div class="step"><span class="big">2</span><h3>填空</h3><p>每個欄位都附提示，告訴你怎麼寫才具體。完整的 prompt 會即時出現在旁邊。</p></div>
        <div class="step"><span class="big">3</span><h3>複製、貼上、來回修改</h3><p>貼到 ChatGPT、Claude、Gemini 等任何 AI 工具，再用修改用 prompts 一步步調整。</p></div>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="container">
      <div class="section-head">
        <span class="label"><b>03</b> — Principles</span>
        <h2>寫好 prompt 的五個原則</h2>
        <span class="head-side"><a class="more" href="#/guide">完整說明與範例 ${ARROW}</a></span>
      </div>
      <div class="p-list">
        ${D.principles.map((p) => `
          <div class="p-row">
            <span class="label"><b>${p.no}</b></span>
            <h3>${p.name}<span class="en">${p.en}</span></h3>
            <p>${p.why}</p>
          </div>`).join('')}
      </div>
    </div>
  </section>
</div>`;
  }

  /* ======================================================================
     產生器
     ====================================================================== */
  function renderBuild(sc) {
    const visual = sc.styleMode === 'visual';
    const styles = visual ? D.visualStyles : sc.styles;

    const defaults = {};
    sc.fields.forEach((f) => {
      if (f.default !== undefined) defaults[f.key] = f.default;
      else if (f.type === 'select') defaults[f.key] = f.options[0][0];
      else if (f.type === 'check') defaults[f.key] = false;
      else defaults[f.key] = '';
    });
    const saved = store.get(sc.id) || {};
    const st = {
      values: Object.assign({}, defaults, saved.values || {}),
      style: saved.style || sc.defaultStyle,
      lang: saved.lang || 'zh',
      ask: saved.ask !== undefined ? saved.ask : true
    };

    /* --- HTML --- */
    const fieldHTML = (f) => {
      const id = 'f-' + f.key;
      const val = st.values[f.key];
      const req = f.required ? '<span class="req">必填</span>' : '';
      const desc = f.hint ? ` aria-describedby="${id}-h"` : '';
      const reqAttr = f.required ? ' aria-required="true"' : '';
      let ctl;
      if (f.type === 'textarea') {
        ctl = `<textarea class="textarea" id="${id}" name="${f.key}" rows="${f.rows || 3}" placeholder="${esc(f.placeholder || '')}"${desc}${reqAttr}>${esc(val || '')}</textarea>`;
      } else if (f.type === 'select') {
        ctl = `<select class="select" id="${id}" name="${f.key}"${desc}>${f.options.map(([v, l]) => `<option value="${v}"${v === val ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
      } else {
        ctl = `<input class="input" id="${id}" name="${f.key}" type="text" value="${esc(val || '')}" placeholder="${esc(f.placeholder || '')}"${desc}${reqAttr}>`;
      }
      return `<div class="field"><label for="${id}">${esc(f.label)} ${req}</label>${ctl}${f.hint ? `<p class="hint" id="${id}-h">${esc(f.hint)}</p>` : ''}</div>`;
    };

    const styleOpt = (s) => `
      <label class="style-opt">
        <input type="radio" name="style" value="${s.id}"${s.id === st.style ? ' checked' : ''}>
        <span class="style-card">
          <span class="check-dot" aria-hidden="true"></span>
          ${visual ? `<span class="art-slot">${artHTML(sc.art, s.id)}</span>` : ''}
          <span><strong>${s.name}</strong><span class="en">${s.en}</span></span>
          <small>${s.desc}</small>
        </span>
      </label>`;

    const checks = sc.fields.filter((f) => f.type === 'check');
    const inputs = sc.fields.filter((f) => f.type !== 'check');

    app.innerHTML = `
<div class="page" data-page="build">
  <div class="container">
    <header class="page-head">
      <div class="crumbs label"><a href="#/">首頁</a><span>/</span><span>產生器</span><span>/</span><b>${sc.en}</b></div>
      <h1>${sc.name}<span class="en">${sc.en}</span></h1>
      <p class="lede">${sc.tagline}</p>
      <nav class="tabs" aria-label="選擇情境">
        ${D.scenarios.map((s) => `<a href="#/build/${s.id}"${s.id === sc.id ? ' aria-current="page"' : ''}><span class="label">${s.no}</span>${s.name}</a>`).join('')}
      </nav>
    </header>

    <div class="build">
      <form class="build-form" id="form" autocomplete="off" novalidate>
        <div class="note"><span class="label">Note</span><p>${sc.note}</p></div>

        <fieldset class="fs">
          <legend class="sr-only">選擇${sc.styleLabel || '視覺風格'}</legend>
          <div class="fs-head"><span class="label"><b>A</b></span><h2>選擇${sc.styleLabel || '視覺風格'}</h2><span class="hint">${visual ? '縮圖只是示意，AI 會依描述給你配色與版面建議' : '決定整份內容的語氣'}</span></div>
          <div class="styles${visual ? '' : ' styles--tone'}">${styles.map(styleOpt).join('')}</div>
          <div class="style-detail" id="styleDetail"></div>
        </fieldset>

        <fieldset class="fs">
          <legend class="sr-only">填寫內容</legend>
          <div class="fs-head"><span class="label"><b>B</b></span><h2>填寫內容</h2><span class="hint">先填「必填」，其他越多越好</span></div>
          ${inputs.map(fieldHTML).join('')}
        </fieldset>

        <fieldset class="fs">
          <legend class="sr-only">輸出設定</legend>
          <div class="fs-head"><span class="label"><b>C</b></span><h2>輸出設定</h2></div>
          <div class="field">
            <span class="field-label">產出內容的語言</span>
            <div class="seg-ctl" role="radiogroup" aria-label="產出內容的語言">
              <label><input type="radio" name="lang" value="zh"${st.lang === 'zh' ? ' checked' : ''}><span>繁體中文</span></label>
              <label><input type="radio" name="lang" value="en"${st.lang === 'en' ? ' checked' : ''}><span>English</span></label>
            </div>
          </div>
          <div class="opts">
            <label class="check"><input type="checkbox" name="ask"${st.ask ? ' checked' : ''}> 資訊不足時，讓 AI 先問我問題</label>
            ${checks.map((f) => `<label class="check"><input type="checkbox" name="${f.key}"${st.values[f.key] ? ' checked' : ''}> ${esc(f.label)}</label>`).join('')}
          </div>
        </fieldset>
      </form>

      <aside class="build-side" aria-label="產生的 prompt">
        <div class="preview">
          <div class="pv-head"><span class="label">Your Prompt</span><span class="count" id="count"></span></div>
          <div class="pv-ex">
            <span class="label">範例</span>
            <button type="button" class="btn btn--sm btn--ghost" data-ex="student">學生版</button>
            <button type="button" class="btn btn--sm btn--ghost" data-ex="work">職場版</button>
            <span class="spacer"></span>
            <button type="button" class="btn btn--sm btn--ghost" data-clear>清空</button>
          </div>
          <pre class="pv-body" id="pv" tabindex="0" aria-live="off"></pre>
          <div class="pv-foot">
            <span class="status" id="status"><i></i><span></span></span>
            <button type="button" class="btn btn--primary" data-copy>複製 Prompt</button>
          </div>
        </div>

        <section class="follow">
          <h2>貼上之後，可以這樣追問</h2>
          <p>AI 回覆第一版之後，在同一段對話裡接著用。【】處換成你的內容。</p>
          ${sc.followups.map((f, i) => `
            <div class="f-item">
              <div><strong>${f.title}</strong><p>${markBrackets(f.text)}</p></div>
              <button type="button" class="btn btn--sm" data-fcopy="${i}" aria-label="複製：${esc(f.title)}">複製</button>
            </div>`).join('')}
          <div class="f-item" style="grid-template-columns:1fr"><a class="more" href="#/refine">更多修改用 prompts ${ARROW}</a></div>
        </section>
      </aside>
    </div>
  </div>

  <div class="mbar">
    <span class="status" id="mstatus"><i></i><span></span></span>
    <button type="button" class="btn btn--primary" data-copy>複製 Prompt</button>
  </div>
</div>`;

    document.body.classList.add('has-mbar');

    /* --- 行為 --- */
    const root = $('[data-page="build"]');
    const form = $('#form', root);
    const pv = $('#pv', root);
    let current = '';

    function readForm() {
      sc.fields.forEach((f) => {
        const el = form.elements.namedItem(f.key); // 用 namedItem，避免欄位名稱（如 length）撞到內建屬性
        if (!el) return;
        st.values[f.key] = f.type === 'check' ? el.checked : el.value;
      });
      const s = $('input[name="style"]:checked', form);
      st.style = s ? s.value : null;
      const l = $('input[name="lang"]:checked', form);
      st.lang = l ? l.value : 'zh';
      st.ask = form.elements.namedItem('ask').checked;
    }

    function fillForm() {
      sc.fields.forEach((f) => {
        const el = form.elements.namedItem(f.key); // 用 namedItem，避免欄位名稱（如 length）撞到內建屬性
        if (!el) return;
        if (f.type === 'check') el.checked = !!st.values[f.key];
        else el.value = st.values[f.key] || '';
      });
      $$('input[name="style"]', form).forEach((r) => { r.checked = r.value === st.style; });
    }

    function makeCtx() {
      const missing = [];
      const field = (k) => sc.fields.find((f) => f.key === k);
      const v = (k) => {
        const x = st.values[k];
        return typeof x === 'string' ? x.trim() : x || '';
      };
      return {
        v,
        on: (k) => !!st.values[k],
        need(k) {
          const x = v(k);
          if (x) return x;
          const label = field(k).label;
          missing.push(label);
          return `⟦${label}⟧`;
        },
        opt(k) {
          const o = field(k).options.find((op) => op[0] === st.values[k]);
          return o ? o[1] : '';
        },
        style: styles.find((s) => s.id === st.style) || null,
        lang: st.lang,
        ask: st.ask,
        missing
      };
    }

    function update() {
      readForm();
      const c = makeCtx();
      const text = sc.build(c).filter(Boolean).join('\n\n');
      current = text.replace(/⟦(.+?)⟧/g, '【$1】');
      pv.innerHTML = esc(text)
        .replace(/^(## .*)$/gm, '<span class="h">$1</span>')
        .replace(/⟦(.+?)⟧/g, '<mark class="ph">【$1】</mark>');
      $('#count', root).textContent = `${current.length.toLocaleString()} 字`;

      const ok = c.missing.length === 0;
      const msg = ok ? '已完成，可以複製了' : `還有 ${c.missing.length} 個必填：${c.missing.join('、')}`;
      ['#status', '#mstatus'].forEach((sel) => {
        const el = $(sel, root);
        el.classList.toggle('ok', ok);
        $('span', el).textContent = msg;
      });

      const s = c.style;
      $('#styleDetail', root).innerHTML = s
        ? `<span class="label">會寫進 prompt 的描述${s.use ? ` · 適合：${esc(s.use)}` : ''}</span>${esc(s.prompt)}`
        : '';

      root._missing = c.missing.length;
      store.set(sc.id, st);
    }

    function hasUserContent() {
      return sc.fields.some((f) => f.type !== 'select' && f.type !== 'check' && (st.values[f.key] || '').trim());
    }

    form.addEventListener('input', update);
    form.addEventListener('change', update);
    form.addEventListener('submit', (e) => e.preventDefault());

    root.addEventListener('click', (e) => {
      const copyBtn = e.target.closest('[data-copy]');
      if (copyBtn) {
        doCopy(current, copyBtn, root._missing
          ? '已複製。還有必填欄位沒填，記得在【】處補上'
          : '已複製到剪貼簿，貼到你的 AI 工具中吧');
        return;
      }
      const fBtn = e.target.closest('[data-fcopy]');
      if (fBtn) { doCopy(sc.followups[+fBtn.dataset.fcopy].text, fBtn, '已複製追問 prompt'); return; }

      const exBtn = e.target.closest('[data-ex]');
      if (exBtn) {
        const ex = sc.examples[exBtn.dataset.ex];
        if (hasUserContent() && !window.confirm('載入範例會覆蓋你目前填寫的內容，確定嗎？')) return;
        st.values = Object.assign({}, defaults, ex.values);
        st.style = ex.style || st.style;
        fillForm();
        update();
        toast(`已載入${exBtn.textContent}範例`);
        return;
      }
      if (e.target.closest('[data-clear]')) {
        if (hasUserContent() && !window.confirm('確定要清空所有欄位嗎？')) return;
        st.values = Object.assign({}, defaults);
        fillForm();
        update();
        toast('已清空');
      }
    });

    update();
  }

  /* ======================================================================
     修改用 prompts
     ====================================================================== */
  function renderRefine() {
    let idx = 0;
    const flat = [];
    const groups = D.refine.map((g, gi) => `
      <section class="r-group">
        <div class="r-aside">
          <span class="label"><b>0${gi + 1}</b> / ${g.en}</span>
          <h2>${g.group}</h2>
          <p>${g.intro}</p>
        </div>
        <div class="r-items">
          ${g.items.map((it) => {
            flat.push(it);
            const i = idx++;
            return `
            <article class="r-item">
              <div class="r-item-head">
                <div><h3>${it.title}</h3><p class="when">適用：${it.when}</p></div>
                <button type="button" class="btn btn--sm" data-rcopy="${i}" aria-label="複製：${esc(it.title)}">複製</button>
              </div>
              <p class="txt">${markBrackets(it.text)}</p>
            </article>`;
          }).join('')}
        </div>
      </section>`).join('');

    app.innerHTML = `
<div class="page" data-page="refine">
  <div class="container">
    <header class="page-head">
      <div class="crumbs label"><a href="#/">首頁</a><span>/</span><b>Refine</b></div>
      <h1>修改用 Prompts<span class="en">Refine &amp; Iterate</span></h1>
      <p class="lede">AI 給你第一版之後，用這些句子繼續對話。與其整個重來，不如具體指出要改哪裡、怎麼改，效果會好得多。</p>
      <div class="howto">
        <div><span class="label">01</span>在同一段對話中使用，AI 才會記得前面的內容。</div>
        <div><span class="label">02</span>把【】裡的文字換成你自己的情況。</div>
        <div><span class="label">03</span>一次只提一個修改方向，結果最穩定。</div>
      </div>
    </header>
    ${groups}
    <div class="cta-end" style="border-top:1px solid var(--line)">
      <h2>還沒有第一版？</h2>
      <a class="btn btn--primary" href="#/build/slides">到產生器開始 ${ARROW}</a>
    </div>
  </div>
</div>`;

    const root = $('[data-page="refine"]');
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-rcopy]');
      if (b) doCopy(flat[+b.dataset.rcopy].text, b, '已複製，記得把【】換成你的內容');
    });
  }

  /* ======================================================================
     原則
     ====================================================================== */
  function renderGuide() {
    app.innerHTML = `
<div class="page" data-page="guide">
  <div class="container">
    <header class="page-head">
      <div class="crumbs label"><a href="#/">首頁</a><span>/</span><b>Principles</b></div>
      <h1>寫好 Prompt 的五個原則<span class="en">Principles</span></h1>
      <p class="lede">不需要背公式。把 AI 想成一位很能幹、但完全不認識你的新同事：你要把它需要知道的事情告訴它。</p>
    </header>

    ${D.principles.map((p) => `
      <section class="g-row">
        <div class="g-num">${p.no}</div>
        <div class="g-main">
          <h2>${p.name}</h2><span class="en">${p.en}</span>
          <p>${p.why}</p>
        </div>
        <div class="g-cmp">
          <div class="cmp cmp--bad"><span class="label">Before</span><span>${esc(p.bad)}</span></div>
          <div class="cmp cmp--good"><span class="label">After</span><span>${markBrackets(p.good)}</span></div>
        </div>
      </section>`).join('')}

    <section class="section" style="margin-top:var(--s-7)">
      <div class="section-head">
        <span class="label"><b>!</b> — Before you hit enter</span>
        <h2>使用 AI 時的四個提醒</h2>
      </div>
      <div class="cautions">
        ${D.cautions.map((c, i) => `
          <div class="caution"><span class="label">0${i + 1}</span><h3>${c.title}</h3><p>${c.text}</p></div>`).join('')}
      </div>
    </section>

    <div class="cta-end" style="border-top:1px solid var(--line)">
      <h2>原則都懂了，直接試試看。</h2>
      <div style="display:flex;gap:12px;flex-wrap:wrap">
        <a class="btn" href="#/refine">修改用 prompts</a>
        <a class="btn btn--primary" href="#/build/slides">開始產生 Prompt ${ARROW}</a>
      </div>
    </div>
  </div>
</div>`;
  }

  /* ======================================================================
     路由
     ====================================================================== */
  let firstRender = true;
  function route() {
    const parts = location.hash.replace(/^#\/?/, '').split('/');
    const page = parts[0];
    document.body.classList.remove('has-mbar');

    let navKey = '';
    let title = 'AI Prompt Pocket — Your Creative Ideas, One Prompt Away.';
    if (page === 'build') {
      const sc = D.scenarios.find((s) => s.id === parts[1]) || D.scenarios[0];
      renderBuild(sc);
      navKey = 'build';
      title = `${sc.name} Prompt 產生器 — AI Prompt Pocket`;
    } else if (page === 'refine') {
      renderRefine();
      navKey = 'refine';
      title = '修改用 Prompts — AI Prompt Pocket';
    } else if (page === 'guide') {
      renderGuide();
      navKey = 'guide';
      title = '寫好 Prompt 的五個原則 — AI Prompt Pocket';
    } else {
      app.innerHTML = renderHome();
    }

    document.title = title;
    $$('[data-nav]').forEach((a) => {
      if (a.dataset.nav === navKey) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    if (!firstRender) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      app.focus({ preventScroll: true });
    }
    firstRender = false;
  }

  $('[data-skip]').addEventListener('click', (e) => { e.preventDefault(); app.focus(); });
  window.addEventListener('hashchange', route);
  route();
})();
