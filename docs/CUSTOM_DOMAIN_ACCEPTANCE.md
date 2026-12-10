# ThinkWithBlack 子網域驗收

2026-12-10，依[本輪設定範圍](CUSTOM_DOMAIN_SPEC.md)完成測試站子網域綁定

- 測試入口：https://quiz.thinkwithblack.com/
- 研究後台：https://quiz.thinkwithblack.com/admin
- 原入口：https://marketing-readiness-2027.backtrue.workers.dev/
- 部署版本：93820af5-579c-407a-a1d1-473466b9982c

## 實際結果

| 項目 | 結果 |
| --- | --- |
| 網域歸屬 | thinkwithblack.com 為目前 Cloudflare 帳號的 active zone |
| 設定前檢查 | quiz 子網域的 A、AAAA、CNAME 公開查詢皆為 NXDOMAIN，既有 Worker Domains 未使用此名稱 |
| 設定範圍 | beta 設定新增單一 custom_domain route，指向 quiz.thinkwithblack.com |
| 建置 | build:beta、TypeScript 與 verify-client 通過 |
| Worker | 平台讀回新 hostname enabled=true，服務為 marketing-readiness-2027 |
| DNS 與 HTTPS | 公開 DNS 回應有效位址，HTTPS 使用預設憑證驗證成功，首頁 HTTP 200 |
| 公開程式 | 新網址 JavaScript SHA-256 與本機建置相同 |
| 測驗 API | dev-2027-v6，25 題，development=true，noindex／nofollow 維持 |
| 角色頁 | 新網址 /roles/M1A1 回應 200，由相同前端提供角色內容 |
| 管理授權 | 原管理金鑰在新網址回應 200，未授權回應 401 |
| 提交來源 | 同來源的空提交進入格式檢查並回應 400，其他來源回應 403，驗證過程未新增作答 |
| 舊入口 | 原 workers.dev /api/quiz 回應 200 |
| 現有設定 | 原有 13 個 ThinkWithBlack Worker Domains 的 hostname、service 與 zone_id 讀回一致 |
| 測試版範圍 | Worker 名稱、APP_ENV、題庫與 D1 ID 維持既有值 |

DNS 記錄讀取權限在現有 OAuth 中回應 403，本輪透過公開 DNS 檢查可用性，再由 Workers Custom Domain 管理新增綁定、DNS 與 HTTPS。本輪延用原有權限

線上讀回摘要見[驗證證據](evidence/custom-domain/live-check.json)

## 驗證紀錄

- `/tmp/quiz-customdomain-before.json`：網域歸屬與既有 Worker Domains
- `/tmp/quiz-customdomain-dns-before.json`：設定前公開 DNS
- `/tmp/quiz-customdomain-build.txt`：beta 建置與公開建置檢查
- `/tmp/quiz-customdomain-deploy.txt`：Cloudflare 部署與新 Custom Domain
- `/tmp/quiz-customdomain-verify.mjs`、`/tmp/quiz-customdomain-live.txt`、`/tmp/quiz-customdomain-live.json`：平台、HTTPS、API、權限與來源驗證

正式測驗發布繼續等待使用者確認

## 獨立驗收

fresh-context spec_evaluator 結論為 PASS，獨立讀回平台綁定、HTTPS、公開程式雜湊、25 題測試版 API、管理授權及提交來源檢查。原入口與 ThinkWithBlack 主站正常，既有 Worker Domains 維持，驗證提交前後的統計內容一致
