# 2027 行銷人戰力測驗

開發測試版，載入測試題庫與測試評分條件，正式內容與發布等待作者確認

線上測試入口：[2027 行銷人戰力測驗](https://quiz.thinkwithblack.com/)

## 本機啟動

環境：Node.js 22.22.3 與 npm 10.9.8，套件版本由 package-lock.json 鎖定

```sh
npm ci
npm run setup:local
npm run dev
```

測驗首頁：<http://127.0.0.1:5173/>

研究後台：<http://127.0.0.1:5173/admin>

`setup:local` 會建立獨立的登入簽章密鑰於 `.dev.vars`，並套用本機 D1 migrations。依 `.dev.vars.example` 補入 Google 網頁用戶端 ID 與密鑰，並在該用戶端登記 `http://127.0.0.1:5173/api/auth/google/callback`。本機後台也透過 Google 驗證 `backtrue@gmail.com`

本機 D1 資料位於 `.wrangler/state/v3/d1`；測試採獨立暫存 D1，與開發預覽資料各自保存

```sh
npm test
npm run build
npm run preview
```

建置預覽：<http://127.0.0.1:4173/>

## 規格與設定

MVP 基礎規格：[Spec 快照](docs/sources/SPEC.md)，原始 [Google Docs Spec](https://docs.google.com/document/d/1rekDHuLOOWmal6gPW2BFxFZq7UminJmVbE4ufFSp7AM/edit)

產品目的與流程：[PRD 快照](docs/sources/PRD.md)，原始 [Google Docs PRD](https://docs.google.com/document/d/12XjlntGG7W08KD8nGsZXGlGeUS7K9qFDRLwqIzF3kK0/edit)

目前開發預覽採 [v7 完整角色定位版](fixtures/development-v7.ts)，沿用 12 道行銷題、10 道 AI 題及 3 道背景題。20 道客觀題可探索 M0～M4、A1～A4 的全部 20 個角色組合，20 題全對可得到 M4×A4。兩道經驗自評獨立呈現，題目、選項與正解沿用 v6。交卷後提供全部 20 題的完整題幹、選項、自己所選、正解與解析，作答前的公開題庫與建置保持隔離。本次唯一規格見 [v7 規格](docs/ASSESSMENT_V7_SPEC.md)

`npm run fixtures:sql` 從各版 fixture 產生測試 SQL。`npm run db:migrate` 在本機套用新版題本與評分規則，v6 使用 `0008_development_stage_scoring.sql`；v7 使用 `0009_full_matrix_review.sql`，新增 nullable 的伺服器解析欄位與獨立題庫／規則版本。歷版題本、作答與統計可依原版本查詢

v7 的 M0、M1、A1、A2 各為三題取二，M2 為四題取三，M3、M4、A3、A4 各一道客觀題答對通過，兩軸各自逐階累積。v6 的基礎容錯門檻保留，原高階參考題在 v7 參與角色定位。歷版 v6 採 16 道客觀題判級、4 道高階客觀參考題與 2 道自評分開呈現，線上上限 M2／A2；歷版結果按原版本解讀。結果列出各階答對題數、通過門檻、前階限制與待回顧的題目。自評逐項呈現所選的實際工作經驗。原題文字與選項見 [v6 審題本](docs/QUESTIONS_V6_ANSWER_KEY.md)，v7 的完整角色規則與解析依 [v7 規格](docs/ASSESSMENT_V7_SPEC.md)驗收

可配置的條件為客觀題最低答對數 `min_correct` 與經驗自評允許選項 `answer_in`，各級逐項累積。兩軸各自設定可用作答證據數；前級缺口會停止該軸後續級別判定。`unknown` 為有效答案，證據數依私有選項的 `evidence` 設定計算

## 介面與資料

角色圖鑑入口：`/roles`，20 個角色各有 `/roles/M0A1` 至 `/roles/M4A4` 的獨立頁面，包含名稱、既有角色形象及 M/A 兩軸技能說明。角色介紹與 32 項技能以具體工作、判斷及交付內容編寫，目前階段與前階段基礎分開閱讀，測驗整體維持開發測試版

首頁在測試版說明後提供 20 個角色的名稱、形象與雙軸代碼預覽，可直接開啟角色頁或完整圖鑑，並保留原開始測驗流程與全站測試版標示

符合矩陣定位的結果可連到對應角色頁；未達／未能判定沿用原判定狀態。圖像共用 design/roles-v1/role-atlas-no-labels-v2.png，人物圖內代碼已清除，頁面代碼依原資料呈現；各人物依原圖的實際範圍呈現

結果頁與 1200 × 630 PNG 分享圖卡呈現對應角色的名稱與形象，兩者共用角色對應及圖像範圍。圖卡在圖像載入完成後輸出，保留雙軸定位、開發測試告知、版本與測驗首頁

| 介面 | 用途 |
| --- | --- |
| GET /api/quiz | 目前可作答題庫，回傳明確允許的公開欄位 |
| POST /api/submissions | 驗證完整作答、伺服器評分、原子式保存及冪等重試 |
| POST /api/submissions/:id/difficulty | 驗證本次完成紀錄並保存一筆 1～5 星難度回饋 |
| GET /api/admin/versions | Google 管理者登入後列出版本 |
| GET /api/admin/statistics?version=… | 按原始答案與該版本規則重算統計 |
| GET /api/admin/export.csv?version=… | 匯出同版本匿名原始作答 |

管理 API 採 Google 登入後的 HttpOnly 簽章 Cookie，伺服器逐次驗證有效期限及唯一管理者 `backtrue@gmail.com`。登入驗證包含 Google 簽章、簽發者、用戶端、電子郵件已驗證狀態與 nonce。工作階段最長一小時，可由後台登出；所有 API 回應使用 `Cache-Control: no-store`

D1 保存 quiz_version、question、submission、answer。提交識別碼由客戶端隨機產生，與裝置、IP 及個資各自獨立；內部 payload_hash 由版本、匿名提交識別碼與答案計算，專供冪等一致性檢查。紀錄透過 D1 batch 在同一交易中保存，重送相同內容會回傳原結果，相同 ID 搭配不同內容則回應 409

後台完成數以本版本有效完成紀錄為分母；矩陣另列可定位與矩陣外樣本數。客觀題答對率與經驗自評選項分布分別呈現。CSV 採 UTF-8 BOM、固定欄位與引號跳脫，資料包含匿名識別碼、題庫／規則版本、時間、背景、原始選項與判定結果；原始答案欄位統一使用 `answer_<question_id>`，欄名保持唯一

提交回應在保存成功後另附 `review`，回顧資料依題庫版本產生，已保存的結果保持原樣，合法重試會回傳同版結果與回顧

結果頁自動顯示難度回饋視窗，1 星最簡單、5 星最困難，可略過或由結果頁再次開啟。每次完成測驗保存第一筆有效回饋及時間，重試會回傳已保存內容。同一次瀏覽作業會記住已填寫或略過狀態。匿名 CSV 最後兩欄為 `difficulty_rating`、`difficulty_rated_at`，略過時保留空值。本機以 `0007_difficulty_feedback.sql` 建立回饋表

圖卡於瀏覽器產生 1200×630 PNG，內容為雙軸定位、版本與測試告知。分享功能提供測驗首頁網址

## 線上測試版

測試版使用 `wrangler.beta.jsonc` 與獨立的 `marketing-quiz-beta` D1，維持 `APP_ENV=development` 及 `dev-2027-v7`。本機開發沿用 `wrangler.jsonc`

ThinkWithBlack 測試站網址為 `https://quiz.thinkwithblack.com/`，由同一個 Worker 的 Custom Domain 提供服務。研究後台為 `https://quiz.thinkwithblack.com/admin`，原 workers.dev 入口持續可用

```sh
npm run db:migrate:beta
npm run deploy:beta
```

Google 網頁用戶端回呼網址為 `https://quiz.thinkwithblack.com/api/auth/google/callback`，僅要求 `openid email`。`GOOGLE_CLIENT_ID` 設於 beta vars，`GOOGLE_CLIENT_SECRET` 與獨立隨機 `ADMIN_SESSION_SECRET` 透過 `wrangler secret put <名稱> --config wrangler.beta.jsonc` 保存。範例值見 `.dev.vars.example`，本機密鑰檔由 Git 忽略。後台統一從 ThinkWithBlack 網址登入，原 workers.dev 的管理 API 也逐次驗證帳號與網域。實作與驗收範圍見 [Google 後台登入規格](docs/GOOGLE_ADMIN_AUTH_SPEC.md)，正式發布由作者另行確認

首頁與作答第一題前呈現匿名資料告知。測試紀錄保存至管理者確認結束測試，之後由管理者決定刪除安排，依[本次核准範圍](docs/BETA_DEPLOYMENT_SPEC.md)執行

本次上線與資料讀回結果見[測試版驗收報告](docs/BETA_DEPLOYMENT_ACCEPTANCE.md)

## 正式版本交接

待作者核准：正式題庫、正解、背景選項、各級必要條件及門檻、結果文案、研究告知、資料保存期限

正式載入時建立新題庫與規則版本，經核准後設定 `approved=true`、`development=false`、`status=published`，以新 migration 保存題庫與規則，並將 `ACTIVE_QUIZ_VERSION` 指向新版本。正式環境採 `APP_ENV=production`，開發題庫在正式環境回應準備中

目前設定綁定本機占位 D1 ID，`workers_dev` 與 `preview_urls` 皆為 false。正式 Cloudflare 資源、部署與對外發布由作者另行確認

技術依據：[Cloudflare Vite React SPA](https://developers.cloudflare.com/workers/vite-plugin/tutorial/)、[D1 batch 交易](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch)、[D1 prepared statements](https://developers.cloudflare.com/d1/worker-api/prepared-statements/)
