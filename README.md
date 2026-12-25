# 地下鵝場 House Goose

大螢幕是一間地下賭場，手機是你手上的籌碼和牌。莊家是一隻鵝。

目前只有輪盤桌可以玩，大螢幕和手機先放在同一頁，同桌的人是電腦。多人連線還沒做。

籌碼只是分數，不能買、不能換錢。

## 在自己電腦上跑

```
python3 -m http.server 8000
```

打開 `http://localhost:8000`。網址後面可以加：

- `?tv`：只看大螢幕
- `?q=high`、`?q=mid`、`?q=low`：指定畫質

## 測試

```
npm test
```

測賠率、下注上限、籌碼進出、隨機是否平均，還有球是不是停在開出的號碼。

## 檔案

- `js/rules/`：純規則和亂數
- `js/games/`：一局的流程、電腦玩家
- `js/stage/`：大螢幕的 3D 場景
- `js/phone/`：手機畫面
- `js/text/`：所有文字
- `build/`、`art/`：用 Blender 做場景和烘焙光影的腳本，平常不用跑
- `DECISIONS.md`：做過的決定

## 素材來源

- [Three.js](https://threejs.org)，MIT 授權（`vendor/three/LICENSE`）
- 磚牆、地板、木頭材質：[Poly Haven](https://polyhaven.com)，CC0
- 字型：Noto Serif TC、Iansui、LXGW Marker Gothic、Cactus Classical Serif，SIL Open Font License
- 其他模型、貼圖、聲音都是這個專案自己做的
