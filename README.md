# 電車難題：荒謬軌跡（8-BIT 網頁版）

零打包、零相依套件的復古像素風單人連續抉擇電車難題遊戲。所有模組採原生 HTML5 + CSS3 + ES Modules + JSON 資料檔拆分，推上 GitHub Pages 即可直接遊玩與長期維護。

## 遊戲特色

- **100 道荒謬黑色幽默題庫 + 自選題數（5～100 題）**：支援 10／20／30／50／100 題快選與自訂題數
- **經典開場 + 動態因果隨機牌組**：第 1 題固定為經典開場題，其餘隨機抽選；一旦遇到故事起點題，對應的因果後續會在 2～6 題內自動安插登場（HUD 同步顯示 `伏筆` 數量）
- **模擬投票比例對照**：每題抉擇後立刻對比預設玩家比例與毒舌短評
- **因果連鎖**：前幾關放生或犧牲的對象，會在後續關卡回頭改寫選項與劇情
- **盲盒機率變數**：特定關卡觸發擲骰、脫軌或揭開神祕紙箱
- **失速危機限時倒數**：僅特定題型啟動倒數，內建「閱讀無倒數模式」開關
- **純程式像素場景與 8-bit 音效**：免外部圖檔與音檔，Web Audio 即時合成音效
- **專屬像素稱號圖卡**：結尾追蹤四維道德光譜，支援下載 PNG 圖卡與複製文字戰報

## 專案結構

```text
.
├── .nojekyll               # 關閉 GitHub Pages Jekyll 處理
├── index.html              # 畫面骨架（標題頁／遊戲區／結算頁）
├── README.md               # 專案說明與維護指南
├── css/
│   ├── theme.css           # 像素配色、字體、硬邊框與元件樣式
│   └── layout.css          # 版面配置、RWD 與震動／閃爍動效
├── data/
│   ├── levels.json         # 100 題完整題庫（含 18 個因果回響關卡）、因果標籤、盲盒機率與限時設定
│   └── titles.json         # 結尾道德稱號與判定規則
└── js/
    ├── main.js             # 程式入口與事件綁定
    ├── state.js            # 遊戲狀態與 localStorage 存檔
    ├── engine/
    │   ├── ruleEngine.js   # 抉擇結算、機率擲骰、因果替換與稱號判定
    │   ├── timer.js        # 失速倒數計時器
    │   └── audio.js        # Web Audio 合成 8-bit 音效
    ├── render/
    │   ├── pixelSprites.js # 像素角色、物件與特效點陣字典
    │   ├── sceneCanvas.js  # 軌道動畫、切換軌道與爆炸粒子
    │   └── shareCard.js    # 結尾像素稱號 PNG 圖卡生成
    └── ui/
        ├── hud.js          # 頂部狀態列
        ├── outcomePanel.js # 選後揭曉面板
        └── endScreen.js    # 結算頁與抉擇時間軸
```

## 本機測試方式

原生 ES Modules 與 `fetch('./data/*.json')` 需要透過 HTTP 伺服器執行（直接雙擊 `index.html` 會被瀏覽器 CORS 政策擋下）：

- **方式一（Python）**：在專案根目錄執行 `python3 -m http.server 8000`，再開啟 `http://localhost:8000`。
- **方式二（VS Code）**：安裝 Live Server 擴充套件，對 `index.html` 按右鍵選擇「Open with Live Server」。

## 部署到 GitHub Pages

1. 將此專案資料夾內的**所有檔案與子資料夾**推上 GitHub Repository 的 `main` 分支根目錄（務必保留隱藏檔 `.nojekyll`）。
2. 前往 Repository 的 **Settings → Pages**。
3. **Build and deployment** 的 Source 選擇 **Deploy from a branch**。
4. Branch 選擇 `main`、資料夾選擇 `/ (root)`，點擊 **Save**。
5. 等待數十秒後即可透過 GitHub Pages 網址開啟遊玩。

## 更新現有 GitHub Pages Repo 注意事項

- 覆蓋更新檔案時，請保留 Repo 內原本的 `.github/workflows/deploy.yml` 工作流檔案不要刪除。
- 推上 `main` 後，Actions 會自動重新部署；玩家瀏覽器內既有的 `localStorage` 最佳紀錄會繼續保留。

## 日常維護與擴充

- **改題目／笑點／投票比例**：直接編輯 `data/levels.json`。
- **改稱號與結算文案**：直接編輯 `data/titles.json`。
- **改整體配色與字體**：直接編輯 `css/theme.css` 中的 `:root` 變數。
- **新增軌道像素角色**：在 `js/render/pixelSprites.js` 增加對應矩陣即可。

## 字型授權致謝

- **俐方體 11 號（Cubic 11）**：繁體中文 11×11 開源點陣字型（SIL Open Font License 1.1）
- **DotGothic16**（Fontworks Inc.）：SIL Open Font License 1.1
- **Press Start 2P**（CodeMan38）：SIL Open Font License 1.1
