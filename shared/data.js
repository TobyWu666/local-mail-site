// 假資料：所有人名、公司皆為虛構
window.MAILS = [
  { id: 1, from: "林子凱", ini: "子凱", hue: 212, lang: "中", subject: "下週工作坊的場地確認", cat: "工作", reply: true, time: "09:41",
    summary: "場地已確認 12/10（四）14–18 點；請回覆人數、茶點預算、開場時長。", action: "加標籤「工作」「需要回覆」" },
  { id: 2, from: "田中 優", ini: "優", hue: 178, lang: "日", subject: "展示会の打ち合わせについて", zh: "關於展覽的討論", cat: "工作", reply: true, time: "09:20",
    summary: "想約 12/9（三）14:00 線上討論京都展覽的場地、預算與翻譯分工，請確認時間。", action: "加標籤「工作」「需要回覆」" },
  { id: 3, from: "Klaus Weber", ini: "KW", hue: 28, lang: "德", subject: "Angebot für die Übersetzung", zh: "翻譯報價", cat: "工作", reply: true, time: "08:12",
    summary: "德文版手冊翻譯報價 EUR 2,400、兩週交件，希望 12/15 前確認。", action: "加標籤「工作」「需要回覆」" },
  { id: 4, from: "Mira Chen", ini: "MC", hue: 330, lang: "英", subject: "Coffee next week?", zh: "下週喝咖啡？", cat: "個人", reply: true, time: "08:40",
    summary: "週二到週五在台北，想約見面聊你在做的新工具。", action: "加標籤「需要回覆」" },
  { id: 5, from: "晨光印刷", ini: "晨", hue: 42, lang: "中", subject: "名片打樣已完成，請確認", cat: "工作", reply: true, time: "昨天",
    summary: "名片打樣 PDF 已附上，確認後三個工作天交貨。", action: "加標籤「工作」「需要回覆」" },
  { id: 6, from: "Northwind Studio", ini: "N", hue: 150, lang: "英", subject: "Invoice INV-20418", zh: "發票 INV-20418", cat: "帳單", time: "08:55",
    summary: "設計服務費 USD 1,250，12/31 到期。", action: "移到「帳單」" },
  { id: 7, from: "Northwind 航空", ini: "N", hue: 196, lang: "中", subject: "您的電子機票：台北 → 京都 12/20", cat: "旅行", time: "07:55",
    summary: "12/20 08:15 桃園 T2 出發，訂位代號 K7XQ2M。", action: "移到「旅行」" },
  { id: 8, from: "慢讀週報", ini: "慢", hue: 270, lang: "中", subject: "第 112 期｜好的介面，是看不見的介面", cat: "電子報", time: "08:30",
    summary: "談「退後的設計」，另推薦三本排版書。", action: "封存 · 週六摘要" },
  { id: 9, from: "Harbor CI", ini: "H", hue: 230, lang: "英", subject: "Build #482 passed on main", zh: "main 建置成功 #482", cat: "通知", time: "07:30",
    summary: "214 項測試全部通過。", action: "封存" },
  { id: 10, from: "Nimbus 雲端", ini: "N", hue: 220, lang: "中", subject: "儲存空間已使用 92%", cat: "通知", time: "07:02",
    summary: "雲端空間快滿，建議清理大型檔案。", action: "封存" },
];

window.CAT_KEY = { "工作": "work", "個人": "personal", "帳單": "bill", "旅行": "travel", "電子報": "news", "通知": "notice", "需要回覆": "reply" };
window.catChip = (c) => `<span class="cat" style="--c:var(--c-${CAT_KEY[c] || "notice"})"><i></i>${c}</span>`;
window.av = (m, s = 30) => `<span class="av" style="--h:${m.hue};width:${s}px;height:${s}px;font-size:${Math.round(s * 0.36)}px">${m.ini}</span>`;
window.langTag = (m) => (m.lang !== "中" ? `<span class="lang">${m.lang} → 中</span>` : "");

// 調色盤與深淺色：?p=forest&theme=dark、localStorage、總覽頁 postMessage；按 D 切深淺、按 P 換調色盤
(() => {
  const root = document.documentElement, q = new URLSearchParams(location.search);
  const PALS = ["ink", "native", "forest", "sand"];
  const apply = (p, t) => {
    if (p) { root.dataset.p = p; localStorage.setItem("lm-p", p); }
    if (t) { root.classList.toggle("dark", t === "dark"); localStorage.setItem("lm-t", t); }
  };
  apply(q.get("p") || localStorage.getItem("lm-p") || "ink", q.get("theme") || localStorage.getItem("lm-t") || "light");
  addEventListener("keydown", (e) => {
    if (e.metaKey) return;
    if (e.key === "d") apply(null, root.classList.contains("dark") ? "light" : "dark");
    if (e.key === "p") apply(PALS[(PALS.indexOf(root.dataset.p) + 1) % PALS.length]);
  });
  addEventListener("message", (e) => { if (e.data) apply(e.data.palette, e.data.theme); });
})();

window.RULES = [
  { name: "需要回覆", desc: "有人在等我回答問題、確認時間或做決定的信", act: "標旗標 + 標籤", n: 5 },
  { name: "工作", desc: "跟工作室專案、客戶、合作夥伴、報價有關的信", act: "加標籤", n: 14 },
  { name: "帳單", desc: "發票、收據、付款通知、訂閱扣款", act: "移到資料夾「帳單」", n: 6 },
  { name: "旅行", desc: "機票、訂房、行程確認", act: "移到資料夾「旅行」", n: 3 },
  { name: "電子報", desc: "我訂閱的電子報、部落格、產品更新", act: "封存，週六早上整理成一則摘要", n: 9 },
  { name: "通知", desc: "系統自動寄的：CI、雲端空間、登入提醒", act: "封存", n: 11 },
];

window.JP = {
  src: ["お疲れ様です。田中です。", "3月の京都展示会について、一度オンラインで打ち合わせをさせていただけないでしょうか。", "候補日：12月9日（水）14:00〜15:00", "議題：会場の候補（2か所）、全体予算、翻訳の体制", "ご都合をお知らせいただけますと幸いです。", "田中 優"],
  dst: ["辛苦了，我是田中。", "關於 3 月的京都展覽，想跟您約一次線上會議。", "候選時間：12 月 9 日（三）14:00–15:00", "議題：場地候選（兩處）、整體預算、翻譯分工", "再麻煩告訴我您方便的時間。", "田中 優"],
};

const P = {
  flagI: '<path d="M5 21V4"/><path d="M5 4h12l-2.5 4L17 12H5"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  mail: '<rect x="2.5" y="4.5" width="19" height="15" rx="2.5"/><path d="m3 6 9 7 9-7"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  doc: '<path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8z"/><path d="M14 2.5V8h5.5"/>',
  translate: '<path d="M4 5h8M8 3v2M6 5c0 4 2.5 7 6 8.5M10 5c-.5 3.5-3 6.5-6 8"/><path d="m13 21 4-9 4 9M14.5 18h5"/>',
  tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.3"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  upload: '<path d="M12 15V4M7 9l5-5 5 5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1 1 21 12z"/>',
  read: '<path d="M2 5.5h6a4 4 0 0 1 4 4V20a3 3 0 0 0-3-3H2z"/><path d="M22 5.5h-6a4 4 0 0 0-4 4V20a3 3 0 0 1 3-3h7z"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2.5"/><path d="M16 8V5.5A2.5 2.5 0 0 0 13.5 3h-8A2.5 2.5 0 0 0 3 5.5v8A2.5 2.5 0 0 0 5.5 16H8"/>',
  wifiOff: '<path d="M2 2l20 20"/><path d="M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5.2-2.8M19 13a10 10 0 0 0-2.2-1.7M2 8.8a15 15 0 0 1 4.2-2.6M22 8.8A15 15 0 0 0 10.7 5"/><circle cx="12" cy="20" r=".6"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  star: '<path d="M12 2.8l2.85 5.78 6.38.93-4.62 4.5 1.09 6.35L12 17.36l-5.7 3 1.09-6.35-4.62-4.5 6.38-.93z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  draft: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 13h6M9 17h4"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  archive: '<rect x="2.5" y="4" width="19" height="5" rx="1.2"/><path d="M4.5 9v9a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V9"/><path d="M10 13h4"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  news: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 9h10M7 13h10M7 17h6"/>',
  receipt: '<path d="M5 2.5v19l2.3-1.5 2.4 1.5 2.3-1.5 2.3 1.5 2.4-1.5 2.3 1.5v-19l-2.3 1.5-2.4-1.5-2.3 1.5-2.3-1.5-2.4 1.5z"/><path d="M9 9h6M9 13h6"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  compose: '<path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.4 2.6a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4Z"/>',
  reply: '<path d="M9 17 4 12l5-5"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/>',
  replyAll: '<path d="M7 17 2 12l5-5"/><path d="M12 17 7 12l5-5"/><path d="M22 18v-2a4 4 0 0 0-4-4H7"/>',
  forward: '<path d="m15 17 5-5-5-5"/><path d="M4 18v-2a4 4 0 0 1 4-4h12"/>',
  clip: '<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
  sparkles: '<path d="M11 3l1.8 4.9L17.7 9.7l-4.9 1.8L11 16.4l-1.8-4.9L4.3 9.7l4.9-1.8z"/><path d="M18.5 14.5l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z"/>',
  filter: '<path d="M3 6h18M7 12h10M10 18h4"/>',
  more: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  sidebar: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9.5 4v16"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h12l-2.5 4L17 12H5"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  chevronR: '<path d="m9 6 6 6-6 6"/>',
  lock: '<rect x="4.5" y="11" width="15" height="10" rx="2.5"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>',
  shield: '<path d="M12 22s8-4 8-10V5.5L12 2.5 4 5.5V12c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2.5"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
  todo: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m8 12 3 3 5-6"/>',
};
window.icon = (n, s = 16, w = 1.7) =>
  `<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${P[n]}</svg>`;

window.fitStage = () => {
  const s = document.querySelector(".stage");
  const pad = Math.min(56, innerWidth * 0.04);
  const k = Math.min((innerWidth - pad) / 1280, (innerHeight - pad) / 800);
  s.style.transform = `translate(-50%,-50%) scale(${k})`;
};
addEventListener("resize", () => window.fitStage());
