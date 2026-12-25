# 地下鵝場 House Goose

大螢幕是一間地下賭場，手機是你手上的籌碼和牌。莊家是一隻鵝。

現在可以玩的桌子：輪盤、同一個腦袋。其他八張桌子已經擺在房間裡，還沒開張。

2 到 14 人。大螢幕開網頁，手機掃牆上的 QR 就進門。沒有大螢幕也能玩：手機上半是賭場，下半是自己的畫面，同桌的人是電腦。

籌碼只是分數，不能買、不能換錢。

## 在自己電腦上跑

```
python3 -m http.server 8000
```

打開 `http://localhost:8000`。網址後面可以加：

- `?solo`：自己玩，跟電腦玩家一起
- `?host`：這台當大螢幕（電腦橫著開，預設就是）
- `?host&bots=5`：大螢幕加上電腦玩家
- `?net=tabs`：不用 Firebase，在同一個瀏覽器開好幾個分頁試連線
- `?tv`：只看大螢幕
- `?q=high`、`?q=mid`、`?q=low`：指定畫質

## 接上網路（Firebase，免費方案就夠）

1. 到 [Firebase 主控台](https://console.firebase.google.com) 建一個專案，Google Analytics 可以不開，方案留在免費的 Spark。
2. **Authentication** → 開始使用 → 登入方式 → 開啟「匿名」。
3. 同一頁的 **設定 → 已授權網域**，加上放網頁的網域（例如 `btsai19.github.io`）。
4. **Realtime Database** → 建立資料庫 → 選鎖定模式 → 到「規則」分頁，把 `database.rules.json` 整份貼上，按發布。
5. **專案設定 → 你的應用程式** → 新增網頁應用程式，把 `firebaseConfig` 那一段放進 `js/net/config.js` 的 `export default` 後面。

`firebaseConfig` 本來就是公開的，保護靠規則。服務帳號金鑰不要放進來。

免費方案同時最多 100 個連線，大約六桌滿桌。

大螢幕那台是主機，技術上看得到所有人的牌。跟朋友玩夠用，但不是防作弊的系統。

## 測試

```
npm test
```

測賠率、下注上限、籌碼進出、隨機是否平均、球是不是停在開出的號碼、同一個腦袋怎麼分包子、房間進出和存檔。

下面兩個要另外裝工具，不在 `npm test` 裡：

```
npx firebase-tools@14 emulators:exec --only auth,database --project demo-goose "node --test --test-force-exit test/net/rules.net.mjs"
node test/browser/party.mjs 8          # 用 Playwright 開 1 個大螢幕、8 支手機，玩完整場
```

第二個在後面加 `localhost:9000:9099`，就會改走 Firebase 模擬器。

## 檔案

- `js/rules/`：純規則和亂數
- `js/games/`：一局的流程、電腦玩家
- `js/host/`：一整晚的房間：誰在、籌碼、換桌、存檔
- `js/net/`：大螢幕和手機怎麼連
- `js/stage/`、`js/shows/`：大螢幕的 3D 場景和每個遊戲的演出
- `js/phone/`：手機畫面
- `js/text/`：所有文字
- `build/`、`art/`：用 Blender 做場景和烘焙光影的腳本，平常不用跑
- `DECISIONS.md`：做過的決定

## 素材來源

- [Three.js](https://threejs.org)，MIT 授權（`vendor/three/LICENSE`）
- 磚牆、地板、木頭材質：[Poly Haven](https://polyhaven.com)，CC0
- 字型：Noto Serif TC、Iansui、LXGW Marker Gothic、Cactus Classical Serif，SIL Open Font License
- 其他模型、貼圖、聲音都是這個專案自己做的
