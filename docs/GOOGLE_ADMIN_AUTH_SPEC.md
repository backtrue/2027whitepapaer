# Google 後台登入規格

本次唯一需求來源：使用者要求「後台採用 Google 登入管理，只有 backtrue@gmail.com 登入才可以」

## 最終行為

後台 `/admin` 提供「使用 Google 登入」，Google 已驗證電子郵件須完整符合 `backtrue@gmail.com`。Google 登入完成後，可讀取既有版本、研究統計及匿名 CSV；登出會清除瀏覽器工作階段

所有 `/api/admin/*` 請求及 `/api/auth/session` 逐次檢查伺服器簽章、有效期限、用途、網域及管理者帳號。管理 API 以 Google 工作階段作為唯一授權來源

後台固定使用 `https://quiz.thinkwithblack.com/admin`。原 workers.dev 後台入口導向此網址，該網域的管理 API 也受相同驗證限制

## 實作範圍

- 前端管理登入、載入與登出流程
- Worker 的 Google OAuth 授權碼交換、身分驗證及管理 API 授權
- Google 網頁用戶端、Cloudflare 登入設定及獨立簽章密鑰
- 直接相關的既有測試、登入安全測試、環境範例、操作說明與驗收報告

公開測驗、v6 題庫、評分、匿名研究資料欄位、資料保存告知沿用現行行為，整站維持開發測試版，正式發布等待作者確認

## 登入設定

Google Cloud 專案 `thinkwithblack-quiz-2027`，應用程式名稱「2027 行銷人戰力測驗後台」

Google 網頁用戶端登記回呼 `https://quiz.thinkwithblack.com/api/auth/google/callback`，僅要求 `openid email`。測試模式的使用者清單採 `backtrue@gmail.com`

登入採授權碼、PKCE S256、限時簽章 state 及 nonce，Google ID token 檢查 RS256 簽章、簽發者、用戶端、有效期限、nonce、已驗證電子郵件與授權對象。Google 密鑰與工作階段簽章密鑰僅保存於 Worker secrets 及 Git 忽略的本機設定

Google 工作階段最長一小時，以 Google ID token 的有效期限為上限，Cookie 使用 `__Host-`、Secure、HttpOnly、SameSite=Lax。登入流程 Cookie 有效十分鐘，回呼後清除；登出要求同源 POST

## 驗收條件

1. Google 唯一管理者登入可讀取原管理資料，並可登出
2. 其他電子郵件、未驗證電子郵件、錯誤簽章、簽發者、用戶端、nonce、state、過期憑證與竄改 Cookie 受到權限限制
3. 原 Bearer 金鑰與偽造身分標頭無法授權管理 API
4. 所有三個管理 API 均透過同一授權函式，登入秘密與正解維持伺服器專用
5. 既有題庫、判級、統計、CSV、難度回饋與公開建置檢查通過
6. 獨立權限審查通過，部署後讀回實際登入與公開測驗狀態

技術依據：[Google OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect)、[jose](https://github.com/panva/jose)
