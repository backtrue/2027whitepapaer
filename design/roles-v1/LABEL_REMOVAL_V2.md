# 角色圖內代碼移除 v2

使用者指定移除人物圖片下方的 M/A 代碼，新版素材供首頁、圖鑑、角色頁、結果及分享圖卡共用

- 方式：內建 imagegen，precise-object-edit
- 編輯來源：[role-atlas-v1.png](role-atlas-v1.png)
- 頁面使用：[role-atlas-no-labels-v2.png](role-atlas-no-labels-v2.png)
- 尺寸：1122 × 1402，沿用四欄五列及原人物範圍
- 原角色名稱、代碼及路徑沿用 characters.json

## 完整提示詞

Use case: precise-object-edit. Edit target: the attached original 4-column by 5-row marketing character atlas. Make exactly one surgical change: erase all 20 dark alphanumeric labels beneath the characters, M0A1 through M4A4 (one label at the bottom of each tile). Reconstruct just the small erased label area with the matching pale green floor/background, keeping the existing gradients and rounded tile boundaries natural. Preserve every character's exact identity, face, hairstyle, age, clothing, pose, hands, props, furniture, icons, shadows, colors, 20-tile arrangement, spacing, and framing. Preserve all visual content above each label. Do not crop the characters, change their scale, redraw their props, add labels, or rearrange tiles. Keep the same canvas aspect ratio and preferably exact 1122 x 1402 pixel canvas. Output the complete atlas with 20 original characters and clean blank floor areas under them; there should be no letters or numbers anywhere below the characters.

## 圖像核對

已逐格檢視 20 個人物及底部留白；人物、工作配件、分組色系及排列與原設定一致。原圖另行保留，新版由共用 role-portrait 模組載入
