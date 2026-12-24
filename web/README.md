# Medium Bridge Web

[開啟網頁版](https://medium-bridge.aptmarmot.chatgpt.site)

網頁版不需要安裝 Python。貼上公開文章網址並按「轉換文章」。也可以從瀏覽器選取文章，用「貼上內文」轉換已複製的圖文。切換為純文字編輯會清除富文字格式。純文字支援用三個反引號包圍的程式碼區塊。

- 複製到 Medium 草稿後，確認標題、圖表、原碼與署名。若圖片消失，取消「一併複製圖片」，改用編號定位再補圖。
- ZIP 包含 HTML、原碼、可取得的 PNG、表格資料及外部圖片連結。無法跨站下載的圖片請另存原圖。可將原文章網址填入 Medium 的 Canonical link 欄位。
- 伺服器只抓取公開 HTML，不執行文章中的 JavaScript，也不帶入登入狀態。來源限制、動態頁面、互動圖或大型文章可能無法完整擷取。貼上內文模式在瀏覽器處理，載入外部圖片時仍會連到圖片來源。請只轉貼已獲授權的內容。
- 網站不代為發文，也不需要 Medium 密碼。

## 開發

使用 Node.js 22 或更新版本，在此目錄執行 `npm ci`、`npm test`、`npm run build`，產出 `dist/server/index.js`。這是含前端資源的 Cloudflare Worker ES module。單獨開啟 index.html 無法執行轉換。此版本預期使用隔離且禁止存取私有網路的 Workers 環境，請勿在可存取內網的伺服器上直接提供 URL 擷取功能。公開部署時建議依流量設定速率限制。

HTML 解析使用 linkedom 與 Mozilla Readability，ZIP 使用 fflate。測試涵蓋網址檢查、文章清理以及程式碼與圖表擷取。Medium 端的貼上結果依編輯器版本而異。
