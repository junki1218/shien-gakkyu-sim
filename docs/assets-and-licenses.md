# 使用素材とライセンス

## ライブラリ

| 名前 | 用途 | ライセンス | 入手先 |
| --- | --- | --- | --- |
| Three.js 0.187 | 3D描画 | MIT | npm（`three`） |

## 3Dモデル

| 名前 | 用途 | ライセンス | 入手先 |
| --- | --- | --- | --- |
| Kenney Mini Characters | 子ども・大人のキャラクター（`character-*.glb`） | CC0 | https://kenney.nl |

- 画面イメージを作る際は、GitHub上の別プロジェクトに含まれていたコピーを確認用に使った。本番では公式サイトから入手し直すこと。
- モデルファイルはこのリポジトリには含めていない。`prototype/models/` に `character-*.glb` と `Textures/colormap.png` を置くと、試作の描画が動く。

## 家具・教室

- 机、いす、仕切りなどはThree.jsの `RoundedBoxGeometry` でコードから作っている（外部素材なし）。
