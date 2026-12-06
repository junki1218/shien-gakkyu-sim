# 使用素材とライセンス

## ライブラリ

| 名前 | 用途 | ライセンス | 入手先 |
| --- | --- | --- | --- |
| Three.js 0.187 | 3D描画 | MIT | `game/` は CDN（jsDelivr）、`prototype/` は npm（`three`） |

`game/` が外部から読むのは three.js だけ。画像も3Dモデルも読み込んでいない。

## 3Dモデル

| 名前 | 用途 | ライセンス | 入手先 |
| --- | --- | --- | --- |
| Kenney Mini Characters | 子ども・大人のキャラクター（`character-*.glb`） | CC0 | https://kenney.nl |

- 画面イメージを作る際は、GitHub上の別プロジェクトに含まれていたコピーを確認用に使った。本番では公式サイトから入手し直すこと。
- モデルファイルはこのリポジトリには含めていない。`prototype/models/` に `character-*.glb` と `Textures/colormap.png` を置くと、試作の描画が動く。

## 家具・教室

- 机、いす、仕切りなどはThree.jsの `RoundedBoxGeometry` でコードから作っている（外部素材なし）。

## たたき台（`game/`）で使っている素材

**外部素材はひとつも使っていない。** 人も家具も支援カードの置き物も、Three.js の球・カプセル・角の丸い箱からコードで組んでいる（`game/src/world.js`）。顔アイコンは2Dキャンバスに描いている（`game/src/ui.js`）。

Kenney Mini Characters を使わなかった理由（2026-12-07）

- 手元の素材ライブラリと、ほかのリポジトリを探したが、`character-*.glb` はどこにも残っていなかった。
- kenney.nl からの自動取得は拒否された（HTTP 403）。公式サイトから手で落とせば使える。
- 外部ファイルなしで動くほうが、研修会場で配るうえでも扱いやすいと判断した。
- 座る・歩くの動きが入っているぶん、あとで手に入れて差し替える価値はある。差し替えるなら `game/src/world.js` の `makePerson()` だけを置き換えればよい。

## 画面の画像

`docs/images/classroom-*.png` と `portrait-*.png` は企画段階の画面イメージ（Kenneyのモデルを使って描いたもの）。
`docs/images/game-*.jpg` は、たたき台を実際に動かした画面。
