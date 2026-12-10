# 測試版體驗修正驗收

日期：2026-12-10

需求：[EXPERIENCE_POLISH_SPEC.md](EXPERIENCE_POLISH_SPEC.md)

測試網址：https://quiz.thinkwithblack.com/

## 已驗證的行為

| 項目 | 實作與實測結果 |
| --- | --- |
| 管理帳號 | 公開登入／錯誤文字、建置資產及Google導向保護管理信箱；後端指定帳號驗證及未授權401維持 |
| 個人分享 | 結果按鈕使用 `/share#m=…&a=…`，接收者可直接看角色、形象、兩軸級別、矩陣及開始測驗入口；fragment採雙軸允許值 |
| 分享隱私 | 連結僅含兩軸級別／判定狀態。測試逐一核對20角色、矩陣外狀態、非法連結、原生分享與複製分享 |
| 難度回饋 | 新交卷立即顯示結果，開啟dialog數為0；難度表單位於分享區下方。略過、重開、3星送出及重新整理後保存均實際操作通過 |
| 手機矩陣 | 本機結果及分享頁320／390／768／1440寬度，全部20格、正確定位、document寬度符合viewport；線上結果390、分享及首頁320寬度再次核對通過 |
| 長題幹與進度 | 390寬度第10題文字／選項正常換行，document寬度390；第3題重新整理仍保留作答進度 |
| 人物圖片 | 20角色採各自62,748～84,058 bytes的無損WebP；原PNG為2,214,598 bytes。首頁320寬度20角色全部ready，首次新資產HTTP MISS成功，像素與裁切範圍一致 |
| 圖片重試 | 本機獨立HTTP fixture讓首張回503，介面顯示「插畫載入中斷」及「重新載入」；點擊後同圖 `retry=1` 成功，aria-busy=false |
| 研究與路由 | `/research` 實際呈現獨立研究說明與原匿名告知；無receipt直接開 `/result` 後網址回到 `/` |
| 角色／級別 | M4×A2為成長佈局者，M4×A4為全局指揮官；M10/12、A8/8容錯情境仍正確得到M4×A4，符合v7規則 |
| 圖卡 | 線上匯出PNG，實際讀圖核對全局指揮官、M4策略決策級、A4部署維運級及對應形象 |

手機驗證使用iab瀏覽器viewport；實體手機操作另屬裝置驗證範圍。幾何與操作證據依工具回傳的實際viewport記錄

## 自動驗證與來源

- 完整測試：12檔、271項通過，含身份限制、並行／重試回饋、20角色分享、評分及歷史題庫回歸
- `npm run build:beta`：型別及beta建置通過
- `node scripts/verify-client.mjs`：正解、規則、密鑰、管理信箱公開資產檢查通過
- `git diff --check`：通過
- fresh evaluator：source gate PASS，獨立重跑3檔95測試通過，逐像素重新解碼核對20角色與完整atlas一致
- [文字複審](EXPERIENCE_POLISH_COPY_REVIEW.md)：可交付
- [本機互動與版面](evidence/experience-polish/local-ui.json)、[線上互動](evidence/experience-polish/live-ui.json)、[線上API與資產](evidence/experience-polish/live-readback.json)、[像素證據](evidence/experience-polish/portrait-assets.json)

## 測試版部署

Cloudflare Worker：marketing-readiness-2027

版本：`1848de3b-aed7-483c-852d-1e002940c5b6`，平台100%流量，custom domain為quiz.thinkwithblack.com

公開JS：`/assets/index-ChfI7Ua1.js`，SHA-256 `30242eac388e8ec88e8b928bbc33a525025666234a1f14a0627eda8e90a8aca7`，線上與本機建置一致

題庫／評分沿用dev-2027-v7／dev-rules-v7，25題、development=true及noindex均已讀回。既有題庫、評分、schema及原始PNG保留。線上驗證新增一份合成25題作答與3星回饋，資料保存沿用管理者確認結束測試後決定刪除安排

正式發布由作者確認
