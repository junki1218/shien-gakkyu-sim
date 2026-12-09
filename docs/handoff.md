# 引き継ぎ（次のセッションへ）— 2026-12-09

最初にこれを読む。詳しいことは `docs/devlog.md`（作業ログ）と `docs/plan-v1.md`（計画）にある。

## いまの状態

| 項目 | 状態 |
| --- | --- |
| 体験版 `game/` | 公開中・**凍結**（tag v0.1-trial）。**絶対にさわらない** |
| 正式版 `app/` | 計画の段1〜4まで済。**2026-12-09 に push 済み**（50c4fef）→ https://junki1218.github.io/shien-gakkyu-sim/app/ |
| 台本 | r2 で合格（A項目ゼロ）。`docs/scenario/drafts/A_r2.md`・`B_r2.md` → `app/src/data.js` に流し込み済み（できごと28件・事前の話しかけ6人ぶん） |
| 釣り合い | 段4で調整済み。話しかける遊び方で約65%クリア／話しかけないと1%／最悪0%（devlog §5） |
| テスト | `node tools/spec-test.mjs` 163項目 ぜんぶ OK、`node tools/deadlock-fuzz.mjs 300` 0/0/0 |

## Antigravity（AGY）に出している作業（2026-12-09 発行・**未着手**）

指示書はワークスペース直下の `.agent_flow/handoffs/`（このリポジトリの外）。

| ID | 中身 | 変えてよいファイル |
| --- | --- | --- |
| TASK-008 | できごとの本文を「子どもの様子＋セリフ」の1文（40字以内）に。かわりに `#talk` の文字を大きく（PC 22px・スマホ18px 目安）。前後の対照表を `.agent_flow/artifacts/TASK-008_text.md` に | `app/src/data.js`（できごとの `text:` だけ）・`app/style.css`（`#talk` だけ） |
| TASK-009 | 支援員が棒立ち → 机をまわる・のぞき込む・指さす・見わたす | `app/src/world.js` だけ |

**AGY が「終わった」と言ったら**（ワークスペース直下で）：

```
python .claude/agent-flow-kit/agent_flow.py verify TASK-008
python .claude/agent-flow-kit/agent_flow.py verify TASK-009
```

合格したら目で見る：
- TASK-008 は**対照表の文面を検品する**。選択肢と意味が通るか、ことばで伝えにくい子にセリフを作っていないか、`{name}` や選択肢・数値が変わっていないか。その後 `spec-test` を回す
- TASK-009 はコマ撮りを見る

よければ次のコマンドで受け入れて、コミットする。
```
board set TASK-00x VERIFIED
```

**文を短くしても釣り合いは変わらない**（数値は触らない約束）。念のため `node tools/balance.mjs full` を1回回す。

## 残っていること（優先順の目安）

1. AGY の TASK-008・009 の受け入れ（上）
2. 人が遊んでの手ごたえ確認。シール・絵カードスケジュールは平均でまだ少し弱い（devlog §5）
3. 体育館（5たいいく）で、パニックの選択肢「クールダウンで終わりまで」が出てしまう件をどうするか決める
4. チュートリアルを短くする
5. TASK-007 の軽い所見②：スマホ縦の準備画面で、子のプロフィールの下が続くと気づきにくい
6. 実機でのフォーカスの引き戻し確認（devlog §8）
7. 計画の段5「仕上げ」

## 約束ごと（必ず守る）

- **push はユーザーの了承を取ってから**
- コミットの末尾に `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
- **サブエージェントは使いすぎない**（トークンを気にしている）。検品・調整はメイン会話で
- AGY に出すのは見た目（CSS・3D・文面の整え）と画像。ロジック・数値・テストはクロコ
- `canPick` は選択肢の**オブジェクト**を受け取る（番号ではない）。できごとには `mins` の段階もある（devlog §7）

## 動かし方

```
python devserver.py 8788    →  http://localhost:8788/
```

- 説明を飛ばす：`localStorage.setItem('shien-sim-app.tutorial-seen','1')`
- 釣り合いを測る：`node tools/balance.mjs full`（646通り・1分ほど）／`node tools/balance.mjs`（2371通り・2分半）
- 調整する数値は `app/src/data.js` の定数（`CALM_PER_MIN`・`STAMINA_COST_RATE`・`STAMINA_PER_MIN`・`COOL_*`・支援の `heal`/`cost`）
