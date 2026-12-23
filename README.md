# LM — Local Mail 官方網站

LM (Local Mail) 的官方網站，包含首頁、隱私權政策、支援中心與更新紀錄。

- 網站網址：https://tobywu666.github.io/local-mail-site/
- 本機預覽：`python3 -m http.server 4880`

## 發新版時

在 `changelog.html` 最上面加一個 `<section class="release">`，把「最新版本」標籤移過去，左側目錄也加一行。內容照 [`lm-releases`](https://github.com/TobyWu666/lm-releases/releases) 的發佈說明，日期用台灣時間。`id` 用連字號（`v0-3-1`），有句點的話目錄高亮會壞掉。

如果 App 的隱私權政策（LM 專案的 `App/LM/PrivacyPolicy.swift`）改了，`privacy.html` 的內容和日期也要一起改。
