(() => {
  'use strict';

  const root = document.documentElement;
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reducedMotion) {
    root.classList.add('has-motion');
  }

  /* 分頁隱藏時暫停微循環動畫 */
  document.addEventListener('visibilitychange', () => {
    root.classList.toggle('is-paused', document.hidden);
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
     4. 首頁互動式 App 視窗預覽（含滑動分段按鈕、譯文霧轉與復原動效）
     ======================================================================== */
  const listEl = document.getElementById('demo-mail-list');
  const detailEl = document.getElementById('demo-detail');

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
    const undoneSet = new Set();

    const sparkleSvg =
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 3l1.8 4.9L17.7 9.7l-4.9 1.8L11 16.4l-1.8-4.9L4.3 9.7l4.9-1.8z"/><path d="M18.5 14.5l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z"/></svg>';
    const checkSvg =
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
    const undoSvg =
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>';
    const mailSvg =
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="4.5" width="19" height="15" rx="2.5"/><path d="m3 6 9 7 9-7"/></svg>';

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

      const segEl = document.getElementById('demo-seg');
      const bodyEl = document.getElementById('demo-body-text');
      if (segEl && bodyEl) {
        segEl.querySelectorAll('[data-body-mode]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const nextMode = btn.dataset.bodyMode;
            if (nextMode === mode) return;
            mode = nextMode;
            segEl.dataset.mode = mode;
            segEl.querySelectorAll('[data-body-mode]').forEach((b) => {
              b.classList.toggle('is-active', b.dataset.bodyMode === mode);
            });
            const nextParas = mode === 'dst' ? m.dst : m.src;
            bodyEl.classList.remove('doc-body-anim');
            void bodyEl.offsetWidth;
            bodyEl.innerHTML = nextParas.map((p) => `<p>${p}</p>`).join('');
            bodyEl.classList.add('doc-body-anim');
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

    // 平滑展開／收合 <details>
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
