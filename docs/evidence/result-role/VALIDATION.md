# 結果角色驗證紀錄

日期：2026-12-06

本機執行 `npm test && npm run build && node scripts/verify-client.mjs`，整組指令 exit code 0

## 自動測試

```text
RUN v5.1.2 /Volumes/SD/Codex-Repos/2027whitepaper
Test Files 5 passed (5)
Tests 128 passed (128)
Start at 17:48:58
Duration 3.37s
```

新增 28 項驗證涵蓋 20 組實際雙軸結果的頁面名稱、人物標籤、角色網址、Canvas 圖像範圍、比例、邊界及圖卡告知；另外涵蓋 5 種矩陣外或不一致狀態、圖像等待、載入失敗及 PNG 輸出失敗

## 建置與公開內容

`npm run build` 完成 TypeScript 檢查、Worker 與 Client Vite 建置

```text
dist/client/assets/role-atlas-v1-UjadUpjT.png 2,399.45 kB
dist/client/assets/index-DIXKf509.css 32.00 kB
dist/client/assets/index-BPNhGajp.js 273.31 kB
PASS：公開建置的內容已通過正解、評分規則與管理金鑰檢查
```

`git diff --check` exit code 0

原始輸出：[自動測試](tests.txt)、[建置](build.txt)、[公開內容檢查](client-check.txt)

原角色圖集 SHA256：`c54858fd86b085e91c2c1dea7c1ece606eaf1b73cafe0ccd0ca58b3a2f9e4df8`

## PNG 實際檔案

[瀏覽器下載的全局指揮官圖卡](share-M4A4.png)，以 `sips -g pixelWidth -g pixelHeight` 讀回 `pixelWidth: 1200`、`pixelHeight: 630`

`view_image` 實際檢視確認名稱、人物、完整道具及代碼呈現正確，開發測試告知、雙軸、版本與首頁文字可讀
