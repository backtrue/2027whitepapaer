# 正式部署與收寄信驗證

2026-12-10，依使用者「部署」授權發布 v0.2 審閱版

## 正式服務

| 項目 | 實際值 |
| --- | --- |
| 網址 | https://whitepaper.thinkwithblack.com/ |
| Worker | thinkwithblack-whitepaper-2027 |
| 版本 | 04f6e132-a911-4f92-adde-97a51bdd467f，100% |
| D1 | whitepaper-2027，APAC |
| D1 ID | 4ac47586-5223-47ba-b76c-b781be72195c |
| 寄件與收信 | whitepaper@mail.thinkwithblack.com |
| Resend Inbox | 462417eb-1d1f-4b1c-8d55-cfbdb904d4d0 |
| Webhook | https://whitepaper.thinkwithblack.com/api/resend/webhook |
| Webhook ID | db58ddbd-663a-4620-bf99-a8dafc6a7734 |

正式設定使用 `wrangler.production.json`，本機開發使用 `wrangler.jsonc`。六個 Resend 設定均以 Cloudflare Secret 綁定，正式環境標記為 production，網站與下載信使用相同 HTTPS 網址

## 正式驗證

- 瀏覽器送出正式表單，成功頁與同版 PDF 連結讀回正確
- Claim：`20fa1713-d2e9-43db-96a6-768327b2b155`
- 下載信：`01a25ed3-c08c-704b-a6d4-e09051afbdcb`，Resend 與正式 D1 均讀回 delivered
- 主動勾選更新，Topic 實際讀回 opt_in；先前本機略過選項的讀回為 opt_out
- 首次發布的 PDF 回應 HTTP 200，17,918,471 bytes，SHA256 與來源相同；目前清晰版的讀回見下方 Attempt 5
- 實際回覆下載信，回信 `01a25ed5-4bfb-71de-a485-f0f4136764c8` 讀回 delivered
- 收件匣收到回信，收件 ID `ce29b325-7f1e-42a0-ac0f-d657e3fe719b`
- email.delivered、email.received 與 inbox.email.received 事件已驗證簽章並寫入正式 D1
- 360px 首頁與章節頁面寬度等於 scrollWidth，正式圖表可載入與放大，console error 讀回為空

本次實際寄送與回信使用專用收件匣自寄自收，驗證網站、Resend、Inbox、Webhook 與 D1 的完整流程

## 原始證據

`evidence/deploy-production-final.txt`、`deployment-state.txt`、`secret-bindings.txt`、`migrations-production.txt`、`production-config-check.json` 為部署與設定證據；`deploy-production.txt` 保存首次發布紀錄

`evidence/live-http.json`、`live-claim-browser.txt`、`live-mail-delivery.json`、`live-reply-delivery.json`、`live-events-final.json` 為正式流程證據；`live-home.jpg`、`live-home-mobile.jpg`、`live-reader-mobile.jpg`、`live-claim-success.jpg` 為正式瀏覽器截圖

18 項整合測試與 TypeScript、全文檢查及正式建置通過，原始輸出為 `evidence/tests-production.txt`、`typecheck-production.txt`、`build-production.txt`

通知重送恢復案例先以故障注入重現，再補回歸測試並修正；新正式版本已由 Resend 實際重送同一事件，檢查 HTTP 回應、單一事件紀錄與 delivered 狀態。證據為 `evidence/webhook-retry-before.txt`、`live-webhook-replay-result.json`

Attempt 4 已由獨立 spec_evaluator 複驗 PASS，確認全部規格與必要驗證完成

## 圖表清晰版發布｜Attempt 5

正式版本為 `edd50dec-4320-4adc-befb-994928a9a5b5`，27 張正文與放大圖均使用自足向量 SVG。下載 PDF 內的 27 張圖同步更新為向量，50 頁正文及圖表位置逐頁核對一致；目前 PDF 為 5,847,133 bytes，SHA256 為 `649b9a9718fe164272f1bf52a24ffe4f2242f215e65532eee2124843009fbee8`

正式 27 張圖與 PDF 的 HTTP 回應均為 200，雜湊與本機產物一致。內建瀏覽器逐一開啟全部 27 張放大圖，全部載入 SVG、Escape 焦點返回通過；1280px 桌機與 360px 手機正文及放大圖已實際讀回，console error 為空。18 項既有測試、TypeScript、全文保留、27 張圖表核對與正式建置通過。完整證據位於 `evidence/figure-refresh/`

Attempt 5 已由 fresh spec_evaluator 獨立驗收 PASS，正式全套圖表與 PDF 位元組均由 evaluator 重新抓取確認。驗收摘要位於 `evidence/figure-refresh/independent-acceptance.md`

## Gamma 章節重點預覽發布｜Attempt 6

2026-12-10 正式版本 `695fbf31-5738-4a0f-ab62-1092a2fa987f` 已部署，平台讀回流量 100%。網站八章改為各一份 Gamma 重點簡報，八份各 10 頁、共 80 頁。完整正文保存在原始來源檔與 50 頁 PDF，公開前端以預覽資料運作；首頁、章節導覽、成功頁與下載信的線上入口採用章節重點簡報

正式首頁、八章、章節目錄、PDF 收錄內容、研究來源與服務狀態均回應 HTTP 200。正式 JS、CSS 與本機正式建置完全一致，含八份 Gamma 對應；PDF 為 5,847,133 bytes，SHA256 維持 `649b9a9718fe164272f1bf52a24ffe4f2242f215e65532eee2124843009fbee8`

內建瀏覽器完成正式八章桌機及 360px 嵌入讀回，全部顯示對應簡報標題，scrollWidth 等於視窗寬度。手機章節的 PDF 行動實際連到首頁領取表單，Email 必填、更新訂閱初始關閉、資料同意初始關閉且必填。既有收寄信與聯絡人流程以 19 項測試覆核，本輪更新線上閱讀入口文字

本輪原始證據位於 `evidence/gamma-chapters/`：`deploy.txt`、`deployment-state.txt`、`live-http.json`、`live-embed-desktop.json`、`live-embed-mobile.json`、`live-claim-entry.json`、`live-overview-desktop.jpg`、`live-overview-mobile.jpg` 與 `live-chapter-8-mobile.jpg`。獨立驗收結果記錄於 `ACCEPTANCE.md`

獨立驗收指出跨頁領取入口在 React 掛載前略過定位，實測初始 scrollY 為 0。已在頁面掛載後定位網址的章節錨點，重新建置並發布版本 `e2541171-ace4-4e0c-926a-7eea04ecccce`，平台讀回 100%。正式手機點擊後 scrollY=4492，Email 欄位 top=716.93、bottom=762.93，位於 800px 可視範圍；桌機欄位 top=375.07、bottom=421.07，位於 720px 可視範圍。證據為 `anchor-before.json`、`anchor-live-mobile-after.json`、`anchor-live-desktop-after.json`、`live-claim-mobile.jpg`、`live-claim-desktop.jpg` 及 `deploy-anchor.txt`

## 原生研究摘要發布｜Attempt 7｜A＋B

2026-12-10，依使用者選定章節研究型與編輯式圖文排版更新同一正式網站，版本 `009eb9cf-9b96-4c86-823a-2edc712d5349`，平台讀回流量 100%。八章採本站原生文字、圖解與矩陣，各有重點、精要論述、核心觀點、工作啟示及 Email 全文領取入口

正式首頁、八章、目錄、附錄、研究來源與服務狀態均 HTTP 200。正式 JS／CSS 與本機正式建置逐位元組相同；公開產物包含八章研究摘要，frame-src 為 'none'，其他既有安全標頭保留。PDF 為 50 頁、5,847,133 bytes，SHA256 維持 `649b9a9718fe164272f1bf52a24ffe4f2242f215e65532eee2124843009fbee8`

內建瀏覽器逐章核對正式桌機與 360px，全部原生圖解及三節論述正確，頁面寬度吻合，手機正文為 16px。手機章節選單初始收合，Enter 可展開與收合且顯示 3px 焦點；矩陣 20 格可在自身容器鍵盤水平查看。來源頁保留七筆研究連結，上一章／下一章實際切換成功，正式瀏覽器 console error 讀回為空

章末行動在手機與桌機均實際定位到領取表單，Email 欄位皆位於可視範圍；Email 必填、同意初始關閉且必填、更新訂閱初始關閉。Resend 聯絡人、寄送、回信及 Webhook 行為依既有流程維持，19 項整合測試、TypeScript、內容保留與正式建置通過

本輪證據位於 `evidence/editorial-reader/`：`deploy.txt`、`deployment-state.txt`、`live-http.json`、`live-desktop.json`、`live-mobile.json`、`live-matrix-keyboard.json`、`live-keyboard-nav.json`、`live-claim-mobile.json`、`live-claim-desktop.json`、`live-extra-pages.json`、`live-extra-mobile.json`、`live-console-errors.json` 與各章截圖。獨立驗收結果記錄於 `ACCEPTANCE.md`

最後排版版本 `04f6e132-a911-4f92-adde-97a51bdd467f` 調整第六章長標題，手機依「企業行銷組織的／重新設計」完整詞組斷行，桌機維持同一行；標題文字與其他服務行為保持相同。TypeScript 與正式建置重新通過，正式資產與 PDF 已重新讀回，版面與幾何證據為 `live-title-wrap.json`、第六章正式桌機／手機截圖、`deploy-typography.txt` 及最新 `live-http.json`

Attempt 7 及最後排版已由 fresh spec_evaluator 獨立複驗 PASS，八條規格皆通過，completion allowed=yes；完整對照位於 `evidence/editorial-reader/independent-acceptance.md`

## 章節文獻回顧發布｜Attempt 8

2026-12-10，正式發布版本 `5bded697-c501-418d-9c3d-ba98789b68f7`，平台讀回流量 100%。八章保留原研究摘要與圖解，加入 25 段文獻回顧、本章書目、作者年份及 [1] 至 [7] 引用；全書書目提供研究類型、範圍、原文位置及九個章節回鏈

正式 13 個頁面／服務網址均 HTTP 200，JS／CSS 與本機正式產物逐位元組相同，八章新增正文及七筆原始來源 URL、研究範圍完整收錄。CSP frame-src 'none' 與 DENY 保留。正式 PDF 50 頁、5,847,133 bytes、SHA256 `649b9a9718fe164272f1bf52a24ffe4f2242f215e65532eee2124843009fbee8` 與基準相同

內建瀏覽器逐章讀回正式桌機 1280px 與手機 360px，文獻、引文、本章參考文獻及既有三節／圖解完整，scrollWidth 各自吻合。手機文獻正文 16px；鍵盤 Enter 往返全書書目與章節錨點，引用焦點為 3px solid。桌機與手機領取 CTA 都定位到 Email，必填、資料同意與選填更新語意維持；console errors 為空陣列

證據集中於 `evidence/literature-review/`：`deploy.txt`、`deployment-state.txt`、`live-http.json`、`live-desktop.json`、`live-mobile.json`、`live-references-mobile.json`、`live-keyboard-links.json`、`live-claim-desktop.json`、`live-claim-mobile.json`、`live-console-errors.json` 與各章截圖。初次 HTTP 中文文字核對採回應預設編碼，位元組檢查通過；驗證工具改以 UTF-8 解讀後，正文及研究範圍核對均通過，原始結果保存在 `live-http-initial.json`

Attempt 8 已由 fresh spec_evaluator `literature_review_acceptance` 完成獨立驗收，六項規格與 audit 均通過，最終 PASS，completion allowed=yes。對照與實際證據為 `evidence/literature-review/independent-acceptance.md`，目前正式版本為 `5bded697-c501-418d-9c3d-ba98789b68f7`

## Footer 對齊發布｜Attempt 9

2026-12-11，發布版本 `dcc3269c-325b-4e5a-8fef-013f751a24a0`，平台讀回 100%。所有白皮書頁面使用相同 Footer，品牌介紹、六個連結與公司署名沿用 https://quiz.thinkwithblack.com/ 的實際頁尾

正式首頁、chapter-6 與 privacy 的桌機及手機共六組逐項對照通過。桌機 x60／寬1160／高220.65px，手機 x22／寬316／高191.5px，與測驗站一致；文字、絕對目的地、字體色彩及間距相符。鍵盤焦點 3px solid，研究說明 Enter 實際抵達測驗站 /research

14 個正式 URL 均 HTTP 200，JS／CSS 與正式建置逐位元組相同，原 CSP frame-src none、frame-ancestors none、DENY 保留；PDF 50 頁、5,847,133 bytes、SHA256 `649b9a9718fe164272f1bf52a24ffe4f2242f215e65532eee2124843009fbee8` 保持相同。Email 必填、表單本站資料使用說明 /privacy 與原同意語意讀回保留，console errors=[]

原始證據位於 `evidence/footer-alignment/`：對照站 reference-*、本機 local-*、正式 live-*、三個必要命令與建置 log、deploy.txt、deployment-state.txt，以及保留雜湊與 App 區域對照。`live-footer-preview.jpg` 為正式頁尾截圖

Attempt 9 已由 fresh spec_evaluator `footer_alignment_acceptance` 完成獨立驗收，四項規格及 audit 通過，最終 PASS，completion allowed=yes。完整對照為 `evidence/footer-alignment/independent-acceptance.md`，目前正式版本 `dcc3269c-325b-4e5a-8fef-013f751a24a0`

## GA4 與 Meta Pixel 發布｜Attempt 10

2026-12-11，依明確安裝與直接部署授權發布版本 `ad66e0b0-533c-4529-888a-526a700609d3`，平台讀回 100%。GA4 `G-T2PJR9T5EN` 與 Meta Pixel `1896556794468089` 沿用主站及 ECCAL 共用識別碼，同意方式採主站接受／拒絕、本站保存與頁尾設定

正式瀏覽器實測初始與拒絕後重載皆為零 SDK，接受後兩 SDK loaded；首頁、chapter-6 及 privacy 的 resource inventory 各觀察到 GA `page_view`、Meta `PageView` 正確 ID 與頁面網址各一筆。重複接受維持去重，撤回後重載零 SDK，Cookie 選擇與 Email 同意及訂閱各自運作。桌機／360px 介面與資料使用說明可閱讀操作，正式 console errors/warnings=[]

14 個正式 URL 均 HTTP 200，JS／CSS 與正式建置逐位元組相同；CSP 納入必要官方 Google／Meta 端點，正式 script 排除 unsafe-inline/eval，原 frame-src none、frame-ancestors none 與 DENY 保留。50 頁 PDF 5,847,133 bytes，SHA256 `649b9a9718fe164272f1bf52a24ffe4f2242f215e65532eee2124843009fbee8` 相同

證據位於 `evidence/analytics-install/`：`live-http.json`、`deployment-state.txt`、`live-event-audit.json`、首頁及兩頁完整 `*-events-*.json`、`live-initial.json`、`live-rejected-reload.json`、`live-accepted.json`、`live-withdrawn-reload.json`、`live-form-independent.json`、`live-privacy-notice.json` 與桌機／手機截圖。本輪事件證據為瀏覽器實際發送請求與 SDK 載入，平台報表歸因與成效依各平台的正式資料處理

來源核對另保存主站原始 tracking JS 與 ECCAL 正式 1,252,648 bytes 資產，兩站共用識別碼一致；ECCAL 目前採 App effect 初始化，白皮書依本輪規格採主站的同意方式。原始 URL、HTTP200、SHA256 與初始化原文對照為 `eccal-reference-readback.json`

Attempt 10 已由 fresh spec_evaluator `analytics_install_acceptance` 完成六項規格與 audit，最終 PASS，completion allowed=yes。完整對照為 `evidence/analytics-install/independent-acceptance.md`，目前正式版本 `ad66e0b0-533c-4529-888a-526a700609d3`
