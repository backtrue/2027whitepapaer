# 人物圖內代碼移除驗收

日期：2026-12-06

唯一規格來源：使用者本輪指示，記錄於 [ROLE_IMAGE_LABEL_SPEC.md](ROLE_IMAGE_LABEL_SPEC.md)

20 個人物圖像底部的代碼已由內建 imagegen 編輯清除，新版圖集尺寸為 1122 × 1402。首頁、圖鑑、獨立頁、結果及分享圖卡共用新版素材，頁面名稱、雙軸定位與路徑沿用原設定

## 需求驗收表

| 規格要求 | 來源檔案 | 行號／條件 | 實作內容 | 驗證命令或操作 | 實際結果 | 狀態 |
| --- | --- | --- | --- | --- | --- | --- |
| 清除 20 個圖內代碼 | ROLE_IMAGE_LABEL_SPEC.md | 驗收 1 | design/roles-v1/role-atlas-no-labels-v2.png | imagegen 編輯、逐格視覺核對、sips | 20 個標籤清除，人物、配件、配色與排列一致；1122 × 1402 | 通過 |
| 頁面與圖卡共用新版 | ROLE_IMAGE_LABEL_SPEC.md | 驗收 2 | src/role-portrait.ts 共用 import 換圖 | npm test、iab 背景素材讀回、大圖及 PNG 檢視 | 20 組圖像範圍、比例維持；實際圖卡 1200 × 630，人物下方為留白 | 通過 |
| 原角色及結果內容 | ROLE_IMAGE_LABEL_SPEC.md | 驗收 3 | 原 roles、RolePages、share、評分維持 | npm test、完整 23 題測試、iab | M4/A4 名稱、定位及矩陣一致，頁面與 PNG 原資訊保持 | 通過 |
| 必要驗證 | ROLE_IMAGE_LABEL_SPEC.md | 驗收 4 | 圖集尺寸測試改讀新版，其餘驗證沿用 | npm test、npm run build、node scripts/verify-client.mjs、iab、view_image | 6 檔 130 tests、建置、公開檢查、頁面與 PNG 通過 | 通過 |
| 開發邊界及獨立驗收 | ROLE_IMAGE_LABEL_SPEC.md | 驗收 5 | 原開發設定維持、fresh evaluator 驗收 | git diff、獨立核對 | 核心設定與原圖保持，fresh verdict PASS | 通過 |

## 完成稽核

| 稽核項目 | 狀態 | 證據 |
| --- | --- | --- |
| 規格工作已實作 | 通過 | 20 格新圖、共用素材入口及實際頁面 |
| 必要驗證已通過 | 通過 | tests、build、client-check、BROWSER_CHECKS |
| 等價任務檢核已核對 | 通過 | 上表 5 項，fresh evaluator 已逐項核對 |
| 檢核狀態 | 通過 | 表格 5 項均通過，checkbox 檢核不適用 |
| 修改符合授權範圍 | 通過 | 圖像、共用 import、必要測試及文件 |
| 角色及素材對應沿用 | 通過 | 相同 1122 × 1402、20 個範圍及原角色資料 |
| 產品行為符合指示 | 通過 | 圖內底部留白，頁面原定位資訊保持 |
| 完成條件 | 已達成本機交付條件 | fresh spec_evaluator 判定 PASS，completion allowed: yes |

## 成品與證據

- [新版人物圖集](../design/roles-v1/role-atlas-no-labels-v2.png)
- [imagegen 完整提示詞與編輯紀錄](../design/roles-v1/LABEL_REMOVAL_V2.md)
- [自動測試](evidence/role-image-label/tests.txt)：6 檔 130 項通過，18:31:23 執行
- [建置](evidence/role-image-label/build.txt)
- [公開內容檢查](evidence/role-image-label/client-check.txt)
- [瀏覽器驗證](evidence/role-image-label/BROWSER_CHECKS.md)
- [實際下載圖卡](evidence/role-image-label/share-M4A4.png)
- [獨立驗收](evidence/role-image-label/INDEPENDENT_ACCEPTANCE.md)

原始圖 SHA256：`c54858fd86b085e91c2c1dea7c1ece606eaf1b73cafe0ccd0ca58b3a2f9e4df8`

新版圖 SHA256：`f17a0e6060a60b8d97b98a0bd538001c472770a4a3d30308e910a53bfbf31bba`

維持開發測試版，正式發布待使用者確認
