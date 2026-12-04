(() => {
  'use strict';

  const root = document.documentElement;
  root.classList.add('js');
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reducedMotion) {
    root.classList.add('has-motion');
  }

  /* 分頁隱藏時暫停微循環動畫 */
  document.addEventListener('visibilitychange', () => {
    root.classList.toggle('is-paused', document.hidden);
  });

  /* ========================================================================
     0. LM 原生「化成圓」InkSpinner 引擎（完全對齊 App/LM/InkSpinner.swift）
     ======================================================================== */
  const InkSpinner = (() => {
    const NS = 'http://www.w3.org/2000/svg';
    const PERIOD = 2100;
    const N = 72;

    const lerp = (a, b, t) => a + (b - a) * t;
    const clamp = (x) => Math.max(0, Math.min(1, x));
    const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const span = (t, a, b) => clamp((t - a) / (b - a));

    // L 與 M 兩筆的中心線（344×324，與 App 端座標一致）
    const L = [[28, 28], [28, 244]];
    for (let i = 1; i <= 12; i++) {
      const a = Math.PI - (i / 12) * (Math.PI / 2);
      L.push([80 + 52 * Math.cos(a), 244 + 52 * Math.sin(a)]);
    }
    L.push([316, 296]);
    const M = [[316, 204], [316, 28], [218, 126], [120, 28]];

    const pathLen = (p) =>
      p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);

    const pointAt = (p, d) => {
      for (let i = 1; i < p.length; i++) {
        const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
        if (d <= l || i === p.length - 1) {
          const f = l > 0 ? Math.min(1, d / l) : 0;
          return [lerp(p[i - 1][0], p[i][0], f), lerp(p[i - 1][1], p[i][1], f)];
        }
        d -= l;
      }
      return p[0];
    };

    const resample = (p) => {
      const total = pathLen(p);
      return Array.from({ length: N + 1 }, (_, i) => pointAt(p, (total * i) / N));
    };

    const makeArc = (aDeg, bDeg) =>
      Array.from({ length: N + 1 }, (_, i) => {
        const r = (lerp(aDeg, bDeg, i / N) * Math.PI) / 180;
        return [172 + 128 * Math.cos(r), 162 + 128 * Math.sin(r)];
      });

    const sL = resample(L);
    const sM = resample(M);
    const aL = makeArc(209, 61);
    const aM = makeArc(29, -119);

    function toPathD(pts) {
      let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
      for (let i = 1; i < pts.length; i++) {
        d += `L${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)}`;
      }
      return d;
    }

    const staticLD = toPathD(L);
    const staticMD = toPathD(M);

    const instances = new Set();
    let rafId = 0;

    function paint(inst, phase, opacity = 1) {
      const [pL, pM] = inst.paths;
      if (phase === 0) {
        pL.setAttribute('d', staticLD);
        pM.setAttribute('d', staticMD);
        pL.setAttribute('stroke-width', '56');
        pM.setAttribute('stroke-width', '56');
        pL.setAttribute('opacity', String(opacity));
        pM.setAttribute('opacity', String(opacity));
        return;
      }
      const m = ease(span(phase, 0.1, 0.36)) - ease(span(phase, 0.66, 0.92));
      const r = -ease(span(phase, 0.1, 0.92)) * Math.PI * 2;
      const c = Math.cos(r);
      const s = Math.sin(r);
      const sw = lerp(56, 46, m).toFixed(2);

      const mix = (from, to) =>
        from.map((pt, i) => {
          const x = lerp(pt[0], to[i][0], m) - 172;
          const y = lerp(pt[1], to[i][1], m) - 162;
          return [172 + x * c - y * s, 162 + x * s + y * c];
        });

      pL.setAttribute('d', toPathD(mix(sL, aL)));
      pM.setAttribute('d', toPathD(mix(sM, aM)));
      pL.setAttribute('stroke-width', sw);
      pM.setAttribute('stroke-width', sw);
      pL.setAttribute('opacity', String(opacity));
      pM.setAttribute('opacity', String(opacity));
    }

    function tick(now) {
      rafId = 0;
      if (document.hidden) return;
      let anyActive = false;

      instances.forEach((inst) => {
        if (!inst.el.isConnected) {
          instances.delete(inst);
          return;
        }
        if (!inst.visible || !inst.running) return;

        if (reducedMotion) {
          const op = 0.7 + 0.3 * Math.sin(now / 500);
          paint(inst, 0, op);
          if (inst.once && now - inst.startAt >= PERIOD) {
            inst.running = false;
            paint(inst, 0, 1);
            if (inst.onDone) inst.onDone();
          } else {
            anyActive = true;
          }
          return;
        }

        const elapsed = now - inst.startAt;
        if (inst.once && elapsed >= PERIOD) {
          inst.running = false;
          paint(inst, 0, 1);
          if (inst.onDone) inst.onDone();
          return;
        }

        const phase = (elapsed % PERIOD) / PERIOD;
        paint(inst, phase, 1);
        anyActive = true;
      });

      if (anyActive) {
        rafId = requestAnimationFrame(tick);
      }
    }

    function ensureLoop() {
      if (!rafId && !document.hidden) {
        rafId = requestAnimationFrame(tick);
      }
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) ensureLoop();
    });

    const visObserver =
      'IntersectionObserver' in window
        ? new IntersectionObserver(
            (entries) => {
              entries.forEach((entry) => {
                const inst = entry.target._inkSpinner;
                if (!inst) return;
                inst.visible = entry.isIntersecting;
                if (inst.visible && inst.running) ensureLoop();
              });
            },
            { threshold: 0.01 }
          )
        : null;

    function create(el, size, { autoplay = false } = {}) {
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 344 324');
      svg.setAttribute('width', String(size));
      svg.setAttribute('height', String(Math.round((size * 324) / 344)));
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('stroke', 'currentColor');
      svg.setAttribute('stroke-linecap', 'round');
      svg.setAttribute('stroke-linejoin', 'round');

      const pL = document.createElementNS(NS, 'path');
      const pM = document.createElementNS(NS, 'path');
      svg.append(pL, pM);
      el.innerHTML = '';
      el.appendChild(svg);

      const inst = {
        el,
        paths: [pL, pM],
        running: autoplay,
        once: false,
        visible: true,
        startAt: performance.now(),
        onDone: null,
        playOnce(cb) {
          if (inst.running && inst.once) return;
          inst.once = true;
          inst.running = true;
          inst.startAt = performance.now();
          inst.onDone = cb || null;
          ensureLoop();
        },
        start() {
          inst.once = false;
          inst.running = true;
          inst.startAt = performance.now();
          inst.onDone = null;
          ensureLoop();
        },
        stop() {
          inst.running = false;
          paint(inst, 0, 1);
        },
      };

      paint(inst, 0, 1);
      el._inkSpinner = inst;
      instances.add(inst);
      if (visObserver) visObserver.observe(el);
      if (autoplay) ensureLoop();
      return inst;
    }

    return { create, PERIOD };
  })();

  // 掛載頁面上宣告的 InkSpinner 元素（hover = 移入時轉一圈；loop = 進入視野持續運轉）
  document.querySelectorAll('[data-ink-spinner]').forEach((el) => {
    const mode = el.dataset.inkSpinner;
    const size = Number(el.dataset.size) || 22;
    const inst = InkSpinner.create(el, size, { autoplay: mode === 'loop' });

    if (mode === 'hover') {
      const trigger = el.closest('a, button') || el;
      trigger.addEventListener('mouseenter', () => inst.playOnce());
      trigger.addEventListener('focus', () => inst.playOnce());
    }
  });

  /* ========================================================================
     1. 頂部極細閱讀進度線（全站自動掛載）
     ======================================================================== */
  const header = document.querySelector('.site-header');
  if (header) {
    const bar = document.createElement('div');
    bar.className = 'scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    header.appendChild(bar);

    let rafId = 0;
    const updateProgress = () => {
      rafId = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(updateProgress);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    updateProgress();
  }

  /* ========================================================================
     2. 深淺色切換（含圖示微旋轉與快捷鍵 D）
     ======================================================================== */
  const themeButtons = document.querySelectorAll('[data-theme-toggle]');

  const sunSvg =
    '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  const moonSvg =
    '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';

  function syncThemeIcons() {
    const isDark = root.classList.contains('dark');
    themeButtons.forEach((btn) => {
      btn.innerHTML = isDark ? sunSvg : moonSvg;
      btn.setAttribute('aria-label', isDark ? '切換為淺色外觀' : '切換為深色外觀');
    });
  }

  function toggleTheme(triggerBtn) {
    const nextDark = !root.classList.contains('dark');
    root.classList.toggle('dark', nextDark);
    try {
      localStorage.setItem('lm-site-theme', nextDark ? 'dark' : 'light');
    } catch (_) {}
    syncThemeIcons();

    if (!reducedMotion && triggerBtn) {
      triggerBtn.classList.add('is-spinning');
      setTimeout(() => triggerBtn.classList.remove('is-spinning'), 340);
    }
  }

  themeButtons.forEach((btn) => btn.addEventListener('click', () => toggleTheme(btn)));
  syncThemeIcons();

  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) return;
    if (e.key === 'd' || e.key === 'D') toggleTheme(themeButtons[0]);
  });

  /* ========================================================================
     3. 行動裝置導覽選單
     ======================================================================== */
  const menuBtn = document.getElementById('mobile-menu-btn');
  const navLinks = document.getElementById('nav-links');
  if (menuBtn && navLinks) {
    menuBtn.addEventListener('click', () => {
      const open = navLinks.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ========================================================================
     4. 首頁互動式 App 視窗預覽（融入 InkSpinner 整理與本機翻譯狀態）
     ======================================================================== */
  const listEl = document.getElementById('demo-mail-list');
  const detailEl = document.getElementById('demo-detail');
  const footEl = document.getElementById('demo-app-foot');

  if (listEl && detailEl) {
    const DEMO_MAILS = [
      {
        id: 'tanaka',
        from: '田中 優',
        ini: '優',
        addr: 'yu.tanaka@kyoto-gallery.example',
        time: '09:20',
        fullTime: '今天 09:20',
        cat: '工作',
        catDot: 'var(--c-work)',
        lang: '日',
        subject: '展示会の打ち合わせについて',
        zhSubject: '關於展覽的討論',
        summary: '想約 12/9（三）14:00 線上討論京都展覽的場地候選、整體預算與翻譯分工，請確認時間。',
        actionText: '已在郵件 App 標橘色旗標（觀察模式）',
        src: [
          'お疲れ様です。田中です。',
          '3月の京都展示会について、一度オンラインで打ち合わせをさせていただけないでしょうか。',
          '候補日：12月9日（水）14:00〜15:00',
          '議題：会場の候補（2か所）、全体予算、翻訳の体制',
          'ご都合をお知らせいただけますと幸いです。',
          '田中 優',
        ],
        dst: [
          '辛苦了，我是田中。',
          '關於 3 月的京都展覽，想跟您約一次線上會議。',
          '候選時間：12 月 9 日（三）14:00–15:00',
          '議題：場地候選（兩處）、整體預算、翻譯分工',
          '再麻煩告訴我您方便的時間。',
          '田中 優',
        ],
      },
      {
        id: 'lin',
        from: '林子凱',
        ini: '子凱',
        addr: 'zikai.lin@studio-north.example',
        time: '09:41',
        fullTime: '今天 09:41',
        cat: '工作',
        catDot: 'var(--c-work)',
        lang: '中',
        subject: '下週工作坊的場地確認',
        zhSubject: '',
        summary: '場地已確認 12/10（四）14:00–18:00；請回覆最終人數、茶點預算與開場時長。',
        actionText: '已在郵件 App 標橘色旗標（觀察模式）',
        src: [
          '早安，剛剛跟場地方確認好了，12/10（四）下午 14:00–18:00 已經保留下來。',
          '進場時間從 13:30 開始，投影機跟雙麥克風都包含在內。',
          '這兩天需要跟你確認三件事：最終出席人數、茶點預算上限，以及開場簡報預計留幾分鐘。',
          '方便的話今天下班前回我一聲，謝謝！',
        ],
        dst: null,
      },
      {
        id: 'weber',
        from: 'Klaus Weber',
        ini: 'KW',
        addr: 'k.weber@verlag-nord.example',
        time: '08:12',
        fullTime: '今天 08:12',
        cat: '工作',
        catDot: 'var(--c-work)',
        lang: '德',
        subject: 'Angebot für die Übersetzung',
        zhSubject: '手冊翻譯報價單',
        summary: '德文版手冊翻譯報價 EUR 2,400、預計兩週交件，希望 12/15 前回覆是否確認。',
        actionText: '已在郵件 App 標橘色旗標（觀察模式）',
        src: [
          'Guten Tag,',
          'vielen Dank für die Zusendung des Manuskripts. Gerne unterbreiten wir Ihnen folgendes Angebot für die Übersetzung ins Deutsche:',
          'Honorar: EUR 2.400 (netto) · Lieferzeit: ca. 2 Wochen nach Freigabe.',
          'Bitte geben Sie uns bis zum 15. Dezember kurz Bescheid, ob wir starten dürfen.',
          'Mit freundlichen Grüßen, Klaus Weber',
        ],
        dst: [
          '您好：',
          '感謝寄來手冊稿件。以下為本次德文版翻譯的正式報價：',
          '費用：EUR 2,400（未稅）· 交期：確認後約兩週內完成。',
          '再煩請於 12 月 15 日前告知是否可以啟動作業。',
          '順頌商祺，Klaus Weber',
        ],
      },
      {
        id: 'mira',
        from: 'Mira Chen',
        ini: 'MC',
        addr: 'mira@chen-notes.example',
        time: '08:40',
        fullTime: '今天 08:40',
        cat: '個人',
        catDot: 'var(--c-personal)',
        lang: '英',
        subject: 'Coffee next week?',
        zhSubject: '下週喝咖啡？',
        summary: '週二到週五人在台北，想約個下午見面聊你最近在做的本機郵件工具。',
        actionText: '已在郵件 App 標橘色旗標（觀察模式）',
        src: [
          'Hey! I will be in Taipei from Tuesday through Friday next week.',
          'Would love to catch up over coffee and hear how the local mail tool is coming along.',
          'Let me know which afternoon works best for you!',
          '— Mira',
        ],
        dst: [
          '嗨！我下週二到週五都會在台北。',
          '很想約喝杯咖啡敘敘舊，順便聽聽你最近在做的本機郵件工具進展如何。',
          '再告訴我你哪個下午比較方便！',
          '— Mira',
        ],
      },
    ];

    let selectedId = DEMO_MAILS[0].id;
    let mode = 'dst';
    let isTriaging = false;
    let txTimer = 0;
    const undoneSet = new Set();

    const sparkleSvg =
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 3l1.8 4.9L17.7 9.7l-4.9 1.8L11 16.4l-1.8-4.9L4.3 9.7l4.9-1.8z"/><path d="M18.5 14.5l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z"/></svg>';
    const checkSvg =
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
    const undoSvg =
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>';
    const mailSvg =
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="4.5" width="19" height="15" rx="2.5"/><path d="m3 6 9 7 9-7"/></svg>';

    function setFootState(triaging) {
      if (!footEl) return;
      if (triaging) {
        footEl.innerHTML = `<span class="demo-triaging-bar"><span class="ink-spinner" id="foot-spinner"></span><span>正在本機整理信件…</span></span><span class="app-foot-right tnum">41 封</span>`;
        const sp = document.getElementById('foot-spinner');
        if (sp) InkSpinner.create(sp, 14, { autoplay: true });
      } else {
        footEl.innerHTML = `<span class="live-dot" aria-hidden="true"></span><span>本機處理 · 未連網</span><span class="app-foot-right tnum">剛剛已同步</span>`;
      }
    }

    function runLiveTriage() {
      if (isTriaging) return;
      isTriaging = true;
      setFootState(true);
      const btn = document.getElementById('demo-triage-btn');
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = `<span class="ink-spinner" id="btn-spinner"></span><span>整理中…</span>`;
        const sp = document.getElementById('btn-spinner');
        if (sp) InkSpinner.create(sp, 13, { autoplay: true });
      }

      setTimeout(() => {
        isTriaging = false;
        setFootState(false);
        const btnNow = document.getElementById('demo-triage-btn');
        if (btnNow) {
          btnNow.disabled = false;
          btnNow.innerHTML = `<span class="ink-spinner" id="btn-idle-spinner"></span><span>重新整理</span>`;
          const idleSp = document.getElementById('btn-idle-spinner');
          if (idleSp) InkSpinner.create(idleSp, 13, { autoplay: false });
        }
      }, InkSpinner.PERIOD);
    }

    function renderList() {
      listEl.innerHTML = DEMO_MAILS.map((m) => {
        const isSel = m.id === selectedId;
        const langPill = m.lang !== '中' ? `<span class="lang-tag">${m.lang} → 中</span>` : '';
        return `
          <button type="button" class="mail-row ${isSel ? 'is-selected' : ''}" role="option" aria-selected="${isSel}" data-mail-id="${m.id}">
            <span class="avatar">${m.ini}</span>
            <span class="mail-row-body">
              <span class="mail-row-top">
                <span>${m.from}</span>
                ${langPill}
                <span class="mail-row-time tnum">${m.time}</span>
              </span>
              <span class="mail-row-summary">${m.summary}</span>
            </span>
          </button>`;
      }).join('');

      listEl.querySelectorAll('[data-mail-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (selectedId === btn.dataset.mailId) return;
          if (txTimer) {
            clearTimeout(txTimer);
            txTimer = 0;
          }
          selectedId = btn.dataset.mailId;
          mode = 'dst';
          renderList();
          renderDetail(true);
        });
      });
    }

    function renderDetail(animateDoc = false) {
      const m = DEMO_MAILS.find((x) => x.id === selectedId) || DEMO_MAILS[0];
      const hasTranslation = Array.isArray(m.dst);
      const showDst = hasTranslation && mode === 'dst';
      const paragraphs = showDst ? m.dst : m.src;
      const isUndone = undoneSet.has(m.id);

      const segHtml = hasTranslation
        ? `<div class="seg" id="demo-seg" data-mode="${showDst ? 'dst' : 'src'}" role="group" aria-label="切換原文與譯文">
             <span class="seg-thumb" aria-hidden="true"></span>
             <button type="button" data-body-mode="src" class="${!showDst ? 'is-active' : ''}">原文</button>
             <button type="button" data-body-mode="dst" class="${showDst ? 'is-active' : ''}">譯文</button>
           </div>`
        : `<span style="margin-left:auto;font-size:11.5px;color:var(--ink-3)">已符合閱讀語言，不需翻譯</span>`;

      detailEl.innerHTML = `
        <div class="app-right-top">
          <button type="button" class="mac-pill-btn" id="demo-triage-btn" ${isTriaging ? 'disabled' : ''}>
            <span class="ink-spinner" id="btn-idle-spinner"></span>
            <span>${isTriaging ? '整理中…' : '重新整理'}</span>
          </button>
          <span class="mac-pill-btn" aria-hidden="true">${mailSvg}在郵件 App 打開</span>
        </div>
        <div class="app-doc ${animateDoc ? 'doc-pane-anim' : ''}">
          <div class="doc-sender">
            <span class="avatar avatar-lg">${m.ini}</span>
            <div>
              <div class="doc-sender-name">${m.from}</div>
              <div class="doc-sender-addr tnum">${m.addr} · ${m.fullTime}</div>
            </div>
            <div class="doc-chips">
              <span class="cat-chip" style="--dot:${m.catDot}"><i></i>${m.cat}</span>
              <span class="cat-chip" style="--dot:var(--c-reply);color:var(--signal)"><i></i>需要回覆</span>
            </div>
          </div>

          <h3 class="doc-subject">${m.subject}</h3>
          ${m.zhSubject ? `<p class="doc-sub-zh">${m.zhSubject}</p>` : ''}

          <div class="doc-summary">
            ${sparkleSvg}
            <span>${m.summary}</span>
          </div>

          <div class="doc-body-head">
            <span class="doc-body-label">內文</span>
            ${hasTranslation ? `<span class="lang-tag">${m.lang} → 中</span>` : ''}
            ${segHtml}
          </div>

          <div class="doc-body-text" id="demo-body-text">
            ${paragraphs.map((p) => `<p>${p}</p>`).join('')}
          </div>
        </div>

        <div class="app-action-bar">
          <span class="action-status ${isUndone ? 'is-undone' : ''}" id="demo-action-status">
            ${isUndone ? undoSvg : checkSvg}
            <span>${isUndone ? '已復原：已取消郵件 App 的橘色旗標' : m.actionText}</span>
          </span>
          <button type="button" class="mac-pill-btn" id="demo-undo-btn">
            ${undoSvg}${isUndone ? '重新套用' : '復原'}
          </button>
        </div>
      `;

      const idleSp = document.getElementById('btn-idle-spinner');
      if (idleSp) InkSpinner.create(idleSp, 13, { autoplay: isTriaging });

      const triageBtn = document.getElementById('demo-triage-btn');
      if (triageBtn) triageBtn.addEventListener('click', runLiveTriage);

      const segEl = document.getElementById('demo-seg');
      const bodyEl = document.getElementById('demo-body-text');
      if (segEl && bodyEl) {
        segEl.querySelectorAll('[data-body-mode]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const nextMode = btn.dataset.bodyMode;
            if (nextMode === mode) return;
            if (txTimer) {
              clearTimeout(txTimer);
              txTimer = 0;
            }
            mode = nextMode;
            segEl.dataset.mode = mode;
            segEl.querySelectorAll('[data-body-mode]').forEach((b) => {
              b.classList.toggle('is-active', b.dataset.bodyMode === mode);
            });

            const nextParas = mode === 'dst' ? m.dst : m.src;
            if (mode === 'dst' && !reducedMotion) {
              // 切到譯文時，呈現 App 原生「化成圓」正在本機翻譯的短暫動態
              bodyEl.innerHTML = `<div class="tx-loading"><span class="ink-spinner" id="tx-spinner"></span><span>正在本機翻譯…</span></div>`;
              const txSp = document.getElementById('tx-spinner');
              if (txSp) InkSpinner.create(txSp, 18, { autoplay: true });
              txTimer = setTimeout(() => {
                txTimer = 0;
                bodyEl.classList.remove('doc-body-anim');
                void bodyEl.offsetWidth;
                bodyEl.innerHTML = nextParas.map((p) => `<p>${p}</p>`).join('');
                bodyEl.classList.add('doc-body-anim');
              }, 480);
            } else {
              bodyEl.classList.remove('doc-body-anim');
              void bodyEl.offsetWidth;
              bodyEl.innerHTML = nextParas.map((p) => `<p>${p}</p>`).join('');
              bodyEl.classList.add('doc-body-anim');
            }
          });
        });
      }

      const undoBtn = document.getElementById('demo-undo-btn');
      const statusEl = document.getElementById('demo-action-status');
      if (undoBtn && statusEl) {
        undoBtn.addEventListener('click', () => {
          if (undoneSet.has(m.id)) undoneSet.delete(m.id);
          else undoneSet.add(m.id);
          const nowUndone = undoneSet.has(m.id);
          statusEl.className = `action-status ${nowUndone ? 'is-undone' : ''} action-flash`;
          statusEl.innerHTML = `${nowUndone ? undoSvg : checkSvg}<span>${nowUndone ? '已復原：已取消郵件 App 的橘色旗標' : m.actionText}</span>`;
          undoBtn.innerHTML = `${undoSvg}${nowUndone ? '重新套用' : '復原'}`;
        });
      }
    }

    renderList();
    renderDetail(false);

    // 首次開啟頁面對話視窗後，自動示範一次俐落的 2.1 秒「化成圓」本機整理同步
    if (!reducedMotion) {
      setTimeout(() => runLiveTriage(), 950);
    }
  }

  /* ========================================================================
     5. 首頁：12 種日常分類互動預覽（含切換過場）
     ======================================================================== */
  const catPillsEl = document.getElementById('cat-pills');
  const catReadoutEl = document.getElementById('cat-readout');

  if (catPillsEl && catReadoutEl) {
    const CATEGORIES = [
      { name: '工作', dot: 'var(--c-work)', action: '標藍色旗標', desc: '公司或接案的真實 1 對 1 工作往來：專案、客戶、同事、合作夥伴、報價與面試邀約。' },
      { name: '學校', dot: 'var(--c-school)', action: '標藍色旗標', desc: '教授、助教、同學、實驗室、系辦、課程平台、作業與論文等校園往來信件。' },
      { name: '個人', dot: 'var(--c-personal)', action: '標紫色旗標', desc: '朋友、家人或熟人的私人往來、聚會邀約、出遊討論與生活閒聊。' },
      { name: '繳費', dot: 'var(--c-due)', action: '標橘色旗標', desc: '明確需要你去付款、尚未繳清的待繳通知、水電電信帳單或扣款失敗提醒。' },
      { name: '登入安全', dot: 'var(--c-security)', action: '標紅色旗標', desc: '真實發生在你帳號上的安全事件：新裝置登入、異常活動警示、密碼已變更或授權異動。' },
      { name: '旅行票券', dot: 'var(--c-travel)', action: '移到「旅行票券」', desc: '機票、訂房、高鐵火車票、活動票券與完整行程確認。' },
      { name: '帳單收據', dot: 'var(--c-bill)', action: '移到「帳單收據」', desc: '已付款收據、電子發票、信用卡對帳單、消費明細與交易完成通知。' },
      { name: '訂單物流', dot: 'var(--c-order)', action: '標黃色旗標', desc: '網購訂單成立、出貨通知、包裹物流追蹤、到貨與超商取件提醒。' },
      { name: '服務通知', dot: 'var(--c-notice)', action: '自動封存', desc: '雲端空間、社群互動、服務條款更新或系統維護等一般平台自動通知。' },
      { name: '電子報', dot: 'var(--c-news)', action: '自動封存', desc: '個人作者、媒體或專欄寄來的深度閱讀文章、部落格、設計或技術週報。' },
      { name: '廣告促銷', dot: 'var(--c-promo)', action: '自動封存', desc: '品牌、商家或平台寄來的行銷推播、商品推薦、折扣特賣與優惠券宣傳。' },
      { name: '註冊驗證', dot: 'var(--c-notice)', action: '自動封存', desc: '一次性驗證碼、信箱驗證、註冊確認、歡迎加入或密碼重設連結。' },
    ];

    let activeCatName = CATEGORIES[0].name;

    function renderCats(animate = false) {
      catPillsEl.innerHTML = CATEGORIES.map((c) => {
        const isActive = c.name === activeCatName;
        return `<button type="button" class="cat-pill-btn ${isActive ? 'is-active' : ''}" role="tab" aria-selected="${isActive}" data-cat-name="${c.name}"><i style="--dot:${c.dot}"></i>${c.name}</button>`;
      }).join('');

      const cur = CATEGORIES.find((c) => c.name === activeCatName) || CATEGORIES[0];
      catReadoutEl.classList.remove('cat-readout-anim');
      if (animate) void catReadoutEl.offsetWidth;
      catReadoutEl.innerHTML = `
        <div class="cat-rule-head">
          <span class="cat-rule-name"><i style="--dot:${cur.dot}"></i>${cur.name}</span>
          <span class="cat-rule-action">預設動作：${cur.action}</span>
        </div>
        <p class="cat-rule-desc">「${cur.desc}」</p>
        <p class="cat-rule-note">在 App 的「類別規則」裡，這段白話說明與動作隨時都能修改。</p>
      `;
      if (animate) catReadoutEl.classList.add('cat-readout-anim');

      catPillsEl.querySelectorAll('[data-cat-name]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (activeCatName === btn.dataset.catName) return;
          activeCatName = btn.dataset.catName;
          renderCats(true);
        });
      });
    }

    renderCats(false);
  }

  /* ========================================================================
     6. 捲動觸發建築線條繪製、區塊入鏡與隱私對照表打勾動效
     ======================================================================== */
  if (!reducedMotion && 'IntersectionObserver' in window) {
    const revealTargets = document.querySelectorAll('[data-reveal], [data-rule], .vault-table');

    document.querySelectorAll('.vault-table tbody tr').forEach((tr, i) => {
      tr.style.setProperty('--row-d', `${Math.min(i * 50, 220)}ms`);
    });

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );

    revealTargets.forEach((el) => io.observe(el));
  } else {
    document.querySelectorAll('[data-reveal], [data-rule], .vault-table').forEach((el) => {
      el.classList.add('is-in');
    });
  }

  /* ========================================================================
     7. 支援中心：即時搜尋、分類篩選 + 平滑 FAQ 展開／收合
     ======================================================================== */
  const faqSearch = document.getElementById('faq-search');
  const faqClear = document.getElementById('faq-search-clear');
  const faqItems = Array.from(document.querySelectorAll('.faq-item'));
  const filterBtns = Array.from(document.querySelectorAll('[data-filter]'));
  const faqCount = document.getElementById('faq-count');
  const faqEmpty = document.getElementById('faq-empty');

  if (faqItems.length > 0) {
    let activeCat = 'all';

    if (!reducedMotion && Element.prototype.animate) {
      faqItems.forEach((details) => {
        const summary = details.querySelector('summary');
        const body = details.querySelector('.faq-body');
        if (!summary || !body) return;

        let anim = null;
        summary.addEventListener('click', (e) => {
          e.preventDefault();
          if (anim) {
            anim.cancel();
            anim = null;
          }

          if (details.open) {
            const startH = body.offsetHeight;
            anim = body.animate(
              [
                { height: `${startH}px`, opacity: 1, paddingBottom: '26px' },
                { height: '0px', opacity: 0, paddingBottom: '0px' },
              ],
              { duration: 200, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
            );
            anim.onfinish = () => {
              details.open = false;
              anim = null;
            };
          } else {
            details.open = true;
            const endH = body.offsetHeight;
            anim = body.animate(
              [
                { height: '0px', opacity: 0, paddingBottom: '0px' },
                { height: `${endH}px`, opacity: 1, paddingBottom: '26px' },
              ],
              { duration: 260, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
            );
            anim.onfinish = () => {
              anim = null;
            };
          }
        });
      });
    }

    function applyFaqFilter() {
      const q = (faqSearch ? faqSearch.value : '').trim().toLowerCase();
      if (faqClear) faqClear.classList.toggle('is-visible', q.length > 0);

      let visible = 0;
      faqItems.forEach((item) => {
        const matchCat = activeCat === 'all' || item.dataset.cat === activeCat;
        const text = item.textContent.toLowerCase();
        const matchQuery = !q || text.includes(q);
        const show = matchCat && matchQuery;
        item.classList.toggle('is-hidden', !show);
        if (show) {
          visible++;
          if (q.length >= 2) item.open = true;
        }
      });

      if (faqCount) faqCount.textContent = `顯示 ${visible} 則問題`;
      if (faqEmpty) faqEmpty.classList.toggle('is-visible', visible === 0);
    }

    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCat = btn.dataset.filter || 'all';
        filterBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        applyFaqFilter();
      });
    });

    if (faqSearch) faqSearch.addEventListener('input', applyFaqFilter);
    if (faqClear && faqSearch) {
      faqClear.addEventListener('click', () => {
        faqSearch.value = '';
        faqSearch.focus();
        applyFaqFilter();
      });
    }

    applyFaqFilter();
  }

  /* ========================================================================
     8. 隱私權政策：左側目錄捲動高亮
     ======================================================================== */
  const tocLinks = Array.from(document.querySelectorAll('#toc-list a'));
  if (tocLinks.length > 0 && 'IntersectionObserver' in window) {
    const sections = tocLinks
      .map((a) => document.querySelector(a.getAttribute('href')))
      .filter(Boolean);

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = '#' + entry.target.id;
            tocLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === id));
          }
        });
      },
      { rootMargin: '-18% 0px -68% 0px', threshold: 0 }
    );

    sections.forEach((sec) => observer.observe(sec));
  }
})();
