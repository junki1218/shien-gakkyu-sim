# 支援学級シミュレーションゲーム（企画段階）

教員研修用のリアルタイムシミュレーションゲーム。特別支援学級（自閉症・情緒障害学級）の1日を舞台に、事前の環境調整とその場の声かけで、子どもたちが安心して過ごせる教室をつくる。

![プレイ中の教室（画面イメージ）](docs/images/classroom-play.png)

## 中身

- [docs/plan.md](docs/plan.md)：企画まとめ（目的、ゲーム設計、画面、技術選定、決定事項と未決事項）
- [docs/assets-and-licenses.md](docs/assets-and-licenses.md)：使用素材とライセンス
- `docs/images/`：画面イメージ用の3D描画
- `prototype/`：画面イメージを描いたThree.jsのコード（ゲーム本体ではない）

## 試作の描画を動かすには

1. `prototype/` で `npm install`
2. Kenney Mini Characters の `character-*.glb` と `Textures/colormap.png` を `prototype/models/` に置く
3. `prototype/` で簡易サーバーを起動（例：`python3 -m http.server 8765`）し、`scene.html?scene=play` を開く
   - `scene` は `prep`／`play`／`event` を切り替えられる
