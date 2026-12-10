# ThinkWithBlack 測試站子網域

2026-12-10，唯一依據為使用者本輪要求「要不然你設定一下 sub domain 用 thinkwithblack 來」

## 要求與範圍

- 使用已確認歸屬目前 Cloudflare 帳號的 thinkwithblack.com，將可用的 quiz.thinkwithblack.com 設為現有行銷測驗測試站入口
- 透過 Cloudflare Workers Custom Domain 綁定既有 marketing-readiness-2027 Worker，新增子網域的 DNS 與 HTTPS 憑證由 Cloudflare 管理
- 延用現有測試版、題庫、評分、匿名告知、管理金鑰與 marketing-quiz-beta D1，維持全站開發測試版標示
- 原 workers.dev 網址持續可用，ThinkWithBlack 主網域與其他既有子網域維持原有服務
- 將子網域納入本專案 beta 部署設定與 README，沿用已授權的 main 提交與測試版部署範圍
- 正式測驗發布繼續等待使用者確認

可改檔案為 wrangler.beta.jsonc、README.md 及本輪規格／驗收文件

## 驗收

1. 設定前確認 thinkwithblack.com 為 active 且屬目前帳號，quiz 子網域沒有既有 Worker 綁定，公開 DNS 回應 NXDOMAIN
2. beta 建置與公開建置檢查通過，輸出的 route 僅新增 quiz.thinkwithblack.com 的 custom_domain
3. Cloudflare 平台讀回新子網域綁定至原 Worker，HTTPS 首頁與角色頁、25 題開發版 API 正常
4. 管理授權與同來源提交檢查維持，原 workers.dev 入口正常
5. 由 fresh spec_evaluator 對設定與實際證據完成獨立驗收，提交推送 main 後核對遠端 SHA

技術依據：[Cloudflare Workers Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
