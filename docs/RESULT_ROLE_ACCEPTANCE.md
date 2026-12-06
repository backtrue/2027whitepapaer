# 結果頁與圖卡角色驗收

日期：2026-12-06

唯一規格來源：本輪使用者指示，整理於 [RESULT_ROLE_SPEC.md](RESULT_ROLE_SPEC.md)

結果頁及 1200 × 630 PNG 已呈現對應的既有角色名稱與形象。128 項測試、建置、公開內容檢查、實際瀏覽器驗證及 fresh spec_evaluator 獨立驗收通過

## 需求驗收表

| 規格要求 | 來源檔案 | 行號／條件 | 實作內容 | 驗證命令或操作 | 結果 | 狀態 |
| --- | --- | --- | --- | --- | --- | --- |
| 20 個結果名稱與人物 | RESULT_ROLE_SPEC.md | 驗收 1 | App.tsx 的 ResultRoleSummary、RolePages.tsx 角色區塊 | npm test、iab 桌面/390px/320px | 20 組名稱與圖像對應通過，實際 M4A4 手機與桌面可讀 | 通過 |
| 圖卡名稱與人物一致 | RESULT_ROLE_SPEC.md | 驗收 2 | share.ts 角色名稱及 Canvas drawImage、role-portrait.ts 共用範圍 | npm test、實際下載、sips、view_image | 20 組範圍與比例通過，實際 PNG 1200 × 630 | 通過 |
| 圖像載入與重試 | RESULT_ROLE_SPEC.md | 驗收 3 | share.ts loadRoleAtlas | npm test | 圖像載入完成後輸出，失敗回傳重試訊息 | 通過 |
| 矩陣外及不一致狀態 | RESULT_ROLE_SPEC.md | 驗收 4 | 原 getResultRole 共用於兩個呈現入口 | npm test | 未達、單軸未達、未判定、缺少位置及不一致維持原狀態 | 通過 |
| 開發及資料邊界 | RESULT_ROLE_SPEC.md | 驗收 5 | 原圖卡版本、雙軸、首頁及 development 告知 | npm test、公開內容檢查、diff | 公開結果資訊維持，題庫、評分、DB、權限及發布設定依原值運作 | 通過 |
| 必要驗證與獨立驗收 | RESULT_ROLE_SPEC.md | 驗收 6 | tests/share.test.tsx、既有測試及 evidence/result-role | npm test、npm run build、node scripts/verify-client.mjs、iab、fresh spec_evaluator | 5 檔 128 tests 與本機驗證通過，獨立驗收 PASS | 通過 |

## 完成稽核

| 稽核項目 | 狀態 | 證據 |
| --- | --- | --- |
| 規格行為已實作 | 通過 | 上表與 src 修改 |
| 驗證命令已通過 | 通過 | evidence/result-role/VALIDATION.md |
| 任務檢核逐項完成 | 通過 | 本次 6 項驗收作為等價檢核表，fresh spec_evaluator 逐項通過 |
| 檢核項目狀態 | 通過 | 本次採表格狀態管理，6 項均通過 |
| 修改範圍符合授權 | 通過 | 結果、圖卡、共用圖像範圍、測試及文件 |
| 狀態判定沿用 | 通過 | 原 getResultRole 共用，圖像失敗走明確重試訊息 |
| 行為符合本次規格 | 通過 | 本次呈現角色名稱與形象，原核心功能保持 |
| 完成條件 | 已達成本機交付條件 | fresh spec_evaluator 最終判定 PASS，completion allowed: yes |

## 證據

- [命令與 PNG 檢查](evidence/result-role/VALIDATION.md)
- [瀏覽器檢查](evidence/result-role/BROWSER_CHECKS.md)
- [實際下載圖卡](evidence/result-role/share-M4A4.png)
- [文字審查](RESULT_ROLE_COPY_REVIEW.md)
- [獨立驗收紀錄](evidence/result-role/INDEPENDENT_ACCEPTANCE.md)

本次維持開發測試版，正式內容及發布待使用者確認
