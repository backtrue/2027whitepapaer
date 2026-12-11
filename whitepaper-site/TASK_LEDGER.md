# 本次網站實作與驗收對照

唯一規格：本目錄 `SPEC.md`，來源為使用者 2026-12-10 核准網站與 Resend 草案、指定 frontend-design 及對齊測驗站色系

允許範圍：本目錄新增檔案；沿用 main。其他測驗專案變更由並行工作保留

| Spec | 實作 | 驗證 | 狀態 |
| --- | --- | --- | --- |
| 1 首頁與獨立啟動 | src、vite.config.ts、wrangler.jsonc、package.json | build.txt、桌機截圖 | 本機通過 |
| 2 完整讀本 | content、public、ContentBlocks | content:check、圖表與表格實際操作 | 通過 |
| 3 版本與測驗 | PDF、首頁、QuizBridge | 來源版本與 live 測驗讀回 | 通過 |
| 4 表單與同意 | ClaimForm、Privacy | 手機表單，選項初始關閉，Email 必填 | 本機通過 |
| 5 Resend 聯絡人 | syncContact、claim migration | service.test.ts、平台分群／主題、實際下載信 | 本機實際領取與送達通過 |
| 6 真實狀態 | claimResult、ClaimForm | 成功／失敗／重試測試、503 與成功頁實際表單 | 本機與實際下載信通過 |
| 7 回信與事件 | webhookRoute、Resend Inboxes 配置 | 簽章、去重、事件順序、正式回信收件與 D1 事件 | 正式實測通過 |
| 8 伺服器保護 | Worker、migration、.gitignore | 來源／長度／敏感資料／重試測試 | 本機通過 |
| 9 桌機與 360px | style.css、FigureDialog、Reader | evidence 截圖、DOM 寬度與焦點檢查 | 通過 |
| 10 測驗入口 | QuizBridge、角色連結 | 矩陣切換與實際 href | 通過 |

## 原始驗證證據

- `evidence/tests.txt`：實際 D1 搭配可控的 Resend 傳輸；包含讀者先略過、後續主動勾選更新的回歸案例
- `evidence/typecheck.txt`：TypeScript 檢查
- `evidence/build.txt`：全文保留檢查與前後端正式建置
- `evidence/home-desktop.jpg`、`home-mobile-360.jpg`、`reader-mobile-360.jpg`：內建瀏覽器截圖
- 瀏覽器：360px 頁面寬度等於 scrollWidth；附錄表格容器 312px、內部 470px；圖表開啟後 Escape 回到原按鈕；更新訂閱初始關閉；503 僅顯示一則服務訊息；console error 讀回為空

## 外部配置進度

使用者核准建立專用 Full access 金鑰並保存本機，核准 `mail.thinkwithblack.com` 子網域與 DNS 設定。API Key 已建立並保存於 gitignore 排除的 `.dev.vars`，Resend domain ID 為 `e7db66e5-ec5b-4961-afa6-8c38312ae4c8`

Cloudflare 管理頁面停在登入畫面，已交還操作權；本機 Wrangler OAuth 提供 zone read，DNS 寫入透過管理頁面完成。郵件網域驗證、收件匣、實際收寄信、正式網站網址與正式發布依平台讀回續記

使用者回覆「好了」後，已完成四筆 Cloudflare DNS：resend._domainkey.mail TXT、rsend.mail CNAME、send.mail CNAME、mail MX，並由公開 DNS 逐筆核對內容正確。讀回證據為 `evidence/cloudflare-dns-readback.txt`、`evidence/dns-verification.json`。Resend 兩筆 CNAME 與 MX 已 verified，DKIM 驗證中；Inbox 建立須先完成寄件網域驗證

平台後續讀回網域與四筆紀錄均為 verified；`whitepaper@mail.thinkwithblack.com` Inbox 已建立。驗證信 email ID 為 `01a25eca-b7dd-74a1-84e1-74ec5325e4c9`，寄件 last_event=delivered，收件匣對應 thread ID 為 `378c43e8-f759-441b-b002-ec480cf3860c`。完整證據為 `evidence/resend-inbox.json`、`evidence/resend-mail-roundtrip.json`

本機實際領取 HTTP 200，claim ID 為 `f7c5a060-5d18-4a85-a8ef-ec555947ee91`，下載信 email ID 為 `01a25ecb-8408-749c-9d69-3523c8fda2ef`。Resend last_event=delivered，Inbox 收到對應下載信，更新 Topic 實際 opt_out；HTTP PDF SHA256 與原始 PDF 相同。瀏覽器送出表單後，成功頁與下載連結亦已讀回，相關證據為 `evidence/local-claim-delivery.json`、`evidence/claim-success-browser.txt`、`evidence/claim-success-desktop.jpg`

平台建立第四個 Segment 回應 HTTP 400：`Your plan includes 3 segments. Upgrade to add more.`。三個既有分群為 ThinkWithBlack 企業導入需求、ThinkWithBlack MCP 上線通知、General，白皮書分群安排待使用者選擇

使用者後續指定 General 改名使用，已改為「2027 行銷人才職能白皮書」並讀回確認，原有 6 位成員完整保留；網站已設定對應 Segment ID。平台證據為 `evidence/resend-segment.json`

## 變更清單

## 正式部署 Attempt 3

使用者 2026-12-10 指示「部署」，授權正式網址 https://whitepaper.thinkwithblack.com/。建立 APAC 獨立 D1 `whitepaper-2027`，ID 為 `4ac47586-5223-47ba-b76c-b781be72195c`；建立正式 Resend Webhook，ID 為 `db58ddbd-663a-4620-bf99-a8dafc6a7734`，簽章密鑰已保存本機秘密檔案

新增 `wrangler.production.json` 與明確的 `build:production`，正式設定使用 HTTPS 網址、正式 D1 與 production 標記，金鑰使用加密 Secrets。本機啟動仍採 `wrangler.jsonc`

正式版本 `a16c44c1-ab53-4dc3-ade6-abdd41e2e85e` 已部署 100%，首頁、章節與領取 API HTTP 200。正式瀏覽器表單、下載信、回信、收件匣及 Webhook 寫入 D1 均已完成實際讀回，詳見 DEPLOYMENT.md 與 live-* 證據。Attempt 3 交由 fresh spec_evaluator 進行部署後獨立驗收

Attempt 3 的 fresh evaluator 已逐項驗收並回覆 PASS。主流程進一步以故障注入重現：mail_event 保存後，claim 狀態更新暫時失敗，原先重送仍停在 sent。原始失敗為 `evidence/webhook-retry-before.txt`

## 通知重送恢復 Attempt 4

依相同 Spec 第 7、8 條，事件維持唯一 ID 去重保存，重送時依最新已存事件同步 claim 狀態。新增實際 D1 搭配單次狀態更新故障的回歸測試，確認第一次回應 500、同事件重送回應 200、最終 delivered 且事件僅一筆，隨後重跑必要驗證並更新正式版本

Attempt 4 已完成獨立複驗並取得 PASS：18 項測試、TypeScript、正式建置、最新版本 100%、正式 Resend Replay 與遠端 D1 狀態均通過。最終版本為 `b8fdcae6-f3a5-45cb-a145-051848763aa1`，全部規格完成

新增檔案均位於 `whitepaper-site/`；完整清單見 `evidence/files.txt`。本輪 Attempt 1 已完成本機實作與驗證，fresh spec_evaluator 依本規格、檔案與原始證據進行獨立驗收

Attempt 2 修正獨立驗收重現的更新訂閱語意：新聯絡人的全域狀態保持可用，白皮書更新由預設 opt_out 的 Topic 管理；既有全域退訂者依既有狀態處理。新增先略過後勾選的回歸測試，驗證後交回同一獨立 evaluator 複驗

獨立 evaluator 已複驗 Attempt 2，重跑 17 項測試、typecheck 與 content:check 通過；整體為 NEEDS_WORK，待辦集中於 DNS、Inbox／Webhook 配置及真實收寄信驗證，詳見 ACCEPTANCE.md

## 圖表清晰版 Attempt 5

依使用者「圖片都有點糊掉了，全部重做一份」修訂，限定本目錄。以正式 v0.2 素材包與 publication_figure_number 對照，重新輸出全部 27 張自足 SVG，中文字形轉為向量輪廓，正文及放大圖引用相同 SVG。可編輯來源保存在 design/figure-sources-v0.2，另輸出 4000×2500 PNG 與整套 ZIP；舊 WebP 及原始 PDF 保存於 evidence/figure-refresh/before

下載 PDF 的 27 張點陣圖已替換為向量，50 頁正文與原文逐頁完全一致，圖表位置保留，PDF 為 5,847,133 bytes。scripts/check-figures.py 逐張核對素材、全部文字、圖形箭頭、色彩、PNG 尺寸及 PDF 圖表實際渲染，27 張通過；九份 review-XX-XX.png 已由主流程逐張視覺覆核，文字清楚且圖形完整

既有 18 項整合測試、TypeScript、全文保留與正式建置通過，原始輸出位於 evidence/figure-refresh。桌機 1280×720 及手機 360×800 圖 15 放大檢視已讀回 SVG 載入成功，頁面 scrollWidth 分別為 1280、360，Escape 回到原按鈕，console error 為空。正式發布與 fresh spec_evaluator 驗收續記於本節

Attempt 5 正式版本 `edd50dec-4320-4adc-befb-994928a9a5b5` 已發布。正式 27 張 SVG 逐張 HTTP 200、Content-Type 正確且 SHA256 與本機一致；正式 PDF HTTP 200，5,847,133 bytes，SHA256 為 `649b9a9718fe164272f1bf52a24ffe4f2242f215e65532eee2124843009fbee8`，與清晰版一致。瀏覽器依摘要及八章逐張開啟 27 個放大視窗，全部載入 SVG，Escape 均回到原按鈕。正式桌機及 360px 正文／放大圖實際讀回，console error 為空。證據為 live-http.json、live-browser-27.json、live-browser-responsive.json、live-reader-desktop.jpg、live-reader-mobile.jpg、live-matrix-desktop.jpg、live-matrix-mobile.jpg、deploy.txt、deployment-state.txt，均位於 evidence/figure-refresh

Attempt 5 已由 fresh spec_evaluator `figure_clear_acceptance` 獨立驗收 PASS。Evaluator 重新比對正式素材、27 張 SVG 與官方 PNG、559 個文字區段、圖形屬性、4K 與 ZIP、50 頁 PDF 原文及圖表位置，並重新唯讀抓取全部正式檔案，全部一致。完整對照結果見 evidence/figure-refresh/independent-acceptance.md，本輪規格完成

## Gamma 章節重點預覽 Attempt 6

唯一規格為 SPEC.md「Gamma 章節預覽修訂」，來源是使用者要求各章分別用 Gamma 製作關鍵重點簡報，全文透過 PDF 下載。修改限定 whitepaper-site/ 與本輪八份新建 Gamma；沿用 main 及同一正式網址發布授權

原文與修改前版本已保存於 evidence/gamma-chapters/before，完整來源、27 SVG 與 PDF 的 SHA256 基準為 preservation-baseline.json。本輪 PDF、圖表、正文與 source-text 保持相同雜湊

八章各已建立一份 Gamma，每份 10 張可見卡片，實際網址在 content/chapter-previews.json；design/gamma-chapters 保存整份提示詞、十頁安排、各章原文與精修對照。各章先建立底稿，再於同一份依原圖及原文精修，包含 26 張正文原始 SVG（第1張總覽仍完整保留於PDF）與每份末頁的 Email 領取入口。第一輪實際內容已重新讀回於 chapter-N-read-final.html.txt／cards-final.json，後續無障礙及標點精修續記

網站 src/ChapterPreview.tsx 呈現八章嵌入、三個導讀重點與完整PDF領取入口，overview為章節目錄，appendix為完整版收錄內容，references保留七筆研究來源。src/content.ts 使用公開預覽資料；完整正文來源維持於 content，公開JS建置排除整章原文。導覽、成功頁與下載信文案同步指向章節重點

Worker CSP 允許 frame-src https://gamma.app，既有 frame-ancestors 與 X-Frame-Options 保留；新增安全設定驗證及下載信簡報入口斷言。19 項測試、TypeScript、原文／圖表／PDF 保留與正式建置通過，原始 log 位於 evidence/gamma-chapters

八份最終 Gamma 已重新讀回，每份 10 頁、80 個原卡片 ID 與頁序保留，26 張原 SVG、圖說與八個末頁領取入口逐一通過。speak-human-tw 審查完成八章各 11 原則、共 88 列記錄，修訂與複審結果為可交付，證據為 copy-review.json、gamma-check.json、chapter-N-outline-final.json 及 chapter-N-cards-final.json

內建瀏覽器逐章確認桌機與 360px 嵌入均載入對應 Gamma，26 張原圖載入成功，PDF 領取入口正確，scrollWidth 分別為 1280 與 360。Gamma 展示模式覆核八章圖表密集頁與文字表格，原圖自然尺寸為 1600×1000、完整等比例顯示；手機視窗另保存實際嵌入可視區域截圖。證據為 local-embed-desktop.json、local-embed-mobile.json、gamma-presentation.json、gamma-chapter-N-presentation.jpg、第 4 章 matrix.jpg 及 local-chapter-8-mobile-viewport.jpg。Gamma 本身的 Apollo 中繼資料錯誤由外部 gamma.app 程式回報，實際簡報與圖片均可閱讀。正式發布與 fresh evaluator 結果續記

正式版本 `695fbf31-5738-4a0f-ab62-1092a2fa987f` 已部署，平台讀回 100%。正式網站八章各完成桌機與 360px 對應 Gamma、標題與領取入口驗證，首頁、八章及其他公開頁 HTTP 200；正式 JS／CSS 與本機建置位元組一致，PDF 與基準 SHA256 相同。手機章節的領取行動實際前往表單，Email 必填、更新訂閱及同意初始關閉，資料同意必填。相關證據為 deployment-state.txt、live-http.json、live-embed-desktop.json、live-embed-mobile.json 及 live-claim-entry.json。完整本輪變更清單重新產生於 changed-files.txt，交由 fresh spec_evaluator 最終驗收

Fresh evaluator 指出手機跨頁領取入口的畫面仍在首頁頂端，主流程重現 scrollY=0、表單 top=5099.43，證據保存在 anchor-before.json/jpg。App 在 React 掛載後依網址錨點定位，正式修訂版本 `e2541171-ace4-4e0c-926a-7eea04ecccce` 已發布 100%。正式手機與桌機 CTA 點擊後 Email 欄位均位於可視範圍，幾何與截圖為 anchor-live-mobile-after.json、anchor-live-desktop-after.json、live-claim-mobile.jpg 及 live-claim-desktop.jpg；本機重現與修正後結果亦已保存

修訂後 TypeScript、正式建置與 19 項測試通過。測試與建置並行時曾在 Miniflare beforeEach 超過 30 秒，失敗輸出保存在 tests-parallel-timeout.txt；相同測試於建置完成後單獨重跑，19/19 通過，輸出為 tests.txt。最終正式 JS／CSS 與本機建置逐位元組相同，PDF SHA256 維持基準，全部公開頁 HTTP 200。修正交由同一 fresh evaluator 複驗

Attempt 6 已由 fresh spec_evaluator `gamma_preview_acceptance` 複驗 PASS，completion allowed=yes。Evaluator 獨立重跑 Gamma check、content check、typecheck 與 19 項測試，核對正式安全標頭、資產與 PDF、八章桌機／360px、中文稿及展示截圖，全部通過。最新正式版本為 `e2541171-ace4-4e0c-926a-7eea04ecccce`，100%。驗收對照保存在 evidence/gamma-chapters/independent-acceptance.md，本輪規格完成

## 原生研究摘要 Attempt 7｜A＋B

唯一規格為 SPEC.md「原生研究摘要修訂｜A＋B」，來源為使用者選定章節研究型、搭配編輯專題式圖文排版，要求直接修改並保留網站看重點與 Email 領取全文流程。修改限定 whitepaper-site/，沿用 main 與既有同網址發布授權

修改前程式、設定、文件與公開預覽資料保存在 evidence/editorial-reader/before；原始正文、source-text、27 張 SVG、圖表索引與 PDF 的雜湊基準保存在 preservation-baseline.json。完整原稿與 50 頁 PDF 依現有來源保存

content/chapter-summaries.json 依八章原文整理三個重點、三節短論述、核心觀點、原生圖解與工作啟示，資料對照為 design/editorial-reader/source-map.json。ChapterPreview.tsx 提供八章研究導覽、總覽、附錄與七筆研究來源；ResearchDiagram.tsx 提供三類貢獻、五節點、M 層級、M×A、S 狀態、四種分工、績效證據與五階段轉型圖。排版以大標、引言、留白與圖文穿插承接閱讀

首頁、導覽、下載信、成功頁與服務提示採章節重點語意。Email、同意、更新選項、Resend 聯絡人、下載信、回信與 Webhook 沿用既有行為；CSP frame-src 收斂為 'none'，其他安全設定保留。完整正文維持來源檔與 PDF，公開建置採摘要資料

本機八章桌機與 360px 各已實際讀回，所有頁面原生閱讀、三節論述與圖解對應正確，頁面 scrollWidth 分別為 1280 與 360；手機正文 16px、章節導覽初始收合，矩陣區域鍵盤水平捲動由 0 至 80px。手機章末 CTA 實際定位到領取區，Email 欄位 top716.93 至 bottom762.93 位於 800px 可視範圍，更新與同意初始關閉且同意必填。證據為 local-desktop.json、local-mobile.json、matrix-keyboard.json、local-claim-mobile.json 與各章截圖

中文稿依 speak-human-tw 審查，八章各十一題，共 88 列；保真、P39／P40／P42／P44、報酬與機密保護條件、淨效益加減方向及段落標點均已修訂複審，結論可交付，證據為 copy-review.json。19 項既有測試通過，TypeScript 與內容保留通過；正式建置、發布與 fresh evaluator 續記

正式建置通過，平台已發布 `009eb9cf-9b96-4c86-823a-2edc712d5349`，流量 100%。正式 JS／CSS 與本機產物逐位元組相同，八章摘要及圖解標題完整，首頁、八章、目錄、附錄、來源與服務狀態均 HTTP 200，frame-src 'none'、X-Frame-Options DENY 與原有 frame-ancestors 保留，PDF 位元組及 SHA256 與基準相同。證據為 production-config-check.json、deploy.txt、deployment-state.txt 與 live-http.json

正式八章桌機與 360px 已各逐章讀回並保存最終截圖，所有頁面 0 iframe，寬度 1280／360 各自吻合，手機正文 16px。矩陣 20 格在自身容器水平移動、手機選單 Enter 展開／收合且焦點 3px，章節上一頁／下一頁正確。手機與桌機領取 CTA 的 Email 欄位分別位於 716.93–762.93／375.07–421.07px 可視範圍，訂閱與同意初始關閉，資料同意必填；附錄及來源頁手機寬度吻合，來源連結保留七筆。正式 console error 讀回空陣列。相關 live-* 原始結果集中於本輪證據目錄，完整清單重新產生於 changed-files.txt，交由 fresh evaluator 最終驗收

Fresh evaluator 已驗收前述內容及正式版本 PASS。主流程視覺覆核再調整第六章手機主標，以完整詞組分為「企業行銷組織的／重新設計」，桌機同一行，標題原文與其他行為維持。重新 TypeScript、正式建置通過，發布 `04f6e132-a911-4f92-adde-97a51bdd467f`，平台 100%；正式新 JS／CSS 與本機逐位元組相同，13 個正式 URL 200、PDF 基準雜湊一致，手機 CTA 再讀回 Email 可視且原同意語意保留。證據為 deploy-typography.txt、live-title-wrap.json、更新後第六章截圖與 live-http.json；交回同一 evaluator 複驗最後排版差異

Attempt 7 已由 fresh spec_evaluator `editorial_reader_acceptance` 完成八條規格驗收與最後排版複驗，最終 PASS，completion allowed=yes。Evaluator 獨立重跑必要檢查、核對原始產物與全部 27 張正式 SVG，確認最新正式 JS／CSS／PDF 位元組、13 個 URL、安全標頭、原生閱讀與領取動線均通過。完整對照為 evidence/editorial-reader/independent-acceptance.md，本輪規格完成

## 章節文獻回顧 Attempt 8

唯一規格為 SPEC.md「章節文獻回顧修訂」，來源為使用者接受八章後要求加入之前各章的外部研究。修改限定 whitepaper-site/，沿用 main 與同一正式網址發布授權

八章既有摘要與七筆書目原欄位保持相同雜湊，文獻回顧另存 content/literature-reviews.json。八章共 25 段原生論述，第二、四、五、六、七、八章保留原章研究，第一與三章分別串接同書第八章 RoAI、第四章職務研究。作者 M／A／C／S 實務框架及外部研究的範圍各自交代；七筆原始研究實際讀取與方法核對保存在 evidence/literature-review/sources 與 research-verification.json

src/LiteratureReview.tsx 呈現文獻回顧、作者年份與編號引用、本章書目及原始研究連結。來源頁增列研究類型、範圍、原文位置及返回章節的錨點。既有摘要、三節論述、原生圖解、工作應用、導覽、領取與 Resend 行為保留

TypeScript、19 項既有測試、content:check 與正式建置通過；公開產物包含八章文獻回顧及七筆研究範圍，完整原文依既有來源與 PDF 保留。新內容依 speak-human-tw 完成 88 列整章十一題、來源保真及 P39／P40／P42／P44 審查，修正第一章研究與作者觀點的連接用法後複審可交付

內建瀏覽器逐章讀回桌機 1280px 與手機 360px，全數文獻回顧、引文、原生圖解與領取入口可用，scrollWidth 各自吻合，手機文獻正文 16px。鍵盤 Enter 從章末書目到全書 note-7，再返回第八章文獻回顧，錨點定位成功；領取 CTA 的 Email 欄位 top716.93–bottom762.93 位於 800px 可視範圍，Email 必填、同意與更新皆初始關閉，原同意必填保留

目前證據位於 evidence/literature-review，正式發布、平台讀回與 fresh spec_evaluator 結果依實際完成狀態續記

Attempt 8 已發布版本 `5bded697-c501-418d-9c3d-ba98789b68f7`，平台讀回 100%。正式 13 URLs 200、新 JS／CSS 與本機一致，25 段文獻及七筆研究範圍與原始 URL 收錄完整，50 頁 PDF 與基準相同，原安全標頭保持。正式八章桌機／手機、引文焦點 3px、書目往返、Email CTA 與同意語意讀回通過，console errors=[]；對應 live-* 證據已交 fresh spec_evaluator 驗收

Attempt 8 已由 fresh spec_evaluator `literature_review_acceptance` 完成獨立驗收，六項規格與 audit 均通過，最終 PASS，completion allowed=yes。對照與實際證據為 `evidence/literature-review/independent-acceptance.md`，目前正式版本為 `5bded697-c501-418d-9c3d-ba98789b68f7`

## Footer 對齊 Attempt 9

唯一規格為 SPEC.md「Footer 對齊修訂｜2026-12-11」，使用者指定 https://quiz.thinkwithblack.com/ 作為頁尾對照。修改限定 whitepaper-site/，沿用 main 與既有正式部署授權

已由內建瀏覽器實際讀回測驗站桌機 1280px 與手機 360px 的頁尾文字、六個目的地及 computed styles。Footer 採相同 Marketing Skills 介紹、五個導覽連結與公司署名；角色、研究說明及後台使用 quiz 正式絕對網址，政策與條款沿用對照站連結

src/App.tsx 的 Footer 與 src/style.css 的頁尾規則已更新；原 App 除 Footer 函式外逐字相同。八章摘要、文獻回顧、書目、原稿、50 頁 PDF、讀本元件、Worker 與正式配置共 11 份保留雜湊全部一致，表單的本站資料使用說明入口保持

六組本機讀回涵蓋首頁、chapter-6 與 privacy，各有桌機與手機。桌機頁尾 x60／寬1160／高220.65px，手機 x22／寬316／高191.5px，與正式測驗站一致；六個文字與目的地、桌機 computed styles 與手機幾何均通過，所有頁面的 scrollWidth 吻合視窗。鍵盤引用焦點為 3px solid

TypeScript、19/19 既有測試、content:check 與正式建置通過；原文與來源保留檢查通過，證據位於 evidence/footer-alignment/。本輪公開文字為正式測驗站逐字移植，來源與 P39／P40／P42／P44 保真審查可交付。正式發布與 fresh spec_evaluator 依實際完成結果續記

Attempt 9 已正式發布版本 `dcc3269c-325b-4e5a-8fef-013f751a24a0`，平台讀回 100%。14 URLs 200、正式 JS／CSS 與本機產物一致、PDF 與安全標頭保留，六組正式頁尾與測驗站的文字、連結及樣式比對通過。鍵盤 Enter 抵達 quiz/research，焦點 3px solid；表單資料使用說明與同意語意保留。正式證據已交 fresh spec_evaluator 驗收

Attempt 9 已由 fresh spec_evaluator `footer_alignment_acceptance` 完成獨立驗收，四項規格及 audit 通過，最終 PASS，completion allowed=yes。完整對照為 `evidence/footer-alignment/independent-acceptance.md`，目前正式版本 `dcc3269c-325b-4e5a-8fef-013f751a24a0`

## GA4 與 Meta Pixel 安裝 Attempt 10

唯一規格為 SPEC.md「GA4 與 Meta Pixel 安裝修訂｜2026-12-11」，承接使用者要求安裝並直接部署、比照 thinkwithblack.com 系列。識別碼由正式主站 /site-tracking.20261028.js 讀回，ECCAL 正式 JS 亦確認 GA G-T2PJR9T5EN 與 Pixel 1896556794468089；原始主站腳本與官方指南保存於 evidence/analytics-install

src/tracking.ts 與 TrackingConsent.tsx 提供基礎 PageView、初始關閉、接受／拒絕、重載保存、頁尾 Cookie 設定與撤回。GA 使用乾淨頁面／referrer 及篩選 UTM，Meta 關閉 autoConfig、指定 trackSingle PageView。SDK 依明確接受載入，各自具固定節點識別碼與 load-state；資料使用說明補上兩服務與可採取的選擇。Cookie 與 Email 資料同意及更新各自管理

Worker 僅修改 CSP，新增必要 Google／Meta script、connect、img 官方來源，保留正式 script 的同源主程式、frame-src none、frame-ancestors none 與 DENY。因實際 Google SDK 發出 google.com.tw ga-audiences 圖像請求，依官方 CSP 指南列出相應 Google 主站及台灣端點。10 項內容與配置保留雜湊相同，Worker 的 CSP 以外程式逐字相同

本機內建瀏覽器讀回初始提示、拒絕後重載無 SDK、接受後兩 SDK loaded。pageAssets 的實際 resource 證據觀察 GA analytics.google.com/g/collect（en=page_view）及 Meta facebook.com/tr（ev=PageView），各自目標識別碼正確；同頁再接受兩次仍各一筆。撤回後重載無 SDK，Email 必填、本站 privacy 與同意／更新初始值保留。手機 360px 提示字級14、按鈕高45.6px，頁面寬度吻合

TypeScript、26 項測試（19 項既有＋7 項追蹤）、content:check 與正式建置通過；首次新增 CSP 測試沿用了 development 環境而匹配其既有 unsafe-inline，已將安全驗收明確指定 production 後通過，原始測試輸出保留 tests-initial.txt。文字告知與來源保真審查可交付，正式部署及獨立驗收依實際完成結果續記

Attempt 10 正式版本 `ad66e0b0-533c-4529-888a-526a700609d3`，平台 100%。14 URLs200、JS/CSS與本機相同、PDF與安全標頭保留。正式初始/拒絕/接受/撤回與手機介面通過，三頁實際 GA/Meta 資源請求各一筆，詳 live-event-audit.json，console=[]。資料使用說明與 Email 同意獨立保留

Fresh evaluator 要求補 ECCAL 原始來源，已保存 eccal-reference-asset.js 與 eccal-reference-readback.json，HTTP200、SHA256、兩ID、初始化定義與 App effect callsite 俱全。ECCAL 與主站共用ID，初始化方式差異如實記錄，白皮書依唯一規格第1項採主站同意流程。其餘實作及正式程式保持相同，交回獨立驗收

Attempt 10 已由 fresh spec_evaluator `analytics_install_acceptance` 完成六項規格與 audit，最終 PASS，completion allowed=yes。完整對照為 `evidence/analytics-install/independent-acceptance.md`，目前正式版本 `ad66e0b0-533c-4529-888a-526a700609d3`
