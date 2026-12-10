# Google 後台登入驗收

本次規格：[Google 後台登入規格](GOOGLE_ADMIN_AUTH_SPEC.md)

## 已完成

- `/admin` 改為 Google 登入，伺服器唯一管理者為已驗證的 `backtrue@gmail.com`
- Google 授權碼交換、PKCE、state、nonce、ID token 簽章與必要聲明驗證，以及最長一小時的 HttpOnly 工作階段
- 版本、統計及 CSV 共用工作階段驗證，原管理金鑰停止作為授權來源
- 同源登出清除 Cookie；workers.dev 管理入口統一導向 ThinkWithBlack 後台
- 登入設定範例、本機獨立簽章密鑰、公開建置的登入密鑰檢查

## 驗證證據

| 檢查 | 結果 |
| --- | --- |
| `npm run typecheck` | 通過 |
| `MINIFLARE_WORKERD_PATH=/tmp/quiz-v6-workerd npm test -- --maxWorkers=1 --hookTimeout=120000 --testTimeout=60000` | 10 個測試檔、228 項測試通過 |
| `npm run build:beta` | 通過 |
| `node scripts/verify-client.mjs` | 通過 |
| `git diff --check` | 通過 |
| 本機 `/admin` 瀏覽器畫面 | Google 登入按鈕與指定管理者帳號 |
| 本機 `/api/auth/session` | 未登入回應 401 |
| 本機 `/api/quiz` | 200、`dev-2027-v6`、25 題、開發測試版 |

登入測試採測試 RSA 金鑰及隔離的 Google 回應，涵蓋允許帳號、其他帳號、未驗證信箱、過期憑證、錯誤簽章／簽發者／用戶端／nonce／state、竄改 Cookie、舊 Bearer 金鑰、偽造身分標頭與跨網域管理請求。既有 D1 整合測試以簽章工作階段驗證管理資料與 CSV

原始檢查輸出保存於 [evidence/google-admin-auth](evidence/google-admin-auth)。獨立 `spec_evaluator` 已完成程式、測試、設定、部署與線上讀回複驗，完整規格為 **PASS**

## Google 與 Cloudflare 設定

使用者已完成 Google 資料政策同意。專用專案 `thinkwithblack-quiz-2027` 已建立「2027 Quiz Admin Beta」網頁用戶端，回呼為 `https://quiz.thinkwithblack.com/api/auth/google/callback`。Google 應用程式維持測試模式，測試使用者清單只有 `backtrue@gmail.com`

Cloudflare 已保存 `GOOGLE_CLIENT_SECRET` 與獨立隨機 `ADMIN_SESSION_SECRET`，`GOOGLE_CLIENT_ID` 及 `ADMIN_ORIGIN` 設於 beta vars。登入簽章密鑰與原管理金鑰各自獨立，密鑰檔案由 Git 忽略並維持 0600 權限

## 線上讀回

部署版本 `5a455de8-ceeb-4180-a81e-4a8e61c8b723`，入口 [研究後台](https://quiz.thinkwithblack.com/admin)

| 檢查 | 結果 |
| --- | --- |
| Google 真實登入 | 由 Google 帳號選擇及電子郵件同意畫面，完成 `backtrue@gmail.com` 登入並返回 `/admin` |
| 既有管理資料 | 顯示匿名作答總覽、題庫版本清單與 v6／dev-rules-v6 統計 |
| 匯出控制 | 點擊匯出匿名 CSV 後按鈕恢復可用，頁面保留且無錯誤；CSV 內容另由 D1 整合測試及下列線上 API 檢查驗證 |
| 管理 API／CSV 線上讀回 | 另以 60 秒短效、指定管理者的簽章工作階段測試資料，確認版本、統計、CSV 均為 200，CSV 筆數與統計一致，含難度欄位且隔離伺服器私有欄位 |
| 登出與重新整理 | 返回 Google 登入畫面，重新整理仍要求登入 |
| 未登入、原管理金鑰、偽造 Google 身分標頭 | 三個管理 API 各回應 401，均為 `no-store` |
| 原 workers.dev 管理入口 | `/admin` 導向 ThinkWithBlack 後台，直接管理 API 回應 401 |
| 公開測驗 | 200、v6、25 題、`development=true`、`noindex, nofollow` |
| 公開程式版本 | 線上 JavaScript 與本機 beta 建置 SHA-256 相同 |

其他 Google 帳號、未驗證信箱及錯誤憑證由隔離簽章測試驗證；本次真實登入操作使用指定管理者帳號。原始讀回見 [live-public.json](evidence/google-admin-auth/live-public.json)、[browser-live.json](evidence/google-admin-auth/browser-live.json)、[live-admin.json](evidence/google-admin-auth/live-admin.json)、[deploy.txt](evidence/google-admin-auth/deploy.txt)

整站維持開發測試版，正式發布由作者另行確認
