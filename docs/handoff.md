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

## Antigravity（AGY）に出していた作業（2026-12-09 発行 → **同日 3本とも受け入れ済み**）

指示書はワークスペース直下の `.agent_flow/handoffs/`（このリポジトリの外）。

| ID | 中身 | 変えてよいファイル |
| --- | --- | --- |
| TASK-008 | できごとの本文を「子どもの様子＋セリフ」の1文（40字以内）に。かわりに `#talk` の文字を大きく（PC 22px・スマホ18px 目安）。前後の対照表を `.agent_flow/artifacts/TASK-008_text.md` に | `app/src/data.js`（できごとの `text:` だけ）・`app/style.css`（`#talk` だけ） |
| TASK-009 | 支援員が棒立ち → 机をまわる・のぞき込む・指さす・見わたす | `app/src/world.js` だけ |
| TASK-010 | 上の帯の時計を大きく（PC 40px・スマホ 28px 以上目安）。そのぶん帯の配置を組み替える。id は変えない | `app/style.css`・`app/index.html` の `<header id="topbar">` の中だけ |

**TASK-008 と TASK-010 はどちらも `style.css` をさわる。** 受け入れは1本ずつ（片方を受け入れてコミットしてから、もう片方を verify）。

**AGY が「終わった」と言ったら**（ワークスペース直下で）：

```
python .claude/agent-flow-kit/agent_flow.py verify TASK-008
python .claude/agent-flow-kit/agent_flow.py verify TASK-009
python .claude/agent-flow-kit/agent_flow.py verify TASK-010
```

合格したら目で見る：
- TASK-008 は**対照表の文面を検品する**。選択肢と意味が通るか、ことばで伝えにくい子にセリフを作っていないか、`{name}` や選択肢・数値が変わっていないか。その後 `spec-test` を回す
- TASK-009 はコマ撮りを見る
- TASK-010 は4サイズの前後の写真を見る。時計が一目で読めるか、3D の教室を隠しすぎていないか

よければ次のコマンドで受け入れて、コミットする。
```
board set TASK-00x VERIFIED
```

**文を短くしても釣り合いは変わらない**（数値は触らない約束）。念のため `node tools/balance.mjs full` を1回回す。

## Antigravity に出していた作業（TASK-011 → 2026-12-09 **受け入れ済み**）

受け入れ時のメモ：AGY の完了報告の書式（`status` と `verification_artifact`）だけクロコが直した。中身は AGY のまま。

| ID | 中身 | 変えてよいファイル |
| --- | --- | --- |
| TASK-011 | できごとのあいだは画面全体を対話にする。3D の教室は左上の小窓。左に驚いている先生（新しい顔 `face_teacher_surprised.png`）、右にその子の顔（2人のできごとは2人）。本文・選択肢の文字を大きく | `style.css`・`index.html`（`#dialogue` まわり）・`ui.js`・`main.js`（クラスの付け外し数行）・`world.js`（小窓の大きさ合わせだけ）。**`sim.js`・`data.js` は変えない** |

受け入れのときに見ること：
- 4サイズで選択肢が全部押せるか
- `ask`・`mins`・`res` の3段階と、離席・パニック・2人のできごとで崩れないか
- できごとが終わったら元の画面に戻るか
- スポットが正しい子の上に出るか
- 新しい顔が今の先生と同じ人物に見えるか
- `git diff` で `sim.js`・`data.js` が変わっていないか

## AGY に出している作業（2026-12-12 発行・**未着手**）

| ID | 中身 | 変えてよいファイル |
| --- | --- | --- |
| TASK-015 | 対応の結果（res の段階）で、子ごとの安心感・参加度の変化を下の空きに大きなバー＋数字（+9 など）で出す。先生の体力と時間も。2人のできごとは2人ぶん | `main.js`（`showChoiceResult` の見せ方だけ）・`ui.js`・`style.css`・`index.html`。**`sim.js`・`data.js` は変えない** |

## 2026-12-12：ランク S〜D（クロコが実装済み）と、AGY TASK-014（同日 **受け入れ済み**）

- 結果は**ランクだけ**（得点の数字は出さない。ユーザー指定）。安心感・参加度の**両方**が 70 以上 S／60 以上 A／50 以上 B／40 以上 C、それ以外と途中のゲームオーバーは D。表は `data.js` の `GRADES`、`sim.result().grade`
- balance（full・話しかける遊び方）：S 12%・A 53%・B 26%・C 7%・D 1%。話しかけないとほぼ D、最悪は全部 D
- チュートリアル ⑥ の文をランクの説明に書きかえた

| ID | 中身 | 変えてよいファイル |
| --- | --- | --- |
| TASK-014 | 結果画面は大きなランクの1文字＋一言＋「もう一度あそぶ」「くわしく見る」だけ。今の中身は「くわしく見る」の中へ。チュートリアルは各ページ 題＋1文＋図、箇条書きは「くわしく見る」の中 | `ui.js`（`showResult`）・`tutorial.js`・`style.css`・`index.html`。**`sim.js`・`data.js` は変えない** |

## Antigravity に出していた作業（2026-12-10 発行 → **同日 受け入れ済み**）

| ID | 中身 | 変えてよいファイル |
| --- | --- | --- |
| TASK-012 | できごとの選択肢の文字を今の約2倍に（縦持ち 32〜36px）。下の空きを使い切る、2行の折り返し可、収まらなければ選択肢の欄だけスクロール | `style.css` だけ |
| TASK-013 | 縦持ちの準備の画面で、支援カードを1枚ずつ大きく表示して左右スワイプ・タップで置く。PC と横持ちは今のマス目のまま | `style.css`・`ui.js`・`index.html`（`#cards` まわり） |

- **ユーザーのスマホは幅 601〜700px くらいで、CSS では「タブレット縦」に入る。** 受け入れは 640×1280 でも見る（ユーザーの画面の写しは `.agent_flow/artifacts/TASK-012_user_phone_event.jpg`・`TASK-013_user_phone_prep.png`）
- 2本とも `style.css` をさわる。012 → 013 の順。受け入れも1本ずつ
- 受け入れのあと、push の前に `python tools/stamp-version.py`

## 2026-12-09 の最後に直したこと

- 交流学級に行っている子は、子どもの一覧の札も出さない（3D の体はもともと消えていた）。`app/src/ui.js`

## 残っていること（優先順の目安）

2. 人が遊んでの手ごたえ確認。シール・絵カードスケジュールは平均でまだ少し弱い（devlog §5）
3. 体育館（5たいいく）で、パニックの選択肢「クールダウンで終わりまで」が出てしまう件をどうするか決める
4. チュートリアルを短くする
5. TASK-007 の軽い所見②：スマホ縦の準備画面で、子のプロフィールの下が続くと気づきにくい
6. 実機でのフォーカスの引き戻し確認（devlog §8）
7. 計画の段5「仕上げ」

## push の状態

2026-12-09 の作業はすべて push 済み（8c7b089）。正式版のタブの名前は「正式版・開発中」、体験版は「たたき台」のまま。

## 約束ごと（必ず守る）

- **`app/` を変えて push する前に `python tools/stamp-version.py` を走らせる**（ファイルの読み込みに版の印を付け直す。忘れると、push 直後のスマホで新旧のファイルが混ざって画面が崩れることがある。2026-12-09 に起きた）。`python tools/stamp-version.py check` で確かめられる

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
