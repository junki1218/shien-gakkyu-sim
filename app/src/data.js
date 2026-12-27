// 支援学級シミュレーション：データ定義
// 名前・エピソードはすべて架空。特定の児童をモデルにしていない。

// ===== 流れ（1日ぶん：8:20の登校から帰りの会のおわりまで＝370分。休み時間は入れない）=====
export const DAY_MINUTES = 370;
export const START_HOUR = 8, START_MIN = 20;

// cut: 時間が切り替わったときのカットインに添える一言。その時間に何がつらくなるかを書く
// kind: arrive / kai / study は sim.js の drift が時間ならではの負担を見ている。
//       craft / lunch / pe / kaeri はまだ負担を決めていない（共通の下がりと支援の heal だけ）
export const TIMETABLE = [
  { from:  0, to: 20, label: 'とうこう',     kind: 'arrive', cut: '玄関と廊下が混み合う時間' },
  { from: 20, to: 40, label: '朝の会',       kind: 'kai',    cut: '予定と変更が伝えられる時間' },
  { from: 40, to: 85, label: '1 こくご',     kind: 'study',  cut: '席について、課題に向かう時間' },
  { from: 85, to:130, label: '2 さんすう',   kind: 'study',  cut: '数と文章題に、じっくり向かう時間' },
  { from:130, to:175, label: '3 ずこう',     kind: 'craft',  cut: '道具と材料を広げて、手を動かす時間' },
  { from:175, to:220, label: '4 ずこう',     kind: 'craft',  cut: '作りつづける。終わりの見通しが要る時間' },
  { from:220, to:265, label: 'きゅうしょく', kind: 'lunch',  cut: 'ひと息つける時間。ただ、においと好ききらいはある' },
  { from:265, to:310, label: '5 たいいく',   kind: 'pe',     cut: '体を動かす。ルールと順番がある時間' },
  { from:310, to:355, label: '6 こくご',     kind: 'study',  cut: '午後の疲れのなかで、課題に向かう時間' },
  { from:355, to:370, label: '帰りの会',     kind: 'kaeri',  cut: '1日をふりかえり、明日の予定を聞く時間' },
];

// 顔アイコンに生成画像を使うかどうか。
// docs\画像生成指示書_顔アイコン.md のとおりに game/assets/faces/ へ画像を置いたら true にする。
// false のあいだはコードで描いた簡易な顔を使う（画像を取りに行かないので404も出ない）。
// 2026-12-07：7人ぶんの画像を置いたので true にした。
export const FACES_READY = true;
// 「こまっている」顔があるのはこの人たちだけ（無い人は、ふつうの顔のまま出す）
export const FACES_WORRIED = ['haruto', 'yui', 'kei', 'sou', 'mei', 'rin', 'teacher'];

// 支援カードの絵（assets/cards/card_{id}.png）を読みに行くかどうか。FACES_READY と同じ考え方。
// false のあいだは名前の頭文字の丸で代わりに描く（取りに行かないので404も出ない）。
// true にしても、無い絵は1回だけ取りに行って、あとは頭文字の丸のまま（何度も取りに行かない）。
export const CARDS_READY = true;

// 大ごま：離席・ふさぎ込み・パニックの瞬間に、教室の上へ約2秒だけ大きく出す絵（文字は絵に入っている）。
// ゲームオーバーの絵は結果画面に出す。元の絵は docs/images/oogoma/、ゲームが読むのは game/assets/oogoma/。
// どの子が崩れても同じ絵を使う（絵の子は、ソウ・メイ・リンに似せてある）。絵の下に、その子の名前を添える。
export const OOGOMA = {
  away:     'assets/oogoma/away.png',      // 離席
  withdraw: 'assets/oogoma/withdraw.png',  // ふさぎ込み
  panic:    'assets/oogoma/panic.png',     // パニック
  over:     'assets/oogoma/over.png',      // ゲームオーバー（先生）
};

// ===== 担任（プレイヤー）=====
export const TEACHER = { id:'teacher', name:'担任（あなた）',
  look:{ skin:'#F2C9A0', hair:'#2E2A28', style:'bob', shirt:'#4C7A93', glasses:true } };

// ===== 子ども6人 =====
// traits: sound=音に弱い / crowd=人の動きや気配に弱い / change=急な変更が苦手
//         difficult=課題の難しさで折れやすい / transition=活動の切り替えが苦手 / wait=待つことが苦手
//         express=ことばで伝えにくい / sensory=疲れやすい・やわらかいものにふれて落ち着く
//         rule=約束・順番 / motivation=がんばりが目に見えにくい / read=字の多いページが読みにくい
//         表示名は TRAIT_LABEL。どの支援が効くかは SUPPORTS の tags（docs/scenario/design.md §1）
// hard:   安心感が BREAK_LINE を切ったときの崩れ方。away=離席（まわりに広がる）/ withdraw=ふさぎ込み（本人だけ）
export const KIDS = [
  {
    id:'haruto', name:'ハルト', seat:[3.3,3.0],
    look:{ skin:'#F2C9A0', hair:'#3B2A20', style:'short', shirt:'#4E8FD0' },
    calm:74, engage:70, traits:['change','rule'], hard:'away',
    profile:{
      suki:'電車と地図。駅の名前をたくさん覚えている',
      nigate:'急な予定の変更。「あとでね」が分からない。順番を抜かされること',
      ochitsuku:'好きな本を見る。見通しを文字で見せると落ち着く',
      tsutae:'ことばで言える。ただし怒ると早口になる',
    },
  },
  {
    id:'yui', name:'ユイ', seat:[5.1,3.0],
    look:{ skin:'#F7D5B5', hair:'#4A3328', style:'twin', shirt:'#E88FA8' },
    calm:70, engage:66, traits:['sound','crowd','express'], hard:'withdraw',
    profile:{
      suki:'絵をかくこと。細かい線をていねいにかく',
      nigate:'大きな声。人がたくさん動いている場面',
      ochitsuku:'静かなところで、ひとりで手を動かす',
      tsutae:'小さな声で言う。聞き取りづらいことがある。人の前では言えないことも、先生にだけなら見せられる',
    },
  },
  {
    id:'kei', name:'ケイ', seat:[6.9,3.0],
    look:{ skin:'#EFC79C', hair:'#2E2420', style:'bob', shirt:'#8CC084' },
    calm:72, engage:56, traits:['difficult','read'], hard:'withdraw',
    profile:{
      suki:'ブロック。手を動かす作業は長く続く。好きなキャラクターは「ブロックロボの カクタロウ」',
      nigate:'長い文の問題。字をたくさん書くこと。字がぎっしりのページ',
      ochitsuku:'量を減らしてもらう。終わりが見えると動ける',
      tsutae:'困ると手が止まる。自分からは言わない',
    },
  },
  {
    id:'sou', name:'ソウ', seat:[3.3,5.0],
    look:{ skin:'#F3CBA4', hair:'#1F1A17', style:'spike', shirt:'#F2A541' },
    calm:62, engage:68, traits:['sound','wait'], hard:'away',
    profile:{
      suki:'数字。時計やカレンダーをよく見ている',
      nigate:'大きな音。とくに予告なしのチャイムと校内放送。時間どおりに始まらない・終わらないこと。給食のにおいの強いおかず',
      ochitsuku:'耳をふさぐ。静かな場所に移って数を数える。鳴る時刻が分かっている音は、まだ平気',
      tsutae:'声が大きくなる。「うるさい」と言う',
    },
  },
  {
    id:'mei', name:'メイ', seat:[5.1,5.0],
    look:{ skin:'#F8D9BE', hair:'#5A3A2A', style:'long', shirt:'#C9A0DC' },
    calm:58, engage:54, traits:['sound','crowd','express','sensory'], hard:'withdraw',
    profile:{
      suki:'動物。とくに犬の写真を見ること',
      nigate:'音や人の動きが重なること。にぎやかな時間',
      ochitsuku:'暗くて静かな場所で、少し横になって休む。お気に入りのやわらかい布を自分でさわる。人にさわられるのは苦手',
      tsutae:'顔をふせる。声は出さない',
    },
  },
  {
    id:'rin', name:'リン', seat:[6.9,5.0],
    look:{ skin:'#EEC49B', hair:'#6B4423', style:'pony', shirt:'#5FAE6E' },
    calm:66, engage:62, traits:['transition','change','wait','motivation'], hard:'away',
    profile:{
      suki:'体を動かすこと。走るのが速い。好きなキャラクターは「つむじかぜの ビュンタ」',
      nigate:'見通しがないこと。待つ時間',
      ochitsuku:'次の予定を自分の目で見て確かめる。ビュンタのシールが3まいたまると、体を動かす時間になる',
      tsutae:'歩きまわる。部屋から出ようとする',
    },
  },
];

// 苦手の表示名（カードの小さな札・くわしい説明で使う）。docs/scenario/design.md §1 の表示名
export const TRAIT_LABEL = {
  change:'予定の変更', transition:'切り替え', sound:'音', crowd:'人の動き', difficult:'課題の難しさ',
  wait:'待つこと', express:'ことばで伝えにくい', sensory:'疲れやすい・やわらかいものにふれて落ち着く',
  rule:'約束・順番', motivation:'がんばりが目に見えにくい', read:'字の多いページの読みにくさ',
};

// ===== 支援カード（準備フェーズ・12種で合計19ポイント分／予算 PREP_POINTS）=====
// tags: その支援が効く「苦手」。子どもの traits と重なった子に効く
// heal: 置いてあるだけで、合った子の安心感を1分あたりこれだけ戻す。（段4で1日370分に合わせて半分に。schedule・sticker・timer はほかより少し強め。数字は tools/balance.mjs で決めた）
//       先に備えておけば、声をかけ続けなくても持ちこたえられる——という設計の中心。
// harm: 置いてあると、逆につらくなる子（1分に HARM_PER_MIN 下がる）。同じ苦手でも子によって違う
// img:  カードの絵（assets/cards/）。short: カードに出す短い説明。desc: くわしく見たときの全文
// spot: 3D教室の置き場所。新しい6種の cost・heal・spot は仮の値（釣り合いは plan-v1 段4 で決める）
// where: 使える時間。any＝どこでも（体育館にも持っていける版）／class＝教室にいる時間だけ（5 たいいく は使えない）／
//        study＝教室の学習の時間だけ（1こくご〜4ずこう・6こくご）。台本ではないできごと（見に行く・離席など）は、
//        いま使えない支援の手を出さない（台本のできごとは、書いた人が時間割に合わせてある）
export const SUPPORTS = [
  { id:'schedule', name:'絵カードスケジュール', cost:2, tags:['change','transition'], heal:0.13, spot:[1.3,1.0], where:'any',
    img:'card_schedule.png', short:'次の予定が絵で見える',
    desc:'1日の流れを絵で貼る。次に何があるか自分で確かめられる。持ち歩き版もある' },
  { id:'earmuff', name:'イヤーマフ', cost:1, tags:['sound'], heal:0.0575, spot:[2.2,3.0], where:'any',
    img:'card_earmuff.png', short:'苦手な音を自分で遮る',
    desc:'机のそばに置く。苦手な音を自分で遮れる' },
  { id:'cooldown', name:'クールダウンスペース', cost:2, tags:['sound','crowd'], heal:0.0425, spot:[8.6,4.9], where:'class',
    img:'card_cooldown.png', short:'つらいときに休める場所',
    desc:'仕切りとクッションの休憩場所。3人まで入れる。つらくなったら自分で避難できる' },
  { id:'timer', name:'タイマー', cost:1, tags:['transition'], heal:0.08, spot:[2.3,6.4], harm:['mei'], where:'class',
    img:'card_timer.png', short:'終わりを音で知らせる',
    desc:'決めた時刻になると、音で終わりを知らせる。終わりが分かると切り替えやすい' },
  { id:'seat', name:'座席の変更', cost:1, tags:['crowd','sound'], heal:0.0575, spot:[8.5,3.0], where:'class',
    img:'card_seat.png', short:'刺激の少ない席に移す',
    desc:'刺激の少ない位置へ移す。人の動きが目に入りにくくなる' },
  { id:'taskbox', name:'個別課題ボックス', cost:1, tags:['difficult'], heal:0.065, spot:[1.5,2.2], where:'study',
    img:'card_taskbox.png', short:'その子に合う量の課題',
    desc:'その子の量と難しさに合わせた課題を用意しておく' },
  { id:'timetimer', name:'タイムタイマー', cost:2, tags:['transition','wait'], heal:0.065, spot:[2.0,4.3], where:'class',
    img:'card_timetimer.png', short:'残り時間が色の面で見える',
    desc:'時間の残りが、色の面で見えるタイマー。あとどれくらいかが目で分かると、待つことや切り替えに見通しが持てる' },
  { id:'blanket', name:'ふわふわの毛布', cost:1, tags:['sensory'], heal:0.0575, spot:[8.7,6.45], where:'class',
    img:'card_blanket.png', short:'ふれると落ち着く',
    desc:'やわらかい小さな毛布。手の届くところに置いておき、使うかどうかは本人にまかせる' },
  { id:'piccard', name:'絵カード', cost:2, tags:['express'], heal:0.065, spot:[1.5,6.4], where:'any',
    img:'card_piccard.png', short:'指さしで気持ちを伝える',
    desc:'やすみたい・てつだって・いや などを、指さしで伝えるカード。先生が首から下げる持ち歩き版もある。1日の流れを貼る絵カードスケジュールとは別のもの' },
  { id:'sticker', name:'好きなキャラクターのシール', cost:1, tags:['motivation'], heal:0.11, spot:[6.0,1.3], where:'class',
    img:'card_sticker.png', short:'がんばりが目に見える',
    desc:'子どもごとの好きなキャラクターのシール。朝に本人と決めた「ここまでやったら1まい」の台紙' },
  { id:'promise', name:'約束カード', cost:1, tags:['rule'], heal:0.065, spot:[2.9,1.4], where:'any',
    img:'card_promise.png', short:'決まりと順番を確かめる',
    desc:'クラスの約束（3つ）を絵と短い文で貼ったカード。持ち歩き版もある。朝にみんなで確かめておき、困ったときに一緒に見直す' },
  { id:'bigbook', name:'拡大教科書', cost:1, tags:['read'], heal:0.065, spot:[7.2,6.6], where:'study',
    img:'card_bigbook.png', short:'字が大きく、行の間が広い',
    desc:'字を大きく、行の間を広げた教科書（年度はじめに用意しておいたもの）。字の多いページでも、どこを読むか追いやすい' },
];
export const PREP_POINTS = 8;

// ===== 保護者から申請のあった合理的配慮（2026-12-25 ユーザー指定）=====
// 支援カードのうち、準備のときに「申請」の札が付くもの。合う・合わないとは別の選ぶ理由になる。
// 前提：3つとも、申し出のあとに本人・保護者と話し合い、必要だと確かめて、用意すると決めたもの（2026-12-28。申し出どおりに出すのが決まり、と読めないように）
// 用意しないまま1日を終えると、ランクを決めるときに 1つにつき REQUEST_LOSS 点を、安心感・参加度の両方から引く
// （1日の途中の数値は変えない）。id＝支援カード／who＝申請のあった子／text＝申請のことば（ⓘ で出る）。
// どれも3つで4pt。3つとも置いた日と置かなかった日で、減点の前の点がほぼ同じになる組にしてある（得だから選ぶ、にならないように）
export const REQUESTS = [
  { id:'schedule', who:'haruto', text:'急に予定が変わると、気持ちが追いつきません。その日の流れと変わったところを、見える所に出してください。' },
  { id:'earmuff',  who:'sou',    text:'大きな音が、とてもつらいようです。家で使っているイヤーマフを、学校でも使わせてください。' },
  { id:'bigbook',  who:'kei',    text:'字がつまったページは、読むだけで疲れてしまいます。字の大きい教科書を使わせてください。' },
];
export const REQUEST_LOSS = 10;   // ランクの線（GRADES）が10点きざみなので、1つにつき およそランク1つぶん。5 だと保育園で1つ抜けても結果が変わらなかった

// ===== 交流学級（plan-v1 §4-2 の5b、指示書 I-03）=====
// その子は from〜to の分、教室にいない（できごとも起きず、安心感・参加度も止まる。席は空く）。
// after：そのできごとを閉じた時点（選んだ手に leave:n があれば n 分後）から出る。そのできごとが出なかった回は from から。
// 崩れている最中（離席・クールダウン中など）は、落ち着いてから出る。
export const KOURYU_MIN_LEFT = 3;   // 窓の残りがこれより短ければ出ていかない（落ち着くのを待っていた子が、0.1分だけ出て戻るのを防ぐ）
export const KOURYU = [
  { who:'haruto', from: 95, to:125 },
  { who:'yui',    from:315, to:350, after:'N16' },
];

// ===== イベントの台本ぜんぶ（正式版 28件。1日に出すのは、うしろの TODAY に書いた14件だけ。docs/scenario/design.md §4、台本 drafts/A_r2.md・B_r2.md）=====
// E2・E5 は お試し版のまま。ほかは台本から流し込んだ（数値は docs/scenario/feed-rules.md の表から機械的に。仮の値）
// star:  困りごとではない場面（★）。いまは印だけ
// id:    できごとの番号（docs/scenario/design.md §4 の E1・N1…）。出したかどうかはこれで区別する（同じ時刻の2件も両方出る）
// requires: その支援を置いていない回は、このできごとを出さない（出したことにする。N17）
// who:   交流学級に行っている子のできごとは出さない（出したことにする）
// kind:  prevent = 準備した支援を使う / onsite = その場の工夫 / bad = 考えるきっかけ用の不適切な対応
// needs: その選択肢が前提にしている支援ID（置いていなければ、選択肢には出るが押せない）。
//        ただし bad で needs 付き（置いてあるが使い方がよくない手）は、置いていない回には出さず、「あれば選べた」にも数えない
// st:    先生の体力の減り。こまかく個別に動くほど大きい
// min:   その対応にかかる時間（分）。時計がその分だけ進む
// cool:  true なら、クールダウンスペースへ送る（何分いてもらうかは、選んだあとに決める）
export const ALL_EVENTS = [
  {
    id:'E1', at:5, who:'rin', title:'教室に入らず廊下を走る',
    text:'{name}さん、ランドセルのまま廊下を走っている。「きょう、たいいく？」',
    choices:[
      { needs:'schedule', kind:'prevent', st:3,
        text:'スケジュールの前まで一緒に行き、今日の順番を指でたどる',
        eff:{calm:16,engage:6}, cls:{calm:1,engage:1},
        res:'{name}さんは絵カードを上から順に指でたどり、「たいいく、きゅうしょくの つぎ」と言って荷物を片づけに行った。' },
      { needs:'timer', kind:'prevent', st:3,
        text:'タイマーを2分に合わせて渡し、「なるまでに ランドセルを かたづける」と決める',
        eff:{calm:9,engage:3}, cls:{calm:0,engage:0},
        res:'{name}さんは「はやい！」と言いながら荷物を片づけ、鳴る前に席についた。ただ、体育があるかどうかは、まだ気にしている。' },
      { needs:null, kind:'onsite', st:7, min:3,
        text:'廊下で追いつき、今日の予定を口で説明する',
        eff:{calm:9,engage:3}, cls:{calm:0,engage:0},
        res:'3分ほど話して教室に入ったが、そのあいだ他の子の登校を見られなかった。' },
      { needs:null, kind:'bad', st:6,
        text:'「走らない。先に片づけなさい」と止める',
        eff:{calm:-12,engage:-3}, cls:{calm:0,engage:0},
        res:'{name}さんは立ち止まったが、そのまま廊下にしゃがみこんでしまった。' },
      { needs:null, kind:'onsite', st:5,
        text:'黒板に今日の流れを大きく書き、入ってきた子から読めるようにする',
        eff:{calm:9,engage:6}, cls:{calm:2,engage:1},
        res:'{name}さんは黒板を見て「たいいく、ある」と言い、自分で席についた。ハルトさんも「1じかんめ、こくご」と確かめていた。' },
    ],
  },
  {
    id:'E2', at: 13, who:'mei', title:'くつ箱の前で動けない',
    text:'混み合うくつ箱の前で、メイさんが上ばきを持ち 顔をふせている。',
    choices:[
      { needs:'cooldown', kind:'prevent', st:3, cool:true,
        text:'クールダウンスペースで待ってから、空いたころへ行ってもらう',
        eff:{calm:13,engage:6}, cls:{calm:1,engage:0},
        res:'仕切りの中で人がはけるのを待ち、メイさんは自分で上ばきをはいて教室に入った。\n{min}分たったら、自分で出てくる。' },
      { needs:'seat', kind:'prevent', st:4, text:'先に教室へ入り、変えておいた静かな席で荷物を片づけてもらう',
        eff:{calm:11,engage:8}, cls:{calm:1,engage:1},
        res:'人の流れから外れると、メイさんは落ち着いて自分で支度を始めた。' },
      { needs:null, kind:'bad', st:6, text:'「みんな待ってるよ、早く入ろう」と背中に手をそえる',
        eff:{calm:-12,engage:-6}, cls:{calm:-2,engage:-1},
        res:'メイさんはさらに顔をふせ、その場から動かなくなった。急かされたことと、さわられたことが重なった。' },
      { needs:null, kind:'onsite', st:8, min:4, text:'そばに立って、人が減るまで一緒に待つ',
        eff:{calm:9,engage:3}, cls:{calm:0,engage:0},
        res:'4分ほどで入れた。ただしその間、教室にいる子たちを見られなかった。' },
    ],
  },
  {
    id:'E3', at:24, who:'haruto', title:'予定の変更を聞いて固まる',
    text:'図工が教室に変わり、{name}さんが早口に。「ずこうしつ、きょう いく！」',
    choices:[
      { needs:'schedule', kind:'prevent', st:3,
        text:'スケジュールのカードを一緒に貼り替え、変わったことを目で見せる',
        eff:{calm:16,engage:6}, cls:{calm:1,engage:1},
        res:'{name}さんは貼り替えを自分の目で見て、「ずこうは、きょうしつ」と言い直した。' },
      { needs:null, kind:'onsite', st:5,
        text:'「いつなら図工室に行けるか」をその場で紙に書いて渡す',
        eff:{calm:9,engage:6}, cls:{calm:0,engage:0},
        res:'次に行ける日が分かると落ち着いた。見通しが文字で残ると強い。' },
      { needs:null, kind:'bad', st:6,
        text:'「今日は仕方ないよ。がまんしよう」と伝える',
        eff:{calm:-12,engage:-3}, cls:{calm:0,engage:0},
        res:'{name}さんは声を大きくして同じことをくり返した。理由より先に、変わったこと自体がつらかった。' },
      { needs:null, kind:'onsite', st:7, min:3,
        text:'朝の会を止めて、{name}さんの話を最後まで聞く',
        eff:{calm:9,engage:0}, cls:{calm:-1,engage:-1},
        res:'3分かけて落ち着いたが、朝の会が押して、ほかの子が待つことになった。' },
    ],
  },
  {
    id:'E4', at:33, who:'yui', title:'みんなの前で話せない',
    text:'朝の会の当番、{name}さんは前に出て下を向いたまま黙っている。',
    choices:[
      { needs:'piccard', kind:'prevent', st:3,
        text:'絵カードをそっと見せ、「せきから いう／せんせいが よむ／あとで いう」を先生にだけ指さしてもらう',
        eff:{calm:16,engage:6}, cls:{calm:0,engage:0},
        res:'{name}さんは先生のほうだけを見て、「せきから いう」を指さした。だれにも聞かれずに選べると、そのあと小さな声で言えた。' },
      { needs:null, kind:'onsite', st:5,
        text:'「席から言う？ 先生が代わりに読む？」と選べるようにする',
        eff:{calm:9,engage:3}, cls:{calm:0,engage:0},
        res:'{name}さんは席から小さな声で言った。言い方を選べると、自分で決められる。' },
      { needs:'cooldown', kind:'prevent', st:3, cool:true,
        text:'クールダウンスペースで休んでから、やるかどうか決めてもらう',
        eff:{calm:9,engage:3}, cls:{calm:0,engage:0},
        res:'仕切りの中でひと息つき、{name}さんは「やる」と小さく言った。\n{min}分たったら、自分で出てくる。' },
      { needs:null, kind:'bad', st:6,
        text:'「だいじょうぶ、みんな聞いてるよ」とはげます',
        eff:{calm:-12,engage:-3}, cls:{calm:0,engage:0},
        res:'{name}さんは固まったまま動けなくなった。「みんなが聞いている」ことが、いちばんつらかった。' },
      { needs:null, kind:'onsite', st:5,
        text:'{name}さんの横に立ち、一緒に声を合わせて読む',
        eff:{calm:9,engage:6}, cls:{calm:0,engage:0},
        res:'小さな声だったが最後まで言えた。ひとりでやらせない形にすると動ける。' },
    ],
  },
  {
    id:'E5', at: 52, who:'sou', title:'予告なしのチャイムが鳴る',
    text:'1時間目のチャイムに、ソウさんが耳をふさいで立ち上がる。「うるさい！」',
    choices:[
      { needs:'earmuff', kind:'prevent', st:3, text:'「イヤーマフ、使う？」と静かに差し出す',
        eff:{calm:15,engage:8}, cls:{calm:2,engage:1},
        res:'ソウさんは自分でイヤーマフをつけ、席に座り直した。放送が終わると自分で外した。' },
      { needs:'cooldown', kind:'prevent', st:3, cool:true,
        text:'クールダウンスペースで休んでもらう',
        eff:{calm:13,engage:4}, cls:{calm:2,engage:0},
        res:'仕切りの中で、ソウさんは息を数えて過ごしている。\n{min}分たったら、自分で出てくる。' },
      { needs:null, kind:'bad', st:6, text:'「座りなさい」とはっきり声をかける',
        eff:{calm:-14,engage:-8}, cls:{calm:-4,engage:-3},
        res:'ソウさんはいすを押して、さらに大きな声を出した。苦手な音に、大きな声が重なった。' },
      { needs:null, kind:'onsite', st:4, min:2, text:'少し離れて見守り、放送が終わるのを待つ',
        eff:{calm:4,engage:-2}, cls:{calm:0,engage:-1},
        res:'2分で自分から座った。ただしその間、クラス全体が落ち着かなかった。' },
    ],
  },
  {
    id:'E6', at:70, who:'kei', title:'プリントの前で手が止まる',
    text:'教科書の読み取りプリント1問目で、{name}さんの手が5分ほど止まっている。',
    choices:[
      { needs:'taskbox', kind:'prevent', st:3,
        text:'個別課題ボックスから、量を減らしたプリントに替える',
        eff:{calm:9,engage:10}, cls:{calm:0,engage:0},
        res:'「これなら、できる」と言って書き始めた。終わりが見えると手が動く子だった。' },
      { needs:'bigbook', kind:'prevent', st:3,
        text:'拡大教科書の同じページを開いて、プリントの横に置く',
        eff:{calm:9,engage:6}, cls:{calm:0,engage:0},
        res:'行の間が広いページだと、{name}さんは答えの書いてある行を指でおさえ、書き写しはじめた。字の多さで止まっていたところもあった。' },
      { needs:null, kind:'onsite', st:5,
        text:'今やる1問だけを指で囲んで示す',
        eff:{calm:5,engage:6}, cls:{calm:0,engage:0},
        res:'囲んだ1問は書けた。ただし次の問題でまた止まり、そのたびに声をかける必要があった。' },
      { needs:null, kind:'bad', st:6,
        text:'「がんばって、あと5問だよ」とはげます',
        eff:{calm:-8,engage:-3}, cls:{calm:0,engage:0},
        res:'{name}さんは鉛筆を置き、プリントを裏返した。残りの多さが見えたことがつらかったようだ。' },
      { needs:null, kind:'onsite', st:7, min:5,
        text:'隣に座り、答えを口で言ってもらって代わりに書く',
        eff:{calm:9,engage:6}, cls:{calm:0,engage:0},
        res:'5分つきっきりで進み、書く負担が理由だと分かった。ねらいは読み取りなので、代筆でよい。字を書く練習の時間なら、別の手だてがいる。そのあいだに、リンさんのいすが鳴りはじめていた。' },
    ],
  },
  {
    id:'N1', at:90, who:'haruto', title:'お迎えが5分おくれる',
    text:'交流のお迎えが5分おくれ、{name}さんが時計を見る。「9じ50ぷんに いく」',
    choices:[
      { needs:'schedule', kind:'prevent', st:3,
        text:'スケジュールの「こうりゅう」のカードに、「9:55」と書いた付せんを貼る',
        eff:{calm:16,engage:6}, cls:{calm:0,engage:0},
        res:'書き変わった時刻を見て、{name}さんは「9じ55ふん」と言い直し、算数の教科書を開いた。' },
      { needs:'timetimer', kind:'prevent', st:3,
        text:'タイムタイマーを5分に合わせ、「赤が消えたら お迎えが来る」と見せる',
        eff:{calm:16,engage:3}, cls:{calm:0,engage:0},
        res:'{name}さんはタイマーを机のはしに置いたまま算数の教科書を開き、ときどき目をやって待った。お迎え係の子が来ると、自分から立ち上がった。' },
      { needs:null, kind:'onsite', st:5,
        text:'「おむかえは 9じ55ふん」と紙に書いて、机に置く',
        eff:{calm:9,engage:0}, cls:{calm:0,engage:0},
        res:'文字で見ると落ち着いた。{name}さんは紙を何度か読み直していた。' },
      { needs:null, kind:'onsite', st:7, min:5,
        text:'となりに立って、お迎えが来るまで一緒に5分待つ',
        eff:{calm:9,engage:0}, cls:{calm:-1,engage:-1},
        res:'お迎えが来るとすぐに出て行けた。ただ、その5分、ほかの子の算数は見られなかった。' },
      { needs:null, kind:'bad', st:6,
        text:'「すぐ来るから、座って待っていようね」と声をかける',
        eff:{calm:-8,engage:-3}, cls:{calm:0,engage:0},
        res:'「すぐ」が何分なのか分からず、{name}さんは何度もドアのほうを見た。教科書は開かれないままだった。' },
    ],
  },
  {
    id:'N2', at:98, who:'kei', title:'字がぎっしりの文章題',
    text:'算数の文章題、{name}さんが指で行をなぞっては最初に戻っている。',
    choices:[
      { needs:'bigbook', kind:'prevent', st:3,
        text:'拡大教科書の同じページを開いて渡す',
        eff:{calm:9,engage:10}, cls:{calm:0,engage:0},
        res:'行の間が広いページだと、指が迷わなくなった。{name}さんは1問目の式を自分で書いた。' },
      { needs:'taskbox', kind:'prevent', st:3,
        text:'個別課題ボックスから、1問ずつ切り分けた文章題カードを出す',
        eff:{calm:9,engage:10}, cls:{calm:0,engage:0},
        res:'1枚に1問だけだと、{name}さんは「これは たしざん」と自分で読み取れた。' },
      { needs:null, kind:'onsite', st:5,
        text:'厚紙に細い窓を切り、読む行だけが見えるように当てる',
        eff:{calm:5,engage:6}, cls:{calm:0,engage:0},
        res:'窓から見える1行ずつなら読めた。ただし行を変えるたびに、紙をずらすのを手伝う必要があった。' },
      { needs:null, kind:'onsite', st:7, min:4,
        text:'となりで、問題を1行ずつ読み上げる',
        eff:{calm:9,engage:6}, cls:{calm:0,engage:0},
        res:'4分で2問進んだ。聞けば分かる子だと分かったが、そのあいだ、ソウさんが「せんせい、これ」と2回呼んでいた。' },
      { needs:null, kind:'bad', st:6,
        text:'「ゆっくり読めば分かるよ。もう1回読んでごらん」とはげます',
        eff:{calm:-8,engage:-3}, cls:{calm:0,engage:0},
        res:'{name}さんはまた最初の行に戻り、同じところで止まった。読み直しても、ページの字の多さは変わらない。' },
    ],
  },
  {
    id:'N3', at:112, who:'rin', title:'早く終わって、待つ時間',
    text:'{name}さん、計算プリントを終えて いすをガタガタ。「まだー？」',
    choices:[
      { needs:'taskbox', kind:'prevent', st:3,
        text:'個別課題ボックスの「おわったら やること」の箱を指さす',
        eff:{calm:9,engage:10}, cls:{calm:0,engage:0},
        res:'{name}さんは箱から点つなぎのプリントを出して、自分で始めた。やることがあれば、待つ時間にならない。' },
      { needs:'timetimer', kind:'prevent', st:3,
        text:'タイムタイマーを見せて、「赤が消えたら みんなで まるつけ」と伝える',
        eff:{calm:16,engage:3}, cls:{calm:0,engage:0},
        res:'のこりが目で見えると、{name}さんはいすをゆらすのをやめ、ときどき赤い面を指でさして確かめていた。' },
      { needs:null, kind:'onsite', st:5,
        text:'赤えんぴつを渡し、自分で丸をつけてもらう',
        eff:{calm:5,engage:6}, cls:{calm:0,engage:0},
        res:'自分で丸をつけ、まちがいを1つ見つけて直した。ただ、それが終わると、また待つ時間になった。' },
      { needs:null, kind:'onsite', st:7, min:3,
        text:'となりで、次の計算を口で出し合う',
        eff:{calm:9,engage:6}, cls:{calm:-1,engage:-1},
        res:'3分、問題を出し合って過ごせた。そのあいだ、まだ解いているほかの子の質問に答えられなかった。' },
      { needs:null, kind:'bad', st:6,
        text:'「終わった人は、静かに待っていてね」と伝える',
        eff:{calm:-8,engage:-3}, cls:{calm:0,engage:0},
        res:'{name}さんは座っていようとしたが、すぐにいすが鳴りはじめた。何をして待つのかが、分からなかった。' },
    ],
  },
  {
    id:'N22', at:120, who:'kei', star:true, title:'「シールで かぞえたい」',
    text:'{name}さんがプリントを持って小声で言う。「できたの、シールで かぞえたい」',
    choices:[
      { needs:'sticker', kind:'prevent', st:3,
        text:'カクタロウのシールと白い台紙を出し、「1もん できたら 1まい」を{name}さんと決める',
        eff:{calm:9,engage:10}, cls:{calm:0,engage:0},
        res:'{name}さんは台紙に自分で線を引いて、「ここまで」と区切りを書いた。数が目に見えると、次の問題に向かう手が速くなった。' },
      { needs:null, kind:'onsite', st:5,
        text:'プリントのはしに、できた数だけ ○ をかいていく形を、いっしょに決める',
        eff:{calm:9,engage:6}, cls:{calm:0,engage:0},
        res:'シールがなくても、○が並ぶと「あと 2こ」と自分で数えた。数え方を自分で決めたのが、うれしそうだった。' },
      { needs:null, kind:'onsite', st:5,
        text:'「どうして シールで かぞえたいの？」と、わけを聞いてみる',
        eff:{calm:5,engage:3}, cls:{calm:0,engage:0},
        res:'「どこまで やったか、わかるから」と答えた。{name}さんにとってシールは、ごほうびより目じるしだった。' },
      { needs:null, kind:'onsite', st:7, min:3,
        text:'画用紙で、{name}さんといっしょにマス目の台紙を作る',
        eff:{calm:9,engage:6}, cls:{calm:0,engage:0},
        res:'3分かけて、{name}さんの台紙ができた。そのあいだにリンさんが席を立って、窓のほうへ歩きはじめていたが、台紙は次の時間も使える。' },
      { needs:null, kind:'bad', st:6,
        text:'「シールが なくても、{name}さんなら できるよ」と返す',
        eff:{calm:-8,engage:-3}, cls:{calm:0,engage:0},
        res:'{name}さんは黙って席に戻った。自分で考えた工夫を、はじめて言いに来たところだった。' },
    ],
  },
  {
    id:'N4', at:126, who:'haruto', title:'交流学級から、怒って戻る',
    text:'交流学級から戻った{name}さんが早口でくり返す。「じゅんばん、ぬかされた」',
    choices:[
      { needs:'promise', kind:'prevent', st:3,
        text:'約束カードを一緒に見て、「いやなこと・こまったことは せんせいに いう」が、いまできていると伝える',
        eff:{calm:16,engage:6}, cls:{calm:0,engage:0},
        res:'カードの文を指でたどり、{name}さんは「いま、いってる」と言った。声が少しずつゆっくりになった。' },
      { needs:null, kind:'onsite', st:5,
        text:'「ぬかされて、いやだったんだね」と言ってから、「じゅんばんの ことは、12じ（きゅうしょくの まえ）に きくね」と紙に書いて渡す',
        eff:{calm:9,engage:6}, cls:{calm:0,engage:0},
        res:'気持ちを言いあてられ、いつ聞いてもらえるかが紙で分かると、{name}さんは席についた。そして「きょうは ぼく、2ばんに はっぴょうした」と付け足した。' },
      { needs:null, kind:'onsite', st:5,
        text:'「交流学級の先生に、12じまでに 何があったか聞いておくね」と伝える',
        eff:{calm:5,engage:0}, cls:{calm:0,engage:0},
        res:'{name}さんはまだ早口だったが、「きいておく」のところでうなずいた。何があったのかは、まだ分からない。' },
      { needs:null, kind:'onsite', st:7, min:5,
        text:'廊下で、何があったかを最後まで聞く',
        eff:{calm:16,engage:0}, cls:{calm:-2,engage:-1},
        res:'5分話すと落ち着いて、交流学級で答えを黒板に書いたことも話してくれた。その間、教室のほかの子は算数の続きを待っていた。' },
      { needs:null, kind:'bad', st:6,
        text:'「もう終わったことだから、気持ちを切りかえよう」と声をかける',
        eff:{calm:-12,engage:-3}, cls:{calm:0,engage:0},
        res:'{name}さんは「おわってない」と声を大きくした。いやだった気持ちを、まだだれにも受けとめてもらっていなかった。' },
    ],
  },
  {
    id:'N5', at:135, who:'yui', title:'道具を取りに、みんなが動く',
    text:'図工の道具棚にみんなが集まり、{name}さんは席で画用紙を見ている。',
    choices:[
      { needs:'seat', kind:'prevent', st:3,
        text:'変えておいた棚から遠い席のまま、「人が引いてから行こう」と声をかける',
        eff:{calm:16,engage:6}, cls:{calm:0,engage:0},
        res:'人の波が目に入りにくい席で、{name}さんは下絵の細い線をかきはじめた。人がはけてから、自分で道具を取りに行った。' },
      { needs:'cooldown', kind:'prevent', st:3, cool:true,
        text:'クールダウンスペースで、棚の前が空くまで待ってもらう',
        eff:{calm:9,engage:-2}, cls:{calm:0,engage:0},
        res:'仕切りの中で人の声が遠のくと、{name}さんの肩が下がった。\n{min}分たったら、自分で出てくる。' },
      { needs:null, kind:'onsite', st:5,
        text:'道具は2人ずつ順番に取りに来るよう、その場で言い直す',
        eff:{calm:9,engage:0}, cls:{calm:1,engage:1},
        res:'動く人数が減ると、{name}さんも2番目の組で取りに行けた。全体の準備は少し遅くなった。' },
      { needs:null, kind:'onsite', st:7, min:3,
        text:'となりにしゃがんで、きょう描く下絵の話をする',
        eff:{calm:9,engage:6}, cls:{calm:0,engage:0},
        res:'「ここ、ほそい せんで かく」と、{name}さんは小さな声で教えてくれた。3分のあいだに棚の前は空いたが、「のりが たりない」という声に、だれも応えられなかった。' },
      { needs:null, kind:'bad', st:6,
        text:'「{name}さんも、いまのうちに取りに行こう。早くしないと なくなるよ」と声をかける',
        eff:{calm:-8,engage:-3}, cls:{calm:0,engage:0},
        res:'{name}さんは立ち上がったが、人の輪の手前で止まり、そのまま席に戻った。急ぐ理由が増えるほど、人の多さはつらくなる。' },
    ],
  },
  {
    id:'N6', at:152, who:'sou', title:'釘を打つ音が続く',
    text:'近くの釘を打つ音に、{name}さんが両手で耳をおさえる。「うるさい」',
    choices:[
      { needs:'earmuff', kind:'prevent', st:3,
        text:'「イヤーマフ、使う？」と、机のそばのイヤーマフを指さす',
        eff:{calm:16,engage:6}, cls:{calm:0,engage:0},
        res:'{name}さんは自分でつけて、釘の音が止むまで、木の板にやすりをかけていた。' },
      { needs:null, kind:'onsite', st:5,
        text:'「くぎを うつのは 11じまで」と、音の終わりを時刻で伝える',
        eff:{calm:9,engage:3}, cls:{calm:0,engage:0},
        res:'{name}さんは時計を見て「11じ。あと 8ぷん」と言った。終わる時刻が分かると、耳をおさえたまま待てた。' },
      { needs:null, kind:'onsite', st:5,
        text:'釘を打つ場所を、教室のうしろの1か所に決め直す',
        eff:{calm:9,engage:0}, cls:{calm:-1,engage:-1},
        res:'音が遠くなり、{name}さんは耳から手を下ろした。釘を打つ子は、少し歩くことになった。' },
      { needs:null, kind:'onsite', st:7, min:3,
        text:'いっしょに廊下へ出て、音が止むまでそばにいる',
        eff:{calm:9,engage:-3}, cls:{calm:-1,engage:-1},
        res:'3分すごすと、{name}さんは自分から教室に戻った。そのあいだ、釘やのこぎりを使う子から目が離れた。' },
      { needs:null, kind:'bad', st:6,
        text:'「すぐ終わるから、がまんしてね」と声をかける',
        eff:{calm:-12,engage:-3}, cls:{calm:0,engage:0},
        res:'{name}さんは時計を見上げたが、終わりの時刻はどこにも書かれていない。耳をおさえたまま立ち上がり、声を大きくした。' },
    ],
  },
  {
    id:'N7', at:182, who:'mei', title:'「のりがほしい」が言えない',
    text:'切った紙を並べたまま、{name}さんがのりの箱をちらちら見ている。',
    choices:[
      { needs:'piccard', kind:'prevent', st:3,
        text:'絵カードを机に置き、「ほしいもの、ある？」と聞く',
        eff:{calm:9,engage:10}, cls:{calm:0,engage:0},
        res:'{name}さんは「のり」の絵を指さした。のりを渡すと、すぐに紙を貼りはじめた。' },
      { needs:null, kind:'onsite', st:5,
        text:'のりとはさみを両手に持って見せ、「どっち？」と選んでもらう',
        eff:{calm:5,engage:6}, cls:{calm:0,engage:0},
        res:'{name}さんはのりのほうを指さした。選ぶ形なら伝えられる。ただ、次にほしいものが出たら、また同じことになる。' },
      { needs:null, kind:'onsite', st:5,
        text:'先生がのりを取ってきて、かわりに貼ってあげる',
        eff:{calm:5,engage:-2}, cls:{calm:0,engage:0},
        res:'紙は貼れたが、{name}さんは見ているだけだった。自分の作品に、自分の手が入らなかった。' },
      { needs:null, kind:'onsite', st:7, min:3,
        text:'となりに座って、{name}さんが見ている先をいっしょに探す',
        eff:{calm:9,engage:6}, cls:{calm:0,engage:0},
        res:'3分見ていて、のりだと分かった。そのあいだ、ケイさんが部品の箱をひっくり返していた。' },
      { needs:null, kind:'bad', st:6,
        text:'「どうしたの？ ことばで 言ってごらん」と声をかける',
        eff:{calm:-8,engage:-3}, cls:{calm:0,engage:0},
        res:'{name}さんは顔をふせた。声を出さない子に、声を求めることになった。' },
    ],
  },
  {
    id:'N8', at:205, who:'rin', title:'あと5分で片づけ',
    text:'片づけ5分前、{name}さんが木の板をかかえる。「まだ つくる、おわってない」',
    choices:[
      { needs:'timer', kind:'prevent', st:3,
        text:'タイマーを5分に合わせ、「なったら かたづけ」と決める',
        eff:{ rin:{calm:16,engage:6}, mei:{calm:-8,engage:0} }, cls:{calm:0,engage:0},
        res:'{name}さんはタイマーを見ながら作り、鳴ると自分で道具を置いた。ただ、ピピピという音に、メイさんが顔をふせた。' },
      { needs:'timer', kind:'onsite', st:5,
        text:'タイマーの音を消して、のこりの数字だけを{name}さんに見せる',
        eff:{calm:5,engage:0}, cls:{calm:0,engage:0},
        res:'数字が0に近づくのを見て、{name}さんは最後のひと切れを貼り終えた。音が鳴らないので、教室は静かなままだった。' },
      { needs:'timetimer', kind:'prevent', st:3,
        text:'タイムタイマーを5分に合わせて、{name}さんの机に置く',
        eff:{calm:16,engage:6}, cls:{calm:0,engage:0},
        res:'{name}さんは手を動かしながら何度かタイマーをのぞき、最後のひと切れを貼った。色がなくなると、自分から片づけはじめた。' },
      { needs:null, kind:'onsite', st:7, min:2,
        text:'「つづきは もくようびの 3じかんめ」と{name}さんといっしょに紙に書き、作品にはさむ',
        eff:{calm:9,engage:3}, cls:{calm:0,engage:0},
        res:'続きの日が分かると、{name}さんは「もくようび」と言って板を棚に置いた。2分かかって、そのあいだにケイさんの手が止まっていた。' },
      { needs:null, kind:'bad', st:6,
        text:'「もう時間だから、おしまいね」と、道具を片づけはじめる',
        eff:{calm:-12,engage:-3}, cls:{calm:0,engage:0},
        res:'{name}さんは板を持ったまま立ち上がり、教室のうしろへ歩いていった。終わりが急に来た。' },
    ],
  },
  {
    id:'N9', at:212, who:'kei', title:'完成なのか、分からない',
    text:'片づけの声の中、{name}さんが部品3つの板と周りを何度も見くらべる。',
    choices:[
      { needs:'taskbox', kind:'prevent', st:3,
        text:'個別課題ボックスから、完成の見本の写真と手順カードを出す',
        eff:{calm:9,engage:10}, cls:{calm:0,engage:0},
        res:'手順カードの「4 なまえを かく」を見て、{name}さんは「あと なまえ」と言った。名前を書くと、自分で片づけを始めた。' },
      { needs:'timetimer', kind:'prevent', st:3,
        text:'タイムタイマーを3分に合わせ、「この いろが なくなるまでが きょうの ぶん」と見せる',
        eff:{calm:9,engage:6}, cls:{calm:0,engage:0},
        res:'時間で区切ると、{name}さんは部品をもう1つ貼って、道具を置いた。どこまでやるかが、時間で決まった。' },
      { needs:null, kind:'onsite', st:5,
        text:'「あと1つ貼ったら、きょうは完成」と、終わりを決めて伝える',
        eff:{calm:5,engage:6}, cls:{calm:0,engage:0},
        res:'{name}さんはうなずいて、最後の1つを貼った。決めてもらえれば動けるが、自分で決める手がかりは残らなかった。' },
      { needs:null, kind:'onsite', st:7, min:3,
        text:'となりで、できあがったら何に使うかを一緒に話す',
        eff:{calm:9,engage:6}, cls:{calm:0,engage:0},
        res:'「ここに くるまを はしらせる」と話しながら、{name}さんは残りの部品を自分で決めた。3分のあいだ、片づけの終わった子たちが、することもなく立っていた。' },
      { needs:null, kind:'bad', st:6,
        text:'「好きなように作っていいんだよ。自由でいいよ」と声をかける',
        eff:{calm:-8,engage:-3}, cls:{calm:0,engage:0},
        res:'{name}さんはまた見くらべはじめ、片づけの列に遅れた。「自由に」は、終わりがない、ということでもある。' },
    ],
  },
  {
    id:'N11', at:240, who:['sou', 'haruto'], title:'好ききらいで言い合いになる',
    text:'給食で{name1}さんが「それ まずい」、{name2}さんが「まずくない！」と大声に。',
    choices:[
      { needs:'promise', kind:'prevent', st:3,
        text:'約束カードの「たべものの ことは『ぼくは にがて』と いう」を、2人のあいだに置いて一緒に読む',
        eff:{ sou:{calm:9,engage:6}, haruto:{calm:16,engage:6} }, cls:{calm:0,engage:0},
        res:'{name1}さんはカードを見て「ぼくは、これ、にがて」と言い直した。{name2}さんも「ぼくは すき」と言って、また食べはじめた。' },
      { needs:null, kind:'onsite', st:7, min:3,
        text:'2人それぞれのとなりへ行き、別々に話を聞く',
        eff:{ sou:{calm:9,engage:0}, haruto:{calm:9,engage:0} }, cls:{calm:0,engage:0},
        res:'{name1}さんは「におい、だめ」と言い、{name2}さんは「すきなのに、わるく いわれた」と言った。どちらも本当の気持ちだったが、3分のあいだ給食の場は見られなかった。' },
      { needs:null, kind:'onsite', st:5,
        text:'「{name1}さんは にがて、{name2}さんは すき。どっちも あるね」と、その場でことばにする',
        eff:{ sou:{calm:0,engage:0}, haruto:{calm:9,engage:0} }, cls:{calm:0,engage:0},
        res:'{name2}さんは少し落ち着いた。{name1}さんは鼻の前で手をふって「だって まずいもん」とくり返した。言い方は変わらなかったが、においがつらそうなのは見てとれた。' },
      { needs:null, kind:'bad', st:6,
        text:'「{name1}さん、{name2}さんに あやまりなさい」と言う',
        eff:{ sou:{calm:-12,engage:-3}, haruto:{calm:-8,engage:0} }, cls:{calm:0,engage:0},
        res:'{name1}さんは「ほんとの ことだもん」と声を大きくした。{name2}さんの気持ちもおさまらないまま、2人とも給食の手が止まった。' },
      { needs:null, kind:'bad', st:6,
        text:'「好ききらいしないで、のこさず食べよう」と{name1}さんにすすめる',
        eff:{ sou:{calm:-8,engage:-3}, haruto:{calm:-8,engage:0} }, cls:{calm:0,engage:0},
        res:'{name1}さんはおかずを遠くへ押しやり、顔をそむけた。においが苦手なことは伝わらず、{name2}さんの怒りもそのまま残った。' },
    ],
  },
  {
    id:'N12', at:258, who:['rin', 'sou'], star:true, title:'「あと 7ふんで ごちそうさま」',
    text:'食べ終え動く{name1}さんに、{name2}さんが「あと7ふんで ごちそうさま」。',
    choices:[
      { needs:'timetimer', kind:'prevent', st:3,
        text:'{name2}さんの言った「7分」をタイムタイマーに合わせ、{name1}さんの机に置く',
        eff:{ rin:{calm:16,engage:6}, sou:{calm:9,engage:6} }, cls:{calm:0,engage:0},
        res:'{name1}さんは赤い面が減るのを見ながら、席で待てた。{name2}さんは「ぼくが いった 7ふん」と、うれしそうに時計とタイマーを見くらべていた。' },
      { needs:null, kind:'onsite', st:5,
        text:'「{name2}さん、ありがとう。またあと何分か、教えてくれる？」と時計の係を頼む',
        eff:{ rin:{calm:9,engage:0}, sou:{calm:9,engage:10} }, cls:{calm:0,engage:0},
        res:'{name2}さんは「あと 5ふん」「あと 3ぷん」と時計を見て知らせた。{name1}さんはそのたびにうなずき、席で待てた。' },
      { needs:null, kind:'onsite', st:5,
        text:'{name1}さんに、食べおわった食器を配ぜん台へ運ぶ用事を頼む',
        eff:{ rin:{calm:9,engage:6}, sou:{calm:0,engage:0} }, cls:{calm:0,engage:0},
        res:'{name1}さんは食器を運んで、すっきりした顔で戻ってきた。{name2}さんの「あと 7ふん」は、だれにも拾われないまま過ぎた。' },
      { needs:null, kind:'bad', st:6,
        text:'「{name2}さん、人のことはいいから、自分のを食べようね」と声をかける',
        eff:{ rin:{calm:-8,engage:0}, sou:{calm:-8,engage:-3} }, cls:{calm:0,engage:0},
        res:'{name2}さんは黙って時計から目をそらした。{name1}さんはまた立ち上がり、窓のほうへ歩きはじめた。' },
    ],
  },
  {
    id:'N13', at:270, who:'sou', title:'笛とボールの音が響く',
    text:'体育館に笛とボールの音が響き、{name}さんが列で両耳をおさえている。',
    choices:[
      { needs:'earmuff', kind:'prevent', st:3,
        text:'持ってきておいたイヤーマフを、「順番を待つあいだだけ、つける？」と差し出す',
        eff:{calm:16,engage:6}, cls:{calm:0,engage:0},
        res:'{name}さんは列にいるあいだだけイヤーマフをつけ、自分の番が来ると外してボールを受けた。' },
      { needs:null, kind:'onsite', st:5,
        text:'笛をやめて、手を挙げる合図に切り替える',
        eff:{calm:9,engage:6}, cls:{calm:1,engage:1},
        res:'響く音がひとつ減り、{name}さんは耳から手をはなして先生の手を見はじめた。ほかの子も、手の合図にすぐなれた。' },
      { needs:null, kind:'onsite', st:7, min:3,
        text:'体育館の入口近くの、音の少ないところで一緒に待つ',
        eff:{calm:9,engage:-3}, cls:{calm:0,engage:0},
        res:'入口では音がやわらぎ、{name}さんは落ち着いた。ただ3分のあいだ、ゲームを見る大人がいなかった。' },
      { needs:null, kind:'bad', st:6,
        text:'「始まったら楽しくなるよ。ほら、手を下ろして」と声をかける',
        eff:{calm:-8,engage:-3}, cls:{calm:0,engage:0},
        res:'{name}さんは手を下ろしたが、笛が鳴るたびに肩がびくっと上がった。音は、楽しさでは小さくならなかった。' },
    ],
  },
  {
    id:'N14', at:285, who:'haruto', title:'ゲームのとちゅうでルールが変わる',
    text:'ルール変更に{name}さんが立ち止まる。「さっきは 1かいって いった！」',
    choices:[
      { needs:'promise', kind:'prevent', st:3,
        text:'約束カードの「かわる ときは、せんせいが さきに いう・かく」を指さし、新しいルールをホワイトボードに書いて見せる',
        eff:{calm:16,engage:6}, cls:{calm:0,engage:0},
        res:'{name}さんは書き足された字を「2かいで こうたい」と読み上げ、コートに戻った。ルールを変えたのは先生なので、見えるように直すのも先生だった。' },
      { needs:'schedule', kind:'prevent', st:3,
        text:'持ち歩き用の体育の流れのカード（絵カードスケジュール）に、「ルール かわる」のカードをはさんで見せる',
        eff:{calm:9,engage:6}, cls:{calm:0,engage:0},
        res:'{name}さんはカードの並びを指でたどり、「つぎは、2かい」と言った。変わったことが目に見えると、受け入れられた。' },
      { needs:null, kind:'onsite', st:5,
        text:'「ごめん、とちゅうで変えたね。この試合は 1回のまま。次の試合から 2回にするよ」と言い直す',
        eff:{calm:9,engage:6}, cls:{calm:0,engage:0},
        res:'{name}さんは「つぎから 2かい」とくり返して、コートに戻った。変える時を区切ると、受け入れやすくなる。' },
      { needs:null, kind:'bad', st:6,
        text:'「みんな もう 2回で やってるよ。{name}さんも合わせよう」と伝える',
        eff:{calm:-12,engage:-3}, cls:{calm:0,engage:0},
        res:'{name}さんは「さっきは 1かい！」とくり返し、ボールを持ったまま動かなくなった。決まりを変えたのは先生なのに、合わせる側だけが{name}さんになっていた。' },
    ],
  },
  {
    id:'N15', at:302, who:'mei', title:'走ったあと、床に座り込む',
    text:'かけっこのあと、{name}さんが汗だくで体育館の床に座り込み顔をふせる。',
    choices:[
      { needs:'piccard', kind:'prevent', st:3,
        text:'首から下げている持ち歩き用の絵カードを見せて、「やすみたい」を指させるようにする',
        eff:{calm:16,engage:0}, cls:{calm:0,engage:0},
        res:'{name}さんは「やすみたい」を指さした。入口のそばの風の通るところへ自分で移り、水筒の水を飲んだ。' },
      { needs:null, kind:'onsite', st:5,
        text:'授業の始めに決めておいた「休む場所」（入口のそば）を指さして、「あそこで やすめるよ」と伝える',
        eff:{calm:9,engage:0}, cls:{calm:0,engage:0},
        res:'{name}さんはしばらくして立ち上がり、自分でそこへ行って座った。場所が決まっていると、行くかどうかを自分で決められる。' },
      { needs:null, kind:'onsite', st:7, min:3,
        text:'となりにしゃがんで顔色と息を見、水筒の水を飲めるか確かめてから、声をかけずに待つ',
        eff:{calm:9,engage:-3}, cls:{calm:0,engage:0},
        res:'水は飲めて、顔色も戻りはじめた。具合が悪いのではなく、疲れと音でいっぱいだった。3分して{name}さんは顔を上げたが、その間、ほかの子のかけっこを見る大人がいなかった。' },
      { needs:null, kind:'bad', st:6,
        text:'まわりの子に「{name}さん、休んでるから 見ないでね」と声をかける',
        eff:{calm:-8,engage:-3}, cls:{calm:0,engage:0},
        res:'声をかけたことで、かえって何人かがふり返った。{name}さんは床に顔をふせ、さらに小さくなった。' },
    ],
  },
  // ===== 6 こくご（13:30〜14:15）。ユイは N16 を閉じたあと〜14:10 交流学級（D-02・I-03） =====
  {
    id:'N16', at:313, who:'yui', title:'交流学級へ行く時間、席を立たない',
    text:'交流学級のお迎えが来ても、{name}さんは席で筆箱を開け閉めしている。',
    choices:[
      { needs:'piccard', kind:'prevent', st:3, leave:5,
        text:'「いかない／あとで いく／せんせいと いく」の絵カードを、先生にだけ見える向きで机に置く',
        eff:{calm:16,engage:6}, cls:{calm:0,engage:0},
        res:'{name}さんは「あとで いく」を指さした。お迎え係の子に「5ふんごに もう一度 来てね」と頼むと、5分後、{name}さんはお迎え係の子と、うしろの戸から交流学級へ入った。' },
      { needs:null, kind:'onsite', st:7, min:3,
        text:'となりにしゃがみ、「いつ行く？ だれと行く？」と小さな声で2つずつ聞く',
        eff:{calm:9,engage:6}, cls:{calm:0,engage:0},
        res:'長い間のあとで、{name}さんは「せんせいと」と小さく言った。入口まで一緒に歩き、戻るまでに3分かかった。' },
      { needs:null, kind:'onsite', st:5,
        text:'お迎え係の子に「少しだけ待っててね」と頼み、{name}さんには何も聞かずに次の準備を進める',
        eff:{calm:0,engage:6}, cls:{calm:0,engage:0},
        res:'{name}さんは少しして立ち上がり、お迎え係の子と出ていった。何がいやだったのかは、分からないままだった。' },
      { needs:null, kind:'bad', st:6,
        text:'「みんな待ってるよ。きょうも楽しみにしてくれてるよ」とうながす',
        eff:{calm:-8,engage:0}, cls:{calm:0,engage:0},
        res:'{name}さんは立ち上がって出ていったが、ひとことも話さなかった。言えなかった気持ちは、そのまま持っていった。' },
    ],
  },
  {
    id:'N23', at:320, who:'mei', title:'体育のあと、机に伏せたまま',
    text:'6時間目の体育あと、{name}さんが教科書も出さず机にぐったり伏せている。',
    choices:[
      { needs:'blanket', kind:'prevent', st:3,
        text:'毛布を{name}さんの手の届く机の端に置き、使うかどうかはまかせる',
        eff:{calm:16,engage:6}, cls:{calm:0,engage:0},
        res:'しばらくして{name}さんは毛布を引き寄せ、指で端をなでた。5分ほどで顔を上げ、自分で教科書を出した。' },
      { needs:'cooldown', kind:'prevent', st:3, cool:true,
        text:'クールダウンスペースを指さして、「あそこで 休めるよ」と伝える（行くかどうかはまかせる）',
        eff:{calm:16,engage:-3}, cls:{calm:0,engage:0},
        res:'{name}さんはゆっくり立ち上がり、仕切りの中で横になった。\n{min}分たったら、自分で出てくる。' },
      { needs:null, kind:'onsite', st:5,
        text:'窓側のカーテンを1枚引き、{name}さんの席のあたりを少し暗くする',
        eff:{calm:9,engage:0}, cls:{calm:0,engage:0},
        res:'まぶしさが減ると、{name}さんの肩の力が抜けた。ただ教室も少し暗くなり、ケイさんが教科書を窓のほうへかたむけた。' },
      { needs:'blanket', kind:'bad', st:6,
        text:'毛布を広げて、{name}さんの肩にかけてあげる',
        eff:{calm:-8,engage:-3}, cls:{calm:0,engage:0},
        res:'{name}さんは体をびくっとさせ、毛布を肩から落とした。毛布は同じでも、人にかけられるのはつらかった。' },
      { needs:null, kind:'bad', st:6,
        text:'「つかれたね。でも、みんな もう始めてるよ」と声をかける',
        eff:{calm:-8,engage:-3}, cls:{calm:0,engage:0},
        res:'{name}さんは伏せたまま動かなかった。休みたいことを伝える方法が、いまの{name}さんには無かった。' },
    ],
  },
  {
    id:'N17', at:330, who:'kei', star:true, requires:'bigbook', title:'「いらない。みんなと おなじが いい」',
    text:'音読で拡大教科書を押し返し、{name}さんが小声で「みんなと おなじが いい」。',
    choices:[
      { needs:null, kind:'onsite', st:5,
        text:'「そう思うんだね」と受けとめて、理由を聞く',
        eff:{calm:9,engage:0}, cls:{calm:0,engage:0},
        res:'{name}さんは「おおきいの、みんなと ちがうから」と小さく言った。読みにくさより、目立つことのほうがいやだった。' },
      { needs:null, kind:'onsite', st:7, min:2,
        text:'読む行だけが見える細長い紙を一緒に作り、みんなと同じ教科書に当ててみる',
        eff:{calm:9,engage:10}, cls:{calm:0,engage:0},
        res:'{name}さんは紙をずらしながら、1行ずつ読みはじめた。みんなと同じ本で読めることが、{name}さんにはだいじだった。' },
      { needs:'bigbook', kind:'prevent', st:3,
        text:'拡大教科書を机の中にしまい、「使いたくなったら 出していいよ」と伝える',
        eff:{calm:9,engage:6}, cls:{calm:0,engage:0},
        res:'{name}さんはしばらくみんなと同じ本を読み、字のつまったページで、自分で机から取り出した。使うかどうかを決めたのは{name}さんだった。' },
      { needs:'bigbook', kind:'bad', st:6,
        text:'押し返された拡大教科書を、もう一度開いて机に置く。「こっちのほうが 読みやすいよ」',
        eff:{calm:-8,engage:-3}, cls:{calm:0,engage:0},
        res:'{name}さんは本を閉じて、机の端へ押しやった。よい支援でも、断られたあとに戻すと、押しつけになる。' },
      { needs:null, kind:'bad', st:6,
        text:'「じゃあ、みんなと同じので がんばろう」と、そのまま進める',
        eff:{calm:0,engage:-3}, cls:{calm:0,engage:0},
        res:'{name}さんは同じ教科書を開いたが、2行目で指が止まった。断ったことで、手がかりも一緒になくなった。' },
    ],
  },
  {
    id:'N18', at:340, who:'rin', title:'午後、座っていられなくなる',
    text:'6時間目の後半、{name}さんは何度も立ち座りしてプリントが半分で止まる。',
    choices:[
      { needs:null, kind:'onsite', st:5,
        text:'「これ、みんなに くばって くれる？」と、次のプリント配りを頼む',
        eff:{calm:9,engage:10}, cls:{calm:0,engage:0},
        res:'{name}さんは教室を一周してプリントを配り、席に戻ると続きを書きはじめた。体を動かしたかっただけで、なまけたいわけではなかった。' },
      { needs:'sticker', kind:'prevent', st:3,
        text:'朝に決めた台紙を見せ、「ここまで やったら 1まい。3まいで 体を うごかす 時間」を指でたどる',
        eff:{calm:9,engage:10}, cls:{calm:0,engage:0},
        res:'{name}さんはビュンタのシールを指でさして「あと 1まい」と言い、プリントに戻った。ほかの子の「なんで リンだけ？」には、先生が「みんな それぞれの カードが あるよ」と返した。' },
      { needs:'timetimer', kind:'prevent', st:3,
        text:'タイムタイマーを10分に合わせ、「赤が なくなったら、立って のびを しよう」と伝える',
        eff:{calm:9,engage:6}, cls:{calm:0,engage:0},
        res:'{name}さんは赤い面を何度も見ながら、なんとか座っていた。終わりは見えたが、体の動きたさはそのまま残った。' },
      { needs:'sticker', kind:'bad', st:6,
        text:'「座っていられたら、シール あげるよ」と、その場で持ちかける',
        eff:{calm:0,engage:-3}, cls:{calm:0,engage:0},
        res:'{name}さんは座ったが、目はシールばかり見ていた。もらうと、すぐにまた立ち上がった。' },
      { needs:null, kind:'bad', st:6,
        text:'立つたびに「{name}さん、すわります」と名前を呼んで注意する',
        eff:{calm:-8,engage:-3}, cls:{calm:0,engage:0},
        res:'名前が呼ばれるたびに、まわりの子がふり返った。{name}さんは座ったが、机の下で足が止まらなくなった。' },
    ],
  },
  {
    id:'N19', at:351, who:'yui', title:'交流学級から、手紙を持って戻る',
    text:'交流学級から手紙を持って戻った{name}さん、目はうれしそうだが肩がぐったり。',
    choices:[
      { needs:'seat', kind:'prevent', st:3,
        text:'変えておいた、人の通り道から離れた席へ戻ってもらい、手紙を机に置いてひと息ついてもらう',
        eff:{calm:16,engage:6}, cls:{calm:0,engage:0},
        res:'人の動きから離れた席で、{name}さんは手紙をそっと読み返した。しばらくして、自分で帰りの会の準備を始めた。' },
      { needs:'cooldown', kind:'prevent', st:3, cool:true,
        text:'クールダウンスペースで少し休んでから、帰りの会に戻ってもらう',
        eff:{calm:16,engage:-3}, cls:{calm:0,engage:0},
        res:'仕切りの中で、{name}さんは手紙をにぎったまま目をとじた。\n{min}分たったら、自分で出てくる。' },
      { needs:null, kind:'onsite', st:5,
        text:'「おかえり。手紙、もらったんだね」とだけ言い、それ以上は聞かない',
        eff:{calm:9,engage:0}, cls:{calm:0,engage:0},
        res:'{name}さんは小さくうなずき、手紙を少しだけ見せてくれた。話さなくても、よかったことは伝わった。' },
      { needs:null, kind:'bad', st:6,
        text:'「どうだった？ 何をしたの？」と、みんなの前で話を聞く',
        eff:{calm:-8,engage:-3}, cls:{calm:0,engage:0},
        res:'{name}さんは手紙をポケットにしまい、下を向いた。よかったことも、人の前では話せなかった。' },
    ],
  },
  {
    id:'N20', at:362, who:'sou', title:'連絡が、書いた時刻を過ぎても続く',
    text:'2時20分を過ぎても続く連絡に、{name}さんが時計を見て「20ぷん すぎた！」。',
    choices:[
      { needs:'promise', kind:'prevent', st:3,
        text:'約束カードの「かわる ときは、せんせいが さきに いう・かく」を指さし、「ごめん、言わずに のばしたね」と伝える',
        eff:{calm:16,engage:6}, cls:{calm:0,engage:0},
        res:'{name}さんは「せんせいも やくそく」と言って、時計から目をはなした。約束は、子どもだけが守るものではなかった。' },
      { needs:'timetimer', kind:'prevent', st:3,
        text:'残りの連絡を3分と決めてタイムタイマーを合わせ、{name}さんにも見えるところに置く',
        eff:{calm:9,engage:6}, cls:{calm:0,engage:0},
        res:'赤い面が減っていくのを見て、{name}さんは声を落とした。先生のほうも、3分で話をまとめることになった。' },
      { needs:null, kind:'onsite', st:5,
        text:'「あと 2分で おわります」と、時刻を言い直して約束する',
        eff:{calm:9,engage:6}, cls:{calm:0,engage:0},
        res:'{name}さんは時計を見て「24ぷん」と小さく言った。2分後に本当に連絡が終わると、{name}さんは時計から目をはなし、ふりかえりの番を待った。' },
      { needs:null, kind:'bad', st:6,
        text:'「大事な話だから、最後まで聞こうね」と続ける',
        eff:{calm:-8,engage:-3}, cls:{calm:0,engage:0},
        res:'{name}さんは時計と先生を何度も見くらべ、足で床をたたきはじめた。話の中身は、もう耳に入っていなかった。' },
    ],
  },
  {
    id:'N21', at:365, who:'mei', title:'「たのしかったこと」を言う番',
    text:'帰りの会のふりかえりの番、{name}さんは疲れた顔でいすの上で小さくなる。',
    choices:[
      { needs:'piccard', kind:'prevent', st:3,
        text:'絵カードの中から、きょうの活動の絵（ずこう・きゅうしょく・たいいく）を机に並べ、指さして選べるようにする',
        eff:{calm:9,engage:10}, cls:{calm:0,engage:0},
        res:'{name}さんは「ずこう」の絵を指さした。「ずこうが たのしかった」と先生がことばにすると、小さくうなずいた。' },
      { needs:'blanket', kind:'prevent', st:3,
        text:'毛布を手の届くところに置き、「つかっても いいよ」とだけ伝えて、番を最後に回す',
        eff:{calm:16,engage:0}, cls:{calm:0,engage:0},
        res:'{name}さんは自分で毛布をひざにかけ、端をにぎった。顔が少し上がり、みんなの話を聞いていられた。' },
      { needs:null, kind:'onsite', st:5,
        text:'「図工のとき、楽しそうだったね。そう？」と、うなずくだけで答えられる形で聞く',
        eff:{calm:9,engage:6}, cls:{calm:0,engage:0},
        res:'{name}さんは小さくうなずいた。答え方が決まっていると、声を出さなくても参加できる。' },
      { needs:null, kind:'onsite', st:5,
        text:'「パスしても いいよ」と伝え、次の人に回す',
        eff:{calm:9,engage:0}, cls:{calm:0,engage:0},
        res:'{name}さんはほっとした顔でパスを選んだ。言わずに終わったが、1日の最後をつらくはしなかった。' },
      { needs:null, kind:'bad', st:6,
        text:'「ひとことで いいよ」と、{name}さんの番のまま待つ',
        eff:{calm:-8,engage:-3}, cls:{calm:0,engage:0},
        res:'{name}さんは顔をふせた。待つ時間が長くなるほど、言えることは小さくなっていった。' },
    ],
  },
];

// ===== 1日に出すできごと（2026-12-25 ユーザー指定で 28件 → 14件に半減）=====
// 番号：出す時刻（開始からの分）。ここに書いたものだけが出る。書いていないものは ALL_EVENTS に残してある（足せば戻る）。
// えらび方：どの時間にも1件以上／6人が2〜3件ずつ／支援12種のどれにも出番がある／★（困りごとではない場面）を残す。
// 時刻は、間があきすぎないように少し動かした。文の中に時刻が出てくるもの（E5・N8・N12・N16・N20）は動かさない。
export const TODAY = { E2:13, E3:24, E5:52, E6:72, N22:100, N5:138, N7:178, N8:205, N12:258, N14:285, N16:313, N23:324, N18:340, N20:362 };
export const pickToday = (all, today) => all.filter(e => e.id in today).map(e => ({ ...e, at: today[e.id] })).sort((a, b) => a.at - b.at);
export const EVENTS = pickToday(ALL_EVENTS, TODAY);

// 体験版で入りきらなかったできごとの種（題名だけ）。正式版のシナリオ（docs/scenario/）で置き換える。
export const LATER_EVENTS = [
  { at: 68, who:'haruto', title:'遊びの順番でもめる' },
  { at: 92, who:'mei',    title:'となりの音が気になる' },
  { at:124, who:'yui',    title:'外に行きたくない' },
  { at:150, who:'rin',    title:'活動の切り替えができない' },
  { at:190, who:'sou',    title:'給食当番が急に変わる' },
];

// ===== 崩れの段階（2026-12-07）=====
// 安心感は、だれでも 1分に CALM_PER_MIN ずつ下がる。支援は下がり方をゆるめるだけ。
export const CALM_PER_MIN = 0.45;   // 1分あたりの、全員共通の下がり（2026-12-09 段4で 0.5→0.45。1日370分・できごと28件・話しかけで釣り合わせた）
// 時間でゆれる量（共通の下がり・その時間の負担・支援の heal）ぜんぶにかける倍率。
// できごとを半分にしたぶん、立て直す機会も半分になるので、下がり方も合わせてゆるめる（2026-12-25）
// 28件のころと同じくらいの成績になる値を tools/tune-hoiku.mjs で探して決めた（保育園は data-hoiku.js で上書き）
export const DRIFT_RATE = 0.62;
export const CALM_DROP = +(CALM_PER_MIN * DRIFT_RATE).toFixed(2);   // 実際に1分で下がる量。画面の説明はこちらを使う
// 時計の速さ（1秒でゲーム内の何分進むか）。できごとが半分になって間のびしないよう 1.4 → 2.2（2026-12-25）
export const CLOCK_RATE = { normal:2.2, fast:4.4, skip:5.6 };       // ふつう／2倍速／「〇分かかる対応」の早送り
export const HARM_PER_MIN = 0.04;  // 合わない支援（SUPPORTS の harm）が置いてあるとき、その子が1分に余分に下がる量
// 名前の札の枠。安心感がこれ未満で黄色（ようすを見て）、これ以上でピンク（おちついている）。崩れた子は状態の表示を優先する
export const YELLOW_BELOW = 50;
export const PINK_FROM    = 75;
export const BREAK_LINE   = 30;    // これを切ると、その子の崩れ方（hard）が出る
// 始まりの安心感のばらつき（±この値）。その日の調子を作るため。
// 置き方が同じでも、崩れる子と時刻は毎回少し変わる。
export const START_SPREAD = 5;

// クールダウンスペース。3人までしか入れず、中にいる子は参加度がどんどん落ちる。
// 休ませるほど落ち着くが、そのぶん授業からは離れる——という取引にしてある。
export const COOL_SEATS  = 3;          // 同時に入れる人数
export const COOL_MINS   = [5, 10, 15]; // 送るときに選べる時間（分）
export const COOL_SELF   = 5;          // 自分で避難したときにいる時間（分）
export const COOL_SELF_MAX = 1;        // 自力で避難できる回数。これを超えたら先生が気づくしかない（段4で 2→1。置くだけで自動で立て直す力が強すぎた）
export const COOL_LINE   = 34;         // これを切ると、自分でクールダウンへ行く
export const COOL_CALM   = 1.8;        // 中にいるあいだ、1分あたり安心感が上がる量（段4で 2.6→1.8）
export const COOL_ENGAGE = 2.2;        // 中にいるあいだ、1分あたり参加度が下がる量
export const PANIC_LINE   = 10;    // 離席している子がここを切るとパニック
export const AWAY_SHOCK   = 5;     // 離席が起きた瞬間、全員の安心感が下がる量（連鎖する）
export const PANIC_SHOCK  = 10;    // パニックが起きた瞬間、ほかの子の安心感が下がる量
export const BACK_LINE    = 42;    // ここまで戻れば、席に戻る／ふさぎ込みが解ける
export const BREAK_COOL   = 8;     // 一度崩れた子が、次に崩れるまでの最短の分
export const CALL_COOL    = 5;     // 同じ子のところへ、続けて見に行けるまでの最短の分
export const AWAY_RECALL  = 2;     // 離席している子のところへ、もう一度行けるまでの分（短くしてある）
// 早送り（〇分かかる対応）のあいだに時刻を過ぎた台本のできごとは、出すのが遅れている。
// そこで選んだ対応で安心感が下がるときだけ、下がりをこの倍率で大きくする（上がるときはそのまま）
export const LATE_MULT    = 1.3;
export const LUNCH_HEAL   = 0.6;   // 給食の時間、席にいる子の安心感・参加度が1分に戻る量（仮。共通の下がり CALM_PER_MIN と差し引きで少し上向き）

// 離席したときに出る対応。どの子でも同じ選択肢を使う（文中の {name} は名前に置きかわる）
export const AWAY_EVENT = {
  title: '席を立って出ていこうとする',
  text: '{name}さんがいすを押して立ち上がり、ドアのほうへ歩き出した。',
  choices: [
    { needs:'cooldown', kind:'prevent', st:3, cool:true,
      text:'クールダウンスペースを指さして、「ここで休もう」と伝える',
      eff:{calm:14,engage:-4}, cls:{calm:4,engage:1},
      res:'{name}さんは仕切りの中に入った。まわりの子も自分の作業に戻った。\n{min}分たったら、自分で出てくる。' },
    { needs:'schedule', kind:'prevent', st:3,
      text:'予定表のところへ連れて行き、次にすることを指で示す',
      eff:{calm:36,engage:4}, cls:{calm:3,engage:1},
      res:'「つぎ、これ」と指でたどると、{name}さんは自分で席に戻った。見通しが戻ると落ち着く子だった。' },
    { needs:null, kind:'onsite', st:8, min:3,
      text:'ドアの前に立たず、少し離れてそばにつき、声をかけずに待つ',
      eff:{calm:26,engage:-3}, cls:{calm:-1,engage:-2},
      res:'3分して、{name}さんは自分から戻ってきた。ただしその間、ほかの子を見る手は止まっていた。' },
    { needs:null, kind:'bad', st:7,
      text:'「どこへ行くの。席に戻りなさい」と強く呼び止める',
      eff:{calm:-12,engage:-6}, cls:{calm:-4,engage:-3},
      res:'{name}さんは声を上げ、ドアを強く引いた。教室中がその声のほうを向いた。' },
  ],
};

// 一度対応したのに、まだ席に戻れていない子のところへ行くときのことば
export const AWAY_AGAIN_TEXT = { title:'まだ 席に戻れない',
  text:'{name}さんは まだドアの前に立っている。出ていくでも戻るでもなく、手を握ったり開いたりしている。' };

// ===== 画面のことば =====
// 場面（支援学級／保育園）で変わることばだけ。保育園の版は data-hoiku.js の WORDS
export const WORDS = {
  roster:'6人を見る', kids:'子どもたち', start:'とうこうを むかえる',
  peek:'教室で見る', story:'まんが', timetable:'時間割', room:'教室',
  prepTalk:(n, m) => `6人を見て、支援を ${n}ポイントぶん 用意しよう。\n保護者からの 申請が ${m}つ 来ている。`,
  playTalk:'気になる子を 押して、ようすを見に行こう。',
  noFit:'この6人には いない',
  state:{ away:'離席中', withdraw:'ふさぎ込み', panic:'パニック', cool:'クールダウン中', parked:'クールダウン（終わりまで）', out:'別室' },
  notice:n => `${n}さんが ふさぎ込んだ。名前を押すと 声をかけられる。`,
  whereCool:m => `クールダウンスペースにいる（あと ${m}分）。`, whereParked:'クールダウンスペースで、終わりまで過ごす。',
  whereAway:'席を立っている。', whereWithdraw:'机に伏せたまま、声を上げない。', whereOut:'別室にいる。',
  awayGo:n => `${n}さんの ところへ行く（ドアの前）`, whyOut:'T2が別室で付きそっている。',
  coolIn:m => `${m}分 クールダウンスペースにいる`, coolAsk:n => `${n}さんを クールダウンスペースで 休ませる。\n何分 いてもらいますか。`,
  over:n => `${n}さんのパニックに、打つ手が残っていなかった。授業はここで止まった。`,
  tired:'先生の体力がかなり減った。帰りの会まで、なんとかもった。',
  coolHint:m => `休ませた時間の合計が${m}分あった。安心はするが、そのあいだ授業からは離れている。参加度が伸びないのはここが大きい。`,
  outBy:'別室（T2が付きそった）', parkedBy:'クールダウン（終わりまで）', avgOf:'教室の平均',
  avgNote:'教室の平均には、別室・クールダウン（終わりまで）・交流学級にいる子は入れません。',
};

// 子どもごとの「事前の話しかけ」（C-haruto など。docs/scenario/drafts/A_r2.md §3）。指示書_r2 の A2-01〜10 で差し替え済み。
// 形：{ id, who, title, text, choices, gym:{ text, choices } }。5 たいいく の時間は gym の版を出す（無ければ ふつうの版）。
// その子の分が無ければ CHECKIN_EVENT を使う。
export const PRETALK_EVENTS = [
  {
    id:'C-haruto', who:'haruto', title:'ようすを見に行く',
    text:'{name}さん、黒板の予定を何度もふり返る。「つぎ、なに？」',
    choices:[
      { needs:'schedule', kind:'prevent', st:3,
        text:'スケジュールの前で、次の予定を一緒に指でたどる',
        eff:{calm:16,engage:6}, cls:{calm:0,engage:0},
        res:'「つぎは これ」と{name}さんが自分で言い、席に戻った。' },
      { needs:'promise', kind:'prevent', st:3,
        text:'約束カードの「いやなこと・こまったことは せんせいに いう」を、一緒に読む',
        eff:{calm:9,engage:3}, cls:{calm:0,engage:0},
        res:'{name}さんは「いう」とくり返して、うなずいた。決まりが目の前にあると、言い方を思い出せる。' },
      { needs:null, kind:'onsite', st:7, min:3,
        text:'次の予定を紙に書いて渡す',
        eff:{calm:9,engage:3}, cls:{calm:0,engage:0},
        res:'{name}さんは紙を机に置き、何度も見ていた。' },
      { needs:null, kind:'bad', st:6,
        text:'「だいじょうぶ、あとで わかるよ」と声をかける',
        eff:{calm:-8,engage:0}, cls:{calm:0,engage:0},
        res:'「あとで」は、{name}さんにはいちばん分からないことばだった。黒板をふり返る回数が増えた。' },
    ],
    gym:{
      text:'{name}さん、列から何度もこちらをふり返る。「つぎ、なに？」',
      choices:[
        { needs:'schedule', kind:'prevent', st:3,
          text:'持ち歩き用の体育の流れのカードを見せ、いまのところを指でおさえる',
          eff:{calm:16,engage:6}, cls:{calm:0,engage:0},
          res:'「つぎは これ」と{name}さんが自分で言い、列に戻った。' },
        { needs:null, kind:'onsite', st:5,
          text:'ホワイトボードに、このあとの流れを3つだけ書く',
          eff:{calm:9,engage:0}, cls:{calm:1,engage:1},
          res:'{name}さんは書かれた順に読み上げ、列に戻った。ほかの子も、ちらりとボードを見た。' },
        { needs:null, kind:'bad', st:6,
          text:'「いまは ゲームに 集中しよう」と声をかける',
          eff:{calm:-8,engage:0}, cls:{calm:0,engage:0},
          res:'{name}さんは「つぎ、なに」とくり返し、列の外へ一歩出た。答えてもらえないと、聞くのは止まらない。' },
      ],
    },
  },
  {
    id:'C-yui', who:'yui', title:'ようすを見に行く',
    text:'{name}さんが肩をすくめて、手元だけを見ている。',
    choices:[
      { needs:'piccard', kind:'prevent', st:3,
        text:'絵カードを机に置き、「やすむ／つづける／せんせいと いっしょ」から選んでもらう',
        eff:{calm:16,engage:6}, cls:{calm:0,engage:0},
        res:'{name}さんは「つづける」を指さした。自分で選べると、肩が少し下がった。' },
      { needs:'earmuff', kind:'prevent', st:3,
        text:'「イヤーマフ、使う？」と机のそばを指さす',
        eff:{calm:9,engage:6}, cls:{calm:0,engage:0},
        res:'{name}さんは自分でつけて、また手を動かしはじめた。' },
      { needs:null, kind:'onsite', st:7, min:3,
        text:'教室のすみの静かなところで、となりに座る',
        eff:{calm:9,engage:-2}, cls:{calm:0,engage:0},
        res:'並んで座っていると、{name}さんは自分から席に戻った。' },
      { needs:null, kind:'bad', st:6,
        text:'「どうしたの？ 何かあった？」と、その場で聞く',
        eff:{calm:-8,engage:0}, cls:{calm:0,engage:0},
        res:'{name}さんは首を小さく横に振った。みんなのいるところで聞かれると、答えられなくなる。' },
    ],
    gym:{
      text:'{name}さんが体育館のかべぎわで肩をすくめ、足元を見ている。',
      choices:[
        { needs:'piccard', kind:'prevent', st:3,
          text:'首から下げた絵カードを見せ、「やすむ／つづける／せんせいと いっしょ」から選んでもらう',
          eff:{calm:16,engage:6}, cls:{calm:0,engage:0},
          res:'{name}さんは「せんせいと いっしょ」を指さした。となりに並んで立つと、肩が少し下がった。' },
        { needs:null, kind:'onsite', st:5,
          text:'かべぎわの{name}さんのとなりに、何も言わずに並んで立ち、「じゅんばんは さいごで いいよ」とだけ伝える',
          eff:{calm:9,engage:3}, cls:{calm:0,engage:0},
          res:'{name}さんは小さくうなずき、列のいちばんうしろについた。人の輪のまんなかに行かなくていいと分かると、足が動いた。' },
        { needs:'earmuff', kind:'prevent', st:3,
          text:'持ってきておいたイヤーマフを、「つかう？」と見せる',
          eff:{calm:9,engage:6}, cls:{calm:0,engage:0},
          res:'{name}さんは自分でつけて、列のはしに戻った。' },
        { needs:null, kind:'bad', st:6,
          text:'「いっしょに やろう。たのしいよ」と、みんなの輪のほうへ手まねきする',
          eff:{calm:-8,engage:0}, cls:{calm:0,engage:0},
          res:'{name}さんはかべぎわから動かなかった。人の多いほうへ呼ばれるほど、足は止まる。' },
      ],
    },
  },
  {
    id:'C-kei', who:'kei', title:'ようすを見に行く',
    text:'{name}さんの手が、さっきから同じところで止まっている。',
    choices:[
      { needs:'taskbox', kind:'prevent', st:3,
        text:'個別課題ボックスから、量を減らしたものに替える',
        eff:{calm:9,engage:10}, cls:{calm:0,engage:0},
        res:'「これなら」と言って、{name}さんはすぐに書きはじめた。' },
      { needs:'bigbook', kind:'prevent', st:3,
        text:'拡大教科書の同じページを開いて、そっと横に置く',
        eff:{calm:9,engage:6}, cls:{calm:0,engage:0},
        res:'{name}さんは少し見てから、指でおさえながら読みはじめた。使うかどうかは、本人が決めた。' },
      { needs:null, kind:'onsite', st:7, min:3,
        text:'となりで、いまやることを1つだけ一緒にやる',
        eff:{calm:9,engage:6}, cls:{calm:0,engage:0},
        res:'1つ一緒にやると、{name}さんは次から自分で手を動かしはじめた。' },
      { needs:null, kind:'bad', st:6,
        text:'「分からないところは、聞いてね」と声をかけて離れる',
        eff:{calm:-8,engage:-3}, cls:{calm:0,engage:0},
        res:'{name}さんはうなずいたが、聞きには来なかった。困ると手が止まる子は、自分からは言わない。' },
    ],
    gym:{
      text:'{name}さんが自分の番でも動かず、周りの子を見くらべている。',
      choices:[
        { needs:null, kind:'onsite', st:5,
          text:'{name}さんの前で、1回やって見せる',
          eff:{calm:9,engage:6}, cls:{calm:0,engage:0},
          res:'見本を見ると、{name}さんは同じように動いた。言われるより、見るほうが分かる。' },
        { needs:null, kind:'onsite', st:7, min:3,
          text:'となりについて、1回いっしょに動く',
          eff:{calm:9,engage:6}, cls:{calm:0,engage:0},
          res:'{name}さんは1回で動き方をつかんだ。体で一度たどると、次からは自分で動ける。' },
        { needs:null, kind:'bad', st:6,
          text:'「さっき説明したとおりだよ」と声をかける',
          eff:{calm:-8,engage:-3}, cls:{calm:0,engage:0},
          res:'{name}さんはうなずいたが、その場から動かなかった。説明をもう一度と、自分からは頼めない。' },
      ],
    },
  },
  {
    id:'C-sou', who:'sou', title:'ようすを見に行く',
    text:'{name}さんが、時計と教室のスピーカーを交互に見ている。',
    choices:[
      { needs:'timetimer', kind:'prevent', st:3,
        text:'タイムタイマーで、この時間の残りを見せる',
        eff:{calm:16,engage:6}, cls:{calm:0,engage:0},
        res:'赤い面と時計を見くらべて、{name}さんは残りの分を声に出して数え、前を向いた。' },
      { needs:'earmuff', kind:'prevent', st:3,
        text:'イヤーマフを、机の上に出しておく',
        eff:{calm:9,engage:0}, cls:{calm:0,engage:0},
        res:'すぐにはつけなかったが、手元にあると分かると、{name}さんはスピーカーを見なくなった。' },
      { needs:null, kind:'onsite', st:7, min:3,
        text:'次の大きな音が何時何分に鳴るかを、時計で一緒に確かめる',
        eff:{calm:16,engage:3}, cls:{calm:0,engage:0},
        res:'{name}さんは時計を読んで、次のチャイムの時刻を自分で言った。鳴る時刻が分かれば、まだ平気でいられる。' },
      { needs:null, kind:'bad', st:6,
        text:'「音は気にしないで、目の前のことに集中しよう」と声をかける',
        eff:{calm:-8,engage:0}, cls:{calm:0,engage:0},
        res:'{name}さんは「きになる」と声を大きくした。気にしないように言われるほど、音のことを考える。' },
    ],
    gym:{
      text:'{name}さんが、笛を持つ先生の手と時計を交互に見ている。',
      choices:[
        { needs:'earmuff', kind:'prevent', st:3,
          text:'持ってきておいたイヤーマフを、「列で まつ あいだ、つかう？」と見せる',
          eff:{calm:16,engage:6}, cls:{calm:0,engage:0},
          res:'{name}さんは列で待つあいだだけつけて、自分の番で外した。' },
        { needs:null, kind:'onsite', st:5,
          text:'「つぎの 合図は、この じゅんばんが おわる とき」と言って、おわる時刻をホワイトボードに書く',
          eff:{calm:9,engage:3}, cls:{calm:0,engage:0},
          res:'{name}さんは時計とボードを見くらべ、残りの分を自分で数えた。鳴る時が分かれば、まだ平気でいられる。' },
        { needs:null, kind:'bad', st:6,
          text:'「笛は 合図だから、がまんしてね」と声をかける',
          eff:{calm:-8,engage:-3}, cls:{calm:0,engage:0},
          res:'{name}さんは「ふえ、うるさい」と声を大きくし、耳をおさえたまま列のうしろへ下がった。' },
      ],
    },
  },
  {
    id:'C-mei', who:'mei', title:'ようすを見に行く',
    text:'{name}さんが、机の上で手をぎゅっと組み 顔をふせている。',
    choices:[
      { needs:'blanket', kind:'prevent', st:3,
        text:'ふわふわの毛布を、{name}さんの手の届くところに置く',
        eff:{calm:16,engage:0}, cls:{calm:0,engage:0},
        res:'しばらくして、{name}さんは毛布のはしを自分の指でつまんでいた。かけてあげなくても、そこにあれば使える。' },
      { needs:'piccard', kind:'prevent', st:3,
        text:'絵カードを机にそっと置く',
        eff:{calm:16,engage:-2}, cls:{calm:0,engage:0},
        res:'{name}さんは「やすみたい」を指さした。うなずいて静かなすみを指すと、{name}さんは自分でそこへ移り、少しして戻ってきた。' },
      { needs:'cooldown', kind:'prevent', st:3, cool:true,
        text:'クールダウンスペースを指さして、「つかって いいよ」とだけ伝える',
        eff:{calm:9,engage:-3}, cls:{calm:0,engage:0},
        res:'{name}さんは少し考えてから、自分で仕切りの中に入った。\n{min}分たったら、自分で出てくる。' },
      { needs:null, kind:'onsite', st:7, min:3,
        text:'教室のすみの静かなところを指さして、行くかどうかはまかせる',
        eff:{calm:9,engage:-2}, cls:{calm:0,engage:0},
        res:'{name}さんは自分で教室のすみへ移り、しばらくして席に戻った。' },
      { needs:null, kind:'bad', st:6,
        text:'「だいじょうぶ？」と、肩にそっと手をおく',
        eff:{calm:-12,engage:0}, cls:{calm:0,engage:0},
        res:'{name}さんは肩をすくめて、さらに顔をふせた。人にさわられるのは、やさしい手でもつらい。' },
    ],
    gym:{
      text:'{name}さんが、体育館のすみでひざをかかえ顔をふせている。',
      choices:[
        { needs:'piccard', kind:'prevent', st:3,
          text:'首から下げた絵カードを、{name}さんの見えるところに出す',
          eff:{calm:16,engage:0}, cls:{calm:0,engage:0},
          res:'{name}さんは「やすみたい」を指さした。うなずいて入口のそばを指すと、自分でそこへ移り、しばらくして列に戻った。' },
        { needs:null, kind:'onsite', st:5,
          text:'授業の始めに決めた休む場所（入口のそば）を指さして、行くかどうかはまかせる',
          eff:{calm:9,engage:0}, cls:{calm:0,engage:0},
          res:'{name}さんは少しして、自分でそこへ移った。場所が決まっていると、行くかどうかを自分で決められる。' },
        { needs:null, kind:'bad', st:6,
          text:'「だいじょうぶ？」と、となりにしゃがんで顔をのぞきこむ',
          eff:{calm:-8,engage:0}, cls:{calm:0,engage:0},
          res:'{name}さんはさらに顔をふせた。近くから見られるのも、いまはつらい。' },
      ],
    },
  },
  {
    id:'C-rin', who:'rin', title:'ようすを見に行く',
    text:'{name}さんが、いすを前後にゆらしながらドアを見ている。',
    choices:[
      { needs:'timetimer', kind:'prevent', st:3,
        text:'タイムタイマーで、この活動の残りを見せる',
        eff:{calm:16,engage:6}, cls:{calm:0,engage:0},
        res:'{name}さんはタイマーを自分の机の前に引き寄せ、「あと ちょっと」と座り直した。' },
      { needs:'sticker', kind:'prevent', st:3,
        text:'朝に決めた「ここまでやったら 1まい」の台紙を見せる',
        eff:{calm:5,engage:10}, cls:{calm:0,engage:0},
        res:'{name}さんはビュンタのシールを数えて、「あと 2まいで、からだ うごかす じかん」と言った。' },
      { needs:'schedule', kind:'prevent', st:3,
        text:'スケジュールの前で、次の予定を一緒に指でたどる',
        eff:{calm:9,engage:3}, cls:{calm:0,engage:0},
        res:'次のカードを指でおさえると、{name}さんはドアを見るのをやめた。' },
      { needs:null, kind:'onsite', st:7, min:2,
        text:'配りものや黒板消しなど、教室の中の用事を頼む',
        eff:{calm:9,engage:6}, cls:{calm:0,engage:0},
        res:'用事を終えると、{name}さんは自分から席に戻った。体を動かすと、座る用意ができる。' },
      { needs:null, kind:'bad', st:6,
        text:'「もう少しだから、座っていようね」と声をかける',
        eff:{calm:-8,engage:-3}, cls:{calm:0,engage:0},
        res:'{name}さんはいったん座ったが、すぐにまた体がゆれはじめた。「もう少し」は、目に見えない。' },
    ],
    gym:{
      text:'{name}さんが、順番の列からはみ出してゴールを見ている。',
      choices:[
        { needs:'schedule', kind:'prevent', st:3,
          text:'持ち歩き用の体育の流れのカードで、いまのところを指でおさえ、列の前に何人いるかを一緒に数える',
          eff:{calm:9,engage:6}, cls:{calm:0,engage:0},
          res:'{name}さんは「つぎの つぎ」と言って、列に戻った。' },
        { needs:null, kind:'onsite', st:5,
          text:'コートの外に出たボールや、使い終わった用具を集める係を頼む',
          eff:{calm:9,engage:10}, cls:{calm:0,engage:0},
          res:'{name}さんは走って用具を集め、自分の番にはすぐ戻ってきた。' },
        { needs:null, kind:'bad', st:6,
          text:'「ならんで まってなさい」と列に戻す',
          eff:{calm:-8,engage:-3}, cls:{calm:0,engage:0},
          res:'{name}さんは列に戻ったが、足ぶみが止まらなかった。待つあいだに何をすればいいかが、分からない。' },
      ],
    },
  },
];

// ふさぎ込んでいない子の名前を押したときに出る対応。こちらから動く唯一の手で、体力を使う。
// 安心感は1分に CALM_PER_MIN ずつ落ちていくので、待っているだけでは間に合わない。
export const CHECKIN_EVENT = {
  title: 'ようすを見に行く',
  text: '{name}さんのところへ行くと、肩にぎゅっと力が入っている。',
  choices: [
    { needs:'timetimer', kind:'prevent', st:3,
      text:'タイムタイマーを見せて、「ここまでやったら おわり」と区切る',
      eff:{calm:12,engage:6}, cls:{calm:1,engage:1},
      res:'終わりが見えると、{name}さんの肩から力が抜けた。' },
    { needs:null, kind:'onsite', st:5,
      text:'そばでひとこと、「ここまで できてるね」と見たままを言う',
      eff:{calm:7,engage:4}, cls:{calm:0,engage:0},
      res:'{name}さんは小さくうなずいた。見てもらえている、というだけで少し戻る。' },
    { needs:null, kind:'onsite', st:6, min:3,
      text:'となりについて、いっしょに進める',
      eff:{calm:14,engage:9}, cls:{calm:0,engage:-2},
      res:'3分つきそうと、{name}さんの手が動き出した。そのぶん、ほかの子からは目が離れた。' },
    { needs:'cooldown', kind:'prevent', st:3, cool:true,
      text:'「すこし 休んでこようか」と、クールダウンスペースをすすめる',
      eff:{calm:10,engage:-6}, cls:{calm:0,engage:0},
      res:'{name}さんは うなずいて、仕切りの中に入った。\n{min}分たったら、自分で出てくる。' },
    { needs:null, kind:'bad', st:2,
      text:'「がんばってるね、その調子」と遠くから声をかける',
      eff:{calm:-10,engage:-4}, cls:{calm:0,engage:0},
      res:'{name}さんはこちらを見なかった。だれに言ったのか、分からない声だった。' },
  ],
};

// ふさぎ込んでいる子の名前を押したときに出る対応。
// 離席とちがって、むこうからは呼んでくれない。気づいて声をかけた人だけが出会える。
export const WITHDRAW_EVENT = {
  title: 'ふさぎ込んでいる',
  text: '{name}さんは鉛筆も持たず、机に伏せたままじっとしている。',
  choices: [
    { needs:'taskbox', kind:'prevent', st:4,
      text:'個別課題ボックスから、いまできる量のものを出して そっと置く',
      eff:{calm:30,engage:26}, cls:{calm:0,engage:0},
      res:'{name}さんは顔を上げ、1問だけ書いた。できる量が見えると、手が動く子だった。' },
    { needs:null, kind:'onsite', st:6, min:3,
      text:'となりにしゃがんで、何も言わずに3分いっしょにいる',
      eff:{calm:24,engage:14}, cls:{calm:0,engage:-1},
      res:'3分して、{name}さんは小さくうなずいた。ことばより、そこにいることのほうが届いた。' },
    { needs:null, kind:'onsite', st:5,
      text:'「どうしたの」と理由をたずねる',
      eff:{calm:8,engage:6}, cls:{calm:0,engage:0},
      res:'{name}さんは首を横に振った。理由を言えるなら、もう言っている。' },
    { needs:'cooldown', kind:'prevent', st:3, cool:true,
      text:'「むこうで すこし休もうか」と、クールダウンスペースへさそう',
      eff:{calm:12,engage:0}, cls:{calm:0,engage:0},
      res:'{name}さんは黙って立ち上がり、仕切りの中に入った。\n{min}分たったら、自分で出てくる。' },
    { needs:null, kind:'bad', st:4,
      text:'いまは置いておき、ほかの子を見る',
      eff:{calm:-6,engage:0}, cls:{calm:0,engage:0},
      res:'{name}さんはそのまま伏せていた。声を上げない子は、いちばん後まわしになりやすい。' },
  ],
};

// クールダウンスペースにいる子の名前を押したときに出る対応。
// 中にいるあいだ参加度は落ちつづけるので、いつ戻すかを決めるのはプレイヤー。
// 決めた時間より早く戻すこともできるが、切り上げたぶん本人の安心感は下がる。
export const COOL_EVENT = {
  title: 'クールダウンスペースにいる',
  text: '{name}さんは仕切りの中で息が落ち着いてきたが、手は止まったまま。',
  choices: [
    { needs:null, kind:'onsite', st:4, back:true,
      text:'「そろそろ もどろうか」と声をかけて、席へさそう',
      eff:{calm:-7,engage:12}, cls:{calm:0,engage:0},
      res:'{name}さんは仕切りから出て、席に戻った。\n休みを切り上げたぶん、気持ちは少し下を向いている。' },
    { needs:null, kind:'onsite', st:2,
      text:'「あと すこし いていいよ」と、残りの時間を伝える',
      eff:{calm:8,engage:0}, cls:{calm:0,engage:0},
      res:'{name}さんは小さくうなずいた。休むことにも終わりが見えると、安心して休める。' },
    { needs:null, kind:'bad', st:3, back:true,
      text:'「みんな やってるよ」と、いま戻るように言う',
      eff:{calm:-18,engage:5}, cls:{calm:0,engage:0},
      res:'{name}さんは立ち上がったが、顔は下を向いたままだった。\n休んだことが、よくないことになってしまった。' },
  ],
};

// パニックのときに出る対応。means はその手段の名前で、一度使うと二度目は選べない
export const PANIC_EVENT = {
  title: 'パニック',
  text: '{name}さんが床にうずくまり、耳をふさいで大きな声を上げている。',
  choices: [
    { means:'t2', kind:'onsite', st:12,
      text:'支援員（T2）に頼んで、別室へ連れて行ってもらう',
      eff:{calm:0,engage:0}, cls:{calm:2,engage:0},
      res:'T2が {name}さんに付き添って教室を出た。\n教室は静かになったが、T2はもう戻ってこない。次に同じことが起きても、頼める人はいない。' },
    { means:'cooldown', needs:'cooldown', kind:'onsite', st:9,
      text:'クールダウンスペースで、授業の終わりまで過ごしてもらう',
      eff:{calm:0,engage:0}, cls:{calm:1,engage:0},
      res:'{name}さんは仕切りの中で、授業の終わりまで過ごすことになった。\nこの場所はもう ふさがっている。' },
    // その子を動かすのではなく、まわりを動かす。教室に残れるが、授業は一度止まる。
    { means:'quiet', kind:'prevent', st:14,
      text:'ほかの子を廊下へ出し、この子の まわりを静かにする',
      eff:{calm:34,engage:0}, cls:{calm:0,engage:-9},
      res:'ほかの5人が廊下に出て、教室には {name}さんだけが残った。\n人の気配が消えると、声はだんだん小さくなった。\n{name}さんは教室にいられたが、授業はここで一度 止まった。この手はもう使えない。' },
  ],
};

export const CLEAR_LINE = 60;   // 安心感・参加度の両方がこの値以上でクリア
// 1日のランク（2026-12-12 ユーザー指定）。安心感・参加度の**両方**がこの値以上で、そのランク。
// どれにも届かない日と、途中のゲームオーバーは D。得点の数字は画面に出さない（ランクだけ）
export const GRADES = [
  { g:'S', line:70, label:'よく整った教室' },
  { g:'A', line:60, label:'おおむね安心して過ごせた' },
  { g:'B', line:50, label:'ところどころ立て直しが必要' },
  { g:'C', line:40, label:'立て直しが必要' },
];
export const GRADE_D = { g:'D', label:'きびしい1日', over:'ゲームオーバー' };
export const STAMINA_MAX = 100; // 先生の体力
// 対応1回あたりの体力の減りにかける倍率。体験版（85分・できごと6件）は 1.0。
// 1日370分・できごと28件では 0.35（2026-12-09 段4）。14件に半減したので 0.55（2026-12-25）。ふつうに遊ぶと帰りの会で体力10前後
export const STAMINA_COST_RATE = 0.55;
// 時間だけで減る体力（1分あたり）。体験版（85分）は 0.12 で1日−10。1日370分でも−11 になるよう 0.03（2026-12-09 段4）
export const STAMINA_PER_MIN = 0.03;

// ===== チュートリアル（最初に出る説明。文面を直すのはここだけでよい）=====
// fig は src/tutorial.js が描く図の名前。points は箇条書き（<b> が使える）。
export const TUTORIAL = [
  {
    fig: 'aim',
    title: 'あなたは、支援学級の担任です',
    lead: '自閉症・情緒障害 特別支援学級の担任として、6人の子どもの「登校から帰りの会までの1日」を進めます。',
    points: [
      'ねらいは、困ったことを<b>起こさせない</b>ことではありません。起きたときに、その子が<b>自分で立て直せる</b>ようにしておくことです。',
      `<b>安心感は、だれでも 1分に${CALM_DROP}ずつ下がります。</b>1日（${DAY_MINUTES}分）で−${Math.round(CALM_DROP * DAY_MINUTES)}。学校にいるだけで気を張っているからです。上げられるのは、できごとへの<b>対応</b>、こちらから<b>見に行くこと</b>、そして<b>休けい</b>だけです。`,
      'この教室の子は、<b>音・人の動き・急な変更・課題の量・切り替え</b>のどれかが苦手です。だれが何を苦手とするかは、一人ひとり違います。',
      'うまくいった日は、たいてい<b>朝の準備で決まっています。</b>それを手で動かして確かめるのが、このゲームです。',
    ],
  },
  {
    fig: 'layout',
    title: '画面の見かた',
    lead: '画面は4つに分かれています。',
    points: [
      '<b>① 上のバー</b>…… 時計、クラス全体の<b>安心感・参加度</b>、そして<b>先生の体力</b>。一時停止と2倍速もここです。時間割・置いた支援・音・この説明は、右上の<b>☰</b>の中にあります。',
      '<b>② 教室</b>…… 子どものようすが見えます。席にいるのか、立ち歩いているのか、休んでいるのか。',
      '<b>③ 右のパネル</b>…… 準備のあいだは6人の一覧（支援カードは ② の場所に並びます）、始まってからは一人ひとりの<b>安心感</b>。<b>名前を押すとプロフィール</b>と参加度が出ます。',
      '<b>④ セリフ欄</b>…… できごとの説明と、えらべる対応が出ます。',
    ],
  },
  {
    fig: 'prep',
    title: '① 準備フェーズ：先に支援を置く',
    lead: `子どもが登校してくる前に、教室へ支援を用意します。置けるのは ${PREP_POINTS} ポイントぶんまでです。`,
    points: [
      `置いた支援は<b>その日ずっと効きます。</b>1分${CALM_DROP}の下がりは消せませんが、<b>その時間ならではの負担</b>（登校の混雑、急な変更、課題の多さ…）を減らします。それに加えて、<b>合う子の安心感をゆっくり戻しつづけます。</b>さらに、できごとのときに<b>強い対応が選べるようになり、先生の体力も減りません。</b>`,
      `<b>「保護者から申請」の札がある${REQUESTS.length}枚</b>は、合理的配慮の申し出を受けて、<b>本人・保護者と話し合い、用意すると決めたもの</b>です。決めたことなので、<b>用意しないと、おわりの成績で1つにつき${REQUEST_LOSS}点（ランク1つぶん）引かれます。</b>`,
      '残りのポイントで、だれのどの苦手に備えるかを選びます。<b>6人ぜんいんぶんは置けません。</b>プロフィールを読んで決めてください。',
      '置いていない支援は、できごとのときに<b>「用意していれば 選べた」</b>と下に出ます。それが、次に置くものの手がかりです。',
    ],
  },
  {
    fig: 'event',
    title: '② 1日がはじまる：できごとが起きたら選ぶ',
    lead: '「とうこうを むかえる」を押すと時間が自動で進み、できごとが起きるとそこで止まります。',
    points: [
      '<b>緑の札</b>がついた選択肢は、<b>準備した支援が使える手</b>です。用意していない支援は、下に「用意していれば 選べた」と出ます。',
      '選んだあと、その子の安心感・参加度がどう動いたかが出ます。<b>まわりの子にも小さく伝わります。</b>',
      '正解がひとつだけ、とは限りません。<b>その場でしのげても、先生の体力は確実に減ります。</b>',
    ],
  },
  {
    fig: 'callon',
    title: '③ こちらから、見に行く',
    lead: 'できごとを待っているだけでは、落ちていく安心感に追いつきません。子どもの名前を押して、その子のところへ行きます。',
    points: [
      '<b>これが、こちらから打てる唯一の手です。</b>プロフィールの下に「ようすを見に行く」が出ます。',
      '同じ子には<b>5分あけないと</b>続けて行けません。そして<b>1回ごとに先生の体力が減ります。</b>だれに使うかが、この教室のいちばん難しい判断です。',
      'ふさぎ込んでいる子は<b>呼んでくれません。</b>気づいて名前を押した人だけが、その子に会えます。',
      '<b>離席している子</b>には、<b>2分おきに</b>何度でも行けます。行けないときは、理由が出ます。',
      'スマホでは、子どもの一覧は下に横並びで出ます。<b>教室の中の子を直接タップ</b>しても開きます。',
      'クールダウンスペースで休んでいる子にも行けます。<b>席へさそえば早く戻せます</b>が、休みを切り上げたぶん<b>本人の安心感は下がります。</b>',
    ],
  },
  {
    fig: 'break',
    title: '④ 崩れていく順番',
    lead: '安心感が下がりきると、子どもは段階を追って崩れます。どう崩れるかは、その子によって違います。',
    points: [
      '<b>30を切ると離席</b>（ハルト・ソウ・リン）。立った瞬間に<b>全員が −5</b>。それで30を切った子も崩れます（<b>連鎖</b>）。必ず対応を求められます。',
      '<b>30を切るとふさぎ込み</b>（ユイ・ケイ・メイ）。ほかの子に影響はありませんが<b>参加度は0</b>になり、<b>呼んでくれません。</b>',
      '離席している子が<b>10を切るとパニック</b>。参加度0、<b>ほかの子が −10</b>。',
      'パニックの手段は<b>別室（T2）</b>・<b>クールダウン（終わりまで）</b>・<b>まわりを動かす</b>（ほかの子を廊下へ出す）の3つだけ。<b>どれも1回きり</b>で、尽きたらゲームオーバーです。',
    ],
  },
  {
    fig: 'stamina',
    title: '⑤ 先生の体力と、時間のかかる対応',
    lead: '先生の体力は、こまかく個別に動くほど減っていきます。1日ぶんの体力は100しかありません。',
    points: [
      '体力が<b>35を切ると、同じ対応でも効きが悪くなります。</b>18を切るとさらに落ちます。最後の成績にも響きます。',
      '「<b>5分つきそう</b>」のような対応をえらぶと、<b>そのぶん時計が進みます。</b>その間あなたは他の子を見られません。',
      '「<b>クールダウンスペースで休ませる</b>」は、<b>5／10／15分</b>から選びます。長いほど落ち着きますが、<b>そのあいだ参加度は落ちつづけます。</b>先生の時計は進みません。',
    ],
  },
  {
    fig: 'result',
    title: '⑥ おわりの成績',
    lead: '帰りの会が終わると、ふりかえりが出ます。',
    points: [
      '<b>S〜D のランク</b>が出ます。<b>安心感と参加度の両方が 70 以上で S</b>、60 以上で A、50 以上で B、40 以上で C。どちらか一方だけ高くても上がりません。申請のあった配慮を用意しなかった日は、減点したあとの数で決まります。',
      'どれにも届かない日と、途中の<b>ゲームオーバーは D</b> です。',
      '選んだ対応が1件ずつ残ります。<b>予防が効いた／その場でしのいだ／つらくさせた</b>の3つに分かれます。',
      '<b>「この結果になった理由」</b>も出ます。置いていれば選べた支援や、支援が合っていなかった子、体力の使いすぎを、ことばで返します。',
      'パニックに打つ手が残っていなければ、その場で<b>ゲームオーバー</b>。授業はそこで止まります。',
      '何度でもやり直せます。<b>同じ6人で、置く支援だけを変えて</b>くらべてみてください。',
    ],
  },
];
