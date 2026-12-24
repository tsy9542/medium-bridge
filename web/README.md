# Medium Bridge Web

[開啟網頁版](https://tsy9542.github.io/medium-bridge/)

網頁版不需要安裝 Python。貼上公開文章網址並按「轉換文章」。也可以從瀏覽器選取文章，用「貼上內文」轉換已複製的圖文。切換為純文字編輯會清除富文字格式。純文字支援用三個反引號包圍的程式碼區塊。

## 使用 Medium Import

可使用[獨立雨量範例](https://tsy9542.github.io/medium-bridge/demo/)測試。請先確認你擁有圖文或獲准轉載並勾選確認，再按「產生 Medium 匯入網址」，再按「複製並前往 Medium Import」，將連結貼到 [Medium Import](https://medium.com/p/import)。網址會提供無需 JavaScript 的 HTML 和獨立圖片，供匯入器讀取。圖片會按照正文的位置排列。預設用行內程式碼與明確換行保留文字和縮排，避免匯入時多出空白程式碼框，如果編輯器移除程式碼，可勾選「程式碼也轉成圖片」重新產生。若來源拒絕下載或圖表無法擷取，請先查看警告與預覽頁。

提供來源網址時，預覽、整篇複製、下載與匯入頁都會附原文出處，HTML 也會加上 canonical。手動貼文若不提供網址就無法附上出處。授權確認是使用者聲明，不會驗證身分或著作權。

建立網址會將內容與圖片上傳至 R2。任何持有連結的人都能讀取 24 小時。到期後頁面及圖片回傳 HTTP 410，後續建立新頁時會逐批清理舊檔。請勿提交私密內容。匯入後請在草稿確認圖片已由 Medium 保存，並確認 canonical 指向原文。每頁最多 40 張圖，單圖上限 4.5 MB，圖檔合計上限 12.5 MB，請求總大小上限 18 MB。

## 直接複製

- 複製到 Medium 草稿後，確認標題、圖表、原碼與署名。若圖片消失，取消「一併複製圖片」，改用編號定位再補圖。
- ZIP 包含 HTML、原碼、可取得的 PNG、表格資料及外部圖片連結。無法跨站下載的圖片請另存原圖。可將原文章網址填入 Medium 的 Canonical link 欄位。
- 伺服器只抓取公開 HTML，不執行文章中的 JavaScript，也不帶入登入狀態。來源限制、動態頁面、互動圖或大型文章可能無法完整擷取。貼上內文模式在按下產生匯入網址前於瀏覽器處理，載入外部圖片時仍會連到圖片來源。請只轉貼已獲授權的內容。
- 網站不代為發文，也不需要 Medium 密碼。

## 開發

使用 Node.js 22 或更新版本，在此目錄執行 `npm ci`、`npm test`、`npm run build`，產出 `dist/server/index.js`。這是含前端資源的 Cloudflare Worker ES module。需綁定 R2 儲存桶至 BUCKET 才能建立匯入網址。單獨開啟 index.html 無法執行轉換。此版本預期使用隔離且禁止存取私有網路的 Workers 環境，請勿在可存取內網的伺服器上直接提供 URL 擷取功能。公開部署時建議依流量設定速率限制。

HTML 解析使用 linkedom 與 Mozilla Readability，ZIP 使用 fflate。測試涵蓋網址檢查、文章清理以及程式碼與圖表擷取。Medium 端的貼上結果依編輯器版本而異。

## GitHub Pages

建置也會輸出 `dist/pages/`，將其中的 index.html 和 app.js 一起發布到 `tsy9542.github.io/medium-bridge/`。GitHub Pages 只提供前端，讀取公開網址與建立 24 小時匯入頁由 [Sites 後端](https://medium-bridge.aptmarmot.chatgpt.site/) 處理。若自行部署，請同步調整 client.js 的 API 網址和 worker.js 允許的來源。
