# 2027 行銷人才職能白皮書網站

獨立網站，包含首頁、20 格 M×A 互動、八章原生網頁研究導讀、完整 PDF 的 Email 領取、Resend 聯絡人分群與收寄信事件

正式網址：https://whitepaper.thinkwithblack.com/，寄件與回信地址為 whitepaper@mail.thinkwithblack.com。部署與實測證據見 `DEPLOYMENT.md`

## 本機預覽

在本目錄執行：

```sh
npm ci
npm run db:migrate
npm run dev
```

預覽網址：http://127.0.0.1:5187/

檢查命令：

```sh
npm run typecheck
npm test
npm run build
```

測試使用獨立的暫存 D1 與可控 Resend 傳輸，涵蓋領取、訂閱、退訂保留、並行重送、失敗重試、Webhook 簽章與事件順序。本機開發資料庫位於本目錄 .wrangler

## 原始內容與版本

- `content/source-manifest.json` 記錄 Google Doc 來源與擷取版本
- `content/source-text.txt` 保存原文，`content/whitepaper.json` 保存完整結構化正文，供來源保留檢查使用
- `content/chapter-summaries.json` 提供八章公開重點、精要論述、原生圖解與工作啟示；`content/research-sources.json` 提供七筆原始研究來源
- `content/literature-reviews.json` 提供八章文獻回顧與七筆研究的方法、範圍、原文位置；各章列作者年份引用與本章書目，並可與全書來源頁往返
- `content/chapter-previews.json` 與 `design/gamma-chapters` 保存歷史 Gamma 版本的對應與製作紀錄
- `public/figures` 保存依 v0.2 原始素材重輸出的 27 張自足 SVG，原 WebP 保留供既有連結使用
- `public/downloads` 保存圖表清晰版 v0.2 PDF，50 頁正文與原文一致
- `npm run content:check` 比對完整原文，涵蓋八章、摘要、附錄、參考資料、表格與註腳

完整版依來源 v0.2 呈現；網站各章以原生研究摘要提供核心重點，完整論述、案例與管理附錄透過 Email 領取 PDF。首頁的配套測驗入口採 2026-12-10 實際測驗站的 25 題、M2／A2 初步推定狀態

八章採章節研究結構，搭配出版式大標、引言與圖文節奏。圖解以 HTML 文字、列表及矩陣呈現，手機維持原生字級，並提供對應清晰原圖的參照。來源段落對照保存在 `design/editorial-reader/source-map.json`，文字審查、桌機／360px、正式讀回與原始雜湊保存在 `evidence/editorial-reader`；文獻回顧的研究核對、保留檢查與閱讀證據位於 `evidence/literature-review`。正式建置核對公開產物採用摘要資料

共用頁尾對齊正式測驗站的 Marketing Skills 介紹、導覽與公司署名，角色、研究說明與後台指向測驗站，政策與條款使用品牌既有正式頁面。對照與桌機／手機證據位於 `evidence/footer-alignment`

## GA 與 Meta

沿用 ThinkWithBlack 主站的 GA4 `G-T2PJR9T5EN` 與 Meta Pixel `1896556794468089`，提供頁面瀏覽追蹤。訪客接受分析與廣告 Cookie 後啟用，可透過頁尾「Cookie 設定」拒絕與撤回；選擇保存在本站，與 Email 領取同意及更新訂閱各自管理。來源、26 項測試與正式瀏覽器證據位於 `evidence/analytics-install`

## Resend 設定

伺服器從 `.dev.vars` 讀取本機金鑰，部署時使用 Worker Secrets。參考 `.dev.vars.example`；金鑰檔由 gitignore 排除

| 欄位 | 用途 |
| --- | --- |
| RESEND_API_KEY | 可操作 Contacts、Segments、Topics 與 Emails 的專用金鑰 |
| RESEND_FROM | 經驗證網域的寄件名稱與地址 |
| RESEND_REPLY_TO | Resend Inbox 承接的回信地址 |
| RESEND_SEGMENT_ID | 白皮書讀者專用 Segment |
| RESEND_TOPIC_ID | 讀者主動勾選後加入的更新 Topic |
| RESEND_WEBHOOK_SECRET | Webhook 簽章密鑰 |

更新 Topic 採 `default_subscription: opt_out`，依表單主動勾選寫入 `opt_in`；既有聯絡人的全域退訂狀態保留。後續研究更新以該 Topic 的 Broadcast 寄送，提供訂閱管理入口。[Resend Topics](https://resend.com/docs/dashboard/contacts/manage-topics)

領取信使用單次交易信，設定相同領取識別碼的 Idempotency-Key。資料庫保存寄送結果與並行租約，Resend 的冪等保留期間為 24 小時。[Resend Idempotency Keys](https://resend.com/docs/dashboard/emails/idempotency-keys)

收信由 Resend Inboxes 儲存並管理完整對話，需有啟用收信的已驗證網域。[Resend Inboxes](https://resend.com/docs/dashboard/inboxes/introduction)

Webhook 路徑為 `/api/resend/webhook`，接受以下事件：

- email.sent、email.delivered、email.bounced、email.complained、email.failed
- email.received、inbox.email.received

服務以原始 request body 驗證簽章與時效，保存事件 ID、信件 ID、類型及時間，並依最新的寄送事件更新領取狀態。[Resend 簽章驗證](https://resend.com/docs/webhooks/verify-webhooks-requests)、[Inboxes 收信事件](https://resend.com/docs/webhooks/inboxes/email-received)

## 正式服務配置

`wrangler.jsonc` 為本機開發配置，`wrangler.production.json` 為正式配置，使用獨立 D1、正式 HTTPS 網址與 `APP_ENV=production`。使用者已授權首次正式發布，migration、Secrets、收件匣與 Webhook 均已配置並實測讀回

正式建置：

```sh
npm run build:production
```

建置完成會核對正式網址、D1 與環境標記，移除產生的預覽秘密檔，檢查產物包含的內容。正式發布從產生的 Worker 設定讀取配置，使用 `--secrets-file .wrangler/deploy-secrets.json` 同時上傳加密 Secrets；該本機檔案由 gitignore 排除

目前郵件網域採已核准的 `mail.thinkwithblack.com`，平台設定與 DNS 驗證結果記錄在 `evidence/resend-setup.json`、`evidence/resend-domain.json`。金鑰保留於本機秘密檔案

## 驗收產物

Git 儲存庫包含網站程式、內容、公開素材、測試與建置需要的兩份雜湊基準；其餘 `evidence/` 紀錄、`outputs/`、`promotion/`、金鑰與本機資料庫保留於原工作目錄

`evidence/tests.txt`、`typecheck.txt`、`build.txt` 保存原始命令輸出；桌機與手機截圖保存於同目錄。`TASK_LEDGER.md` 對應規格與目前驗收狀態

## 圖表清晰版

`content/figures.json` 對照 27 個正文圖號與 v0.2 素材代碼，包含來源及輸出雜湊。`design/figure-sources-v0.2` 保存原始可編輯 SVG，網站使用中文字形轉為向量輪廓的自足 SVG；`outputs/figures-clear` 提供 4000×2500 PNG 與全套 ZIP

來源為 [正式 v0.2 圖卡素材包](https://drive.google.com/file/d/1Y6Vmx5EO_CEWMV8WnDU3oNMEK4CMU5e4/view)，依 [v0.2 圖表與圖卡對照表](https://docs.google.com/document/d/1qyrO69BuHA0qq-GfDYULymQCXoI7Fbp-1Er0R_5YtWo/edit) 選用 27 張正文圖。原始 PDF 及 WebP 保存在 `evidence/figure-refresh/before`

重製腳本使用 Python、FontTools、PyMuPDF、Pillow，以及 NotoSansTC Regular／Bold 字型；`--regular`、`--bold` 可指定字型位置。重製與核對命令：

```sh
PYTHONPATH=.wrangler/figure-tools python3 scripts/rebuild-figures.py
python3 scripts/check-figures.py
npm run content:check
```

`check-figures.py` 逐張比對正式素材、文字、圖形、箭頭、色彩、4K 尺寸與 PDF 的實際渲染，並核對 PDF 全部正文、50 頁頁序及原圖位置。`evidence/figure-refresh/verification.json` 保存逐張結果，九份 review 圖保存全套視覺覆核頁
