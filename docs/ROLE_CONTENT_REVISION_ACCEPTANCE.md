# 角色介紹與技能說明重編驗收

2026-12-10，依[本輪需求](ROLE_CONTENT_REVISION_SPEC.md)重編角色內容，測驗整體維持開發測試版

## 完成內容

- 20 個角色介紹全部重寫，各自說明處理的工作、使用 AI 的方式與判斷重點
- 20 項行銷技能及 12 項 AI 技能的標題與正文全部重寫，保留原有能力範圍及前階段累積方式
- 首頁預覽、角色圖鑑與獨立頁移除角色草案及待編修告知，README 同步目前狀態
- 角色名稱、圖像、雙軸組合、九個能力等級、題庫、評分與匿名資料政策維持既有設定

## 驗證結果

| 項目 | 證據 |
| --- | --- |
| 角色、首頁與分享測試 | 3 個檔案、66 項既有測試通過，涵蓋 20 個角色內容與圖像對應、累積技能及分享圖卡 |
| 建置 | build:beta 完成 TypeScript、Worker 及前端建置，verify-client 通過 |
| 文案保真 | 對照 af97006，20 個介紹及 32 項技能全部改寫，九個等級與技能累積邏輯維持 |
| 台灣語感 | 依 speak-human-tw 覆核角色資訊用途、具體工作與交付內容，移除編修狀態告知，保留原有語意與主張強度 |
| 部署 | 既有測試版 Worker 已更新，版本 86be5f05-1ee8-433a-8e4e-fff576bc8b94 |
| 線上內容 | 首頁、角色圖鑑及成效探索者頁已實際讀回新介紹與技能，角色區塊的草案字樣已移除 |
| 程式一致性 | 線上 JavaScript SHA-256 與本次本機建置一致，三段舊角色編修告知皆已移除 |
| 測試版範圍 | 線上仍提供 dev-2027-v6、25 題、development=true，管理 API 未授權 401、授權 200 |

線上可查看[角色圖鑑](https://marketing-readiness-2027.backtrue.workers.dev/roles)與[成效探索者](https://marketing-readiness-2027.backtrue.workers.dev/roles/M1A1)

本輪在 375px 檢視設定下讀回成效探索者文案；後續技能展開及更多代表頁的操作遇到瀏覽器工具逾時。累積技能與 20 個角色內容由上述既有測試核對，本輪驗收未將逾時操作列為通過

## 原始紀錄

- `/tmp/quiz-role-copy-tests.txt`：`vitest run tests/roles.test.tsx tests/home-role-preview.test.tsx tests/share.test.tsx --maxWorkers=1`
- `/tmp/quiz-role-copy-build.txt`：`npm run build:beta` 及 `node scripts/verify-client.mjs`
- `/tmp/quiz-role-copy-deploy.txt`：既有測試版部署結果
- `/tmp/quiz-role-copy-live.mjs`、`.txt`、`.json`：線上內容、程式雜湊與版本查驗
- `/tmp/role-content-copy-review.md`：文字覆核紀錄

本輪正式發布狀態維持等待使用者確認

## 獨立驗收

fresh-context spec_evaluator 完成 source／內容驗收，確認 20 個角色介紹、32 項技能、等級及前階累積保真，修正 README 一處舊草案告知後給予 PASS。驗收涵蓋上述實際證據，未將瀏覽器逾時操作列為通過
