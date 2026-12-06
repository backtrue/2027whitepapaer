# 首頁角色圖鑑預覽驗收

日期：2026-12-06

唯一規格來源：本輪使用者指示，記錄於 [HOME_ROLE_PREVIEW_SPEC.md](HOME_ROLE_PREVIEW_SPEC.md)

首頁已加入 20 個既有角色的名稱、形象、M/A 代碼及角色頁入口，提供完整圖鑑連結，保留草案告知。130 項測試、建置、公開內容、iab 實測與 fresh spec_evaluator 驗收通過

## 需求驗收表

| 規格要求 | 來源檔案 | 行號／條件 | 實作內容 | 驗證命令或操作 | 結果 | 狀態 |
| --- | --- | --- | --- | --- | --- | --- |
| 首頁預覽 20 個既有角色 | HOME_ROLE_PREVIEW_SPEC.md | 驗收 1 | RolePages.tsx HomeRolePreview、App.tsx Home | npm test、iab DOM 與畫面 | 20 個正確名稱及形象，沿用角色設定與圖集範圍 | 通過 |
| 角色及完整圖鑑入口 | HOME_ROLE_PREVIEW_SPEC.md | 驗收 2 | rolePath 產生每張卡片網址，完整入口 /roles | npm test、iab Enter 開啟角色與完整圖鑑 | 20 個 href 正確，M2A3 及 /roles 實際開啟通過 | 通過 |
| 原首頁內容及開始流程 | HOME_ROLE_PREVIEW_SPEC.md | 驗收 3 | 原首頁新增 HomeRolePreview，原內容與 start 保留 | npm test SSR、iab 點選開始 | 題庫準備前可閱讀預覽；開始後顯示原 M01、1/23 及版本 | 通過 |
| 手機及鍵盤 | HOME_ROLE_PREVIEW_SPEC.md | 驗收 4 | roles.css 四欄桌面、雙欄手機、原共用焦點樣式 | iab 390px/320px、鍵盤 Enter、實際畫面 | scrollWidth 符合視窗，卡片內容超寬數為 0，文字與圖像可讀 | 通過 |
| 開發測試及核心邊界 | HOME_ROLE_PREVIEW_SPEC.md | 驗收 5 | 草案告知沿用，核心設定依原值 | git diff、npm test、公開建置檢查 | 題庫、評分、資料、權限及發布設定維持既有行為 | 通過 |
| 必要驗證與獨立驗收 | HOME_ROLE_PREVIEW_SPEC.md | 驗收 6 | 新首頁測試、既有測試與本次證據 | npm test、npm run build、node scripts/verify-client.mjs、iab、fresh evaluator | 6 檔 130 tests、本機建置與瀏覽器通過，獨立驗收 PASS | 通過 |

## 完成稽核

| 稽核項目 | 狀態 | 證據 |
| --- | --- | --- |
| 規格行為已實作 | 通過 | 上表與 source |
| 驗證命令已通過 | 通過 | tests.txt、build.txt、client-check.txt |
| 任務檢核逐項完成 | 通過 | 本次 6 項驗收作為等價 ledger，fresh evaluator 已逐項核對 |
| 檢核項目狀態 | 通過 | 表格 6 項均通過，checkbox 檢核不適用 |
| 修改維持授權範圍 | 通過 | 首頁預覽、樣式、測試及文件 |
| 呈現資料沿用 | 通過 | 原 roles、rolePath 與 RolePortrait 共用 |
| 產品行為符合本次要求 | 通過 | 首頁呈現名稱與形象，沿用原角色瀏覽與測驗入口 |
| 完成條件 | 已達成本機交付條件 | fresh spec_evaluator 判定 PASS，completion allowed: yes |

## 證據

- [自動測試](evidence/home-role-preview/tests.txt)：6 檔、130 項通過，17:59:18 執行
- [建置](evidence/home-role-preview/build.txt)：TypeScript、Worker 及 Client 通過
- [公開內容檢查](evidence/home-role-preview/client-check.txt)：PASS
- [瀏覽器驗證](evidence/home-role-preview/BROWSER_CHECKS.md)
- [文字審查](HOME_ROLE_PREVIEW_COPY_REVIEW.md)
- [獨立驗收紀錄](evidence/home-role-preview/INDEPENDENT_ACCEPTANCE.md)

維持開發測試版，正式內容與發布待使用者確認
