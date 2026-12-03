# LM — Local Mail 官方網站

LM (Local Mail) 的靜態官方網站，包含產品總覽、隱私權政策與支援中心。
設計延續 LM App 的「墨（Ink）」視覺系統：黑白暖灰、極細分隔線、橘色僅保留給「等你回覆」，支援淺／深色模式，且全站零第三方追蹤腳本。

## 頁面結構

- `index.html` — 產品總覽、互動式 App 預覽、L0–L4 分級架構與本機模型列表
- `privacy.html` — 隱私權政策（系統權限、本機儲存路徑、網路連線透明揭露與資料清除方式）
- `support.html` — 支援中心（四步快速上手、即時搜尋與分類篩選 FAQ、問題回報）

## 本機預覽

```bash
python3 -m http.server 4880
```

然後打開 `http://localhost:4880`。
