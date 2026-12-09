# 線上測試版驗收

2026-12-09，依[本次授權範圍](BETA_DEPLOYMENT_SPEC.md)完成測試版部署與匿名資料告知

- 測試入口：https://marketing-readiness-2027.backtrue.workers.dev/
- 研究後台：https://marketing-readiness-2027.backtrue.workers.dev/admin
- 題庫 dev-2027-v6，評分 dev-rules-v6，APP_ENV 維持 development
- Worker marketing-readiness-2027，獨立 D1 marketing-quiz-beta
- 部署版本 32a5a23e-b450-48a1-b70f-40d81f108fd2，Cloudflare 顯示承接 100% 流量

## 驗收結果

| 項目 | 實際結果 |
| --- | --- |
| 自動測試 | 9 個檔案、202 項測試通過 |
| 建置 | build:beta 完成 TypeScript、Worker 及前端建置，verify-client 通過 |
| 資料庫 | 遠端獨立 D1 完成 0001 至 0008 migrations |
| 公開 API | HTTP 200，25 題，development=true，公開回應採 no-store 及 noindex、nofollow |
| 公開欄位 | 題庫回應與公開建置通過正解、私有評分規則、資料 hash 及管理金鑰檢查 |
| 正式環境限制 | 自動測試確認 production 對開發題庫回應 503，維持原有核准要求 |
| 管理資料 | 無授權及錯誤金鑰均為 401，正確金鑰為 200 |
| 匿名告知 | 首頁開始按鈕旁可開啟，第一題前再次顯示資料欄位、用途、管理權限、保存方式與託管服務 |
| 保存方式 | 保存至管理者確認結束測試，之後由管理者決定刪除安排 |
| 手機流程 | 375×812 完成 25 題，告知與結果頁寬度均為 375，水平捲動寬度一致 |
| 作答結果 | M2 整合企劃級、A2 方法設計級，角色為企劃整合師，自評獨立呈現 |
| 難度回饋 | 送出 4 星，重新整理後顯示已記錄，CSV 含星數與時間 |
| 統計與 CSV | 同一筆試填計入完成數及 M2:A2 格，CSV 的 25 個原始選項與實際試填一致 |
| 分享圖卡 | 實際下載 1200×630 PNG，角色、能力等級、測試標示與線上入口皆正確 |
| 角色頁 | 從結果頁開啟企劃整合師頁，技能階段顯示 M2 整合企劃級與 A2 方法設計級 |
| 上線程式 | 線上 HTML 指向本次建置檔案，JavaScript SHA-256 與本機建置相同 |
| 機密保存 | 管理金鑰存 Cloudflare Secret，本機副本 .dev.vars.beta 已由 gitignore 排除，檔案權限 0600 |

## 試填樣本與證據

本輪保留一筆部署驗證用匿名紀錄 `55335920-a74e-4eff-8016-01cfd61978ff`，2026-12-09 完成，判級題與高階參考客觀題均選正解，兩道自評均選 unknown，背景為各題第一個測試選項。此筆為部署驗證樣本，後續研究分析可依此編號辨識

線上讀回摘要見[部署讀回證據](evidence/beta-deployment/live-check.json)

本次原始驗證紀錄保存於執行環境

- `/tmp/quiz-beta-tests.txt`：`MINIFLARE_WORKERD_PATH=/tmp/quiz-v6-workerd npm test -- --maxWorkers=1 --hookTimeout=120000 --testTimeout=60000`
- `/tmp/quiz-beta-build.txt`：`npm run build:beta` 與 `node scripts/verify-client.mjs`
- `/tmp/quiz-beta-migration.txt`：`npm run db:migrate:beta`
- `/tmp/quiz-beta-deploy.txt`：`wrangler deploy --config dist/marketing_readiness_2027/wrangler.json`
- `/tmp/quiz-beta-deployments.txt`：Cloudflare 部署版本讀回
- `/tmp/quiz-beta-live-check.txt`、`/tmp/quiz-beta-live-check.json`：實際線上 API、統計、CSV 與建置雜湊核對

## 匿名告知文字覆核

告知以資料通知用途檢查，所有保存欄位及管理權限均可對照實際 API、資料表與 CSV。保存方式依使用者本輪選擇，區分測驗資料庫保存的研究欄位與 Cloudflare 處理的連線技術資訊

依 speak-human-tw 覆核內部工作用語、資料限制及正向直述、引用殘留與版本敘述，保留參與者需理解的資料用途及保存條件，產品文字採目前狀態呈現

正式題庫、正式門檻與正式發布由使用者另行確認

## 獨立驗收

fresh-context spec_evaluator 對本次 commit 前的 source 與 runtime 給予 PASS，核對匿名告知、部署設定、金鑰隔離、25 題作答、角色與能力等級、難度回饋、統計與 CSV 讀回及測試版範圍。驗收後依使用者授權執行 main commit／push，最終 GitHub 版本由提交紀錄與交付回覆提供
