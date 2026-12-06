# 2027 行銷人戰力測驗 MVP 驗收報告

日期：2026-12-06

本機 MVP 驗收通過，40 項自動測試、TypeScript 檢查、建置、瀏覽器流程與 fresh spec_evaluator 獨立驗收均已完成

## 本機交付

- 建置預覽：[http://127.0.0.1:4173/](http://127.0.0.1:4173/)
- 研究後台：[http://127.0.0.1:4173/admin](http://127.0.0.1:4173/admin)
- 管理金鑰：專案根目錄 `.dev.vars` 的 `ADMIN_TOKEN`，由本機初始化產生
- 啟動與設定：[README](../README.md)
- 獨立驗收：[INDEPENDENT_ACCEPTANCE.md](INDEPENDENT_ACCEPTANCE.md)
- 實際分享圖卡：[share-card.png](evidence/share-card.png)

本機已保存 2 筆功能驗收紀錄：1 筆可定位、1 筆雙軸未能判定。紀錄皆使用開發測試題庫，統計及匯出快照供開發驗證

## 需求驗收表

| Spec 要求 | 來源檔案 | 行號 | 實作內容 | 驗證命令或操作 | 實際結果 | 狀態 |
| --- | --- | --- | --- | --- | --- | --- |
| 首頁告知、23 題、單選進度、返回與必填 | sources/SPEC.md | 19、39 | src/App.tsx:156、300 | iab 390×844 逐題完成、先 B 後改 A、空白時按鈕停用 | 手機完整流程及返回修改正確 | 通過 |
| 提交成功顯示結果，失敗保留與重試 | sources/SPEC.md | 19 | src/App.tsx:300、worker/index.ts:120 | 停止本機服務後提交，再啟動並按重試；`npm test` | 答案保留、恢復後成功，資料庫失敗時交易完整回復 | 通過 |
| 版本化題庫與伺服器驗證 | sources/SPEC.md | 23、41 | worker/engine.ts:25、143、worker/model.ts、migrations/ | `npm test` | 拒絕非法版本、題目、選項、重複題與缺漏；額外個資欄位一併拒絕 | 通過 |
| 作答期間的正解及評分規則留在伺服器 | sources/SPEC.md | 23、43 | worker/engine.ts:118、scripts/verify-client.mjs | `npm test`、`node scripts/verify-client.mjs` | 公開題庫與公開建置通過正解、規則與管理金鑰檢查 | 通過 |
| M/A 獨立、各級累積、未達及未判定 | sources/SPEC.md | 15、25、43 | worker/engine.ts:187 | `npm test` | M0–M4、A1–A4 各級、兩軸獨立與前級缺口皆通過 | 通過 |
| 經驗自評與客觀題分開解讀 | sources/SPEC.md | 25、35 | worker/model.ts、worker/statistics.ts:21、src/App.tsx:498、654 | `npm test`、結果與後台瀏覽器檢查 | 客觀答對數／率與自評分布分開呈現 | 通過 |
| 匿名資料、原始答案、版本與歷史保存 | sources/SPEC.md | 29 | migrations/0001_schema.sql:2、worker/index.ts:173 | `npm test` | D1 保存四種實體，已有紀錄的題庫與規則透過新版本調整，舊結果維持原值 | 通過 |
| 相同提交識別碼重試只保存一次 | sources/SPEC.md | 19、41 | worker/index.ts:173 | `npm test` | 重送與並行重試保存 1 份提交及 23 份答案；內容衝突回應 409 | 通過 |
| 兩軸結果、下一步及 5×4 矩陣 | sources/SPEC.md | 35、45 | src/App.tsx:498、src/components.tsx | iab 實測 M4/A4 與雙軸未判定；`npm test` | 文字與矩陣一致；未判定結果的定位格數為 0 | 通過 |
| 圖卡下載與測驗入口分享 | sources/SPEC.md | 35、45 | src/share.ts:2、src/App.tsx:498 | iab 實際下載 PNG，檢視檔案與分享入口程式路徑 | 圖卡 1200×630，僅含定位、版本與首頁網址；分享指向首頁 | 通過 |
| 授權管理介面與按版本查詢 | sources/SPEC.md | 31、47 | worker/index.ts:77、src/App.tsx:654 | `npm test`、iab 正確／錯誤金鑰及版本切換 | 授權成立後可查統計與匯出，v1／v2 資料各自呈現 | 通過 |
| 完成數、分布、20 格與矩陣外、背景交叉分析 | sources/SPEC.md | 35 | worker/statistics.ts:21、src/App.tsx:654 | `npm test`、iab 後台 | 分母與可定位樣本獨立標示，職務／年資交叉分析及各題分布可重算 | 通過 |
| 匿名原始作答 CSV | sources/SPEC.md | 35、47 | worker/statistics.ts:136 | `npm test`、iab 下載、實際 API 匯出核對 | 包含匿名 ID、兩種版本、時間、背景、23 題原始選項及結果，欄名唯一 | 通過 |
| 本期產品與資料收集範圍 | sources/SPEC.md | 29、49 | 提交白名單、D1 schema、前後台 | `npm test`、獨立原始碼檢查 | 功能涵蓋測驗、結果、分享與研究統計；研究資料欄位依 Spec 保存 | 通過 |
| 測試資料標記與正式發布條件 | sources/SPEC.md | 25、51、55 | fixtures/development.ts、worker/index.ts、wrangler.jsonc | `npm test` | 正式環境拒絕開發題庫，當前內容與分級維持測試用途 | 通過 |

## 稽核表

| 稽核項目 | 狀態 | 證據 |
| --- | --- | --- |
| 全部 MVP 規格已實作 | 通過 | 上表逐項對應 Spec 第六節 1–7 及其引用章節 |
| 必要驗證已通過 | 通過 | [tests.txt](evidence/tests.txt)、[build.txt](evidence/build.txt)、[client-check.txt](evidence/client-check.txt) |
| 任務檢核列已核對 | 依本案格式完成 | 以本報告逐項驗收表及 [實作計畫](IMPLEMENTATION_PLAN.md) 保存追溯 |
| 檢核事項已處理 | 通過 | 驗收表各列均有結果與直接證據 |
| 修改維持授權範圍 | 通過 | 初始目錄為空；[FILES.txt](evidence/FILES.txt) 列出本專案新增檔案 |
| 評分及資料處理路徑符合 Spec | 通過 | 伺服器依版本規則計算、驗證及保存，提交失敗保留實際錯誤狀態供重試 |
| 產品行為維持 Spec 範圍 | 通過 | fresh spec_evaluator 檢查前台、API、schema 與資料流程 |
| 完成條件 | 已達成本機 MVP 交付條件 | [獨立驗收](INDEPENDENT_ACCEPTANCE.md) 結論 PASS |

## 實際驗證證據

- 自動測試：2 個測試檔、40 項通過，含各級、雙軸獨立、前級缺口、未達、未判定、非法輸入、授權、並行重試、交易失敗復原、多版本及統計／CSV 重算
- 建置：`tsc --noEmit && vite build` 完成，產出 Workers 及前端靜態檔案
- 公開建置檢查：伺服器正解、必要門檻與管理金鑰皆留在公開檔案範圍之外
- 瀏覽器：[BROWSER_CHECKS.md](evidence/BROWSER_CHECKS.md) 保存桌面、手機、完整作答、失敗重試、圖卡下載、授權後台及版本切換結果
- 建置預覽：[preview-check.json](evidence/preview-check.json) 確認首頁／題庫 200、23 題、管理 API 授權前 401、授權後讀取本機 2 筆紀錄
- 原始資料重算：[anonymous-export.csv](evidence/anonymous-export.csv) 與 [local-statistics.json](evidence/local-statistics.json)
- 介面文字：[COPY_REVIEW.md](COPY_REVIEW.md)

## 正式內容與發布交接

作者確認項目：正式 20 題及正解、M/A 各級必要條件與門檻、背景選項、結果文案、研究告知、資料保存期限

目前使用明確標示的開發資料與示意分級，正式職能標準的確認及效度驗證由後續正式內容流程辦理。原始碼保存目標為 `backtrue/2027whitepapaer` 的 `main`，依 2026-12-06 使用者指示 commit 並 push 開發測試版；正式 Cloudflare 資源、部署與對外發布等待使用者確認
