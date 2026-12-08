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
  { from:220, to:265, label: 'きゅうしょく', kind: 'lunch',  cut: '配ぜんと食事。においと音が重なる時間' },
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
      nigate:'急な予定の変更。「あとでね」が分からない',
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
      tsutae:'小さな声で言う。聞き取りづらいことがある',
    },
  },
  {
    id:'kei', name:'ケイ', seat:[6.9,3.0],
    look:{ skin:'#EFC79C', hair:'#2E2420', style:'bob', shirt:'#8CC084' },
    calm:72, engage:56, traits:['difficult','read'], hard:'withdraw',
    profile:{
      suki:'ブロック。手を動かす作業は長く続く',
      nigate:'長い文の問題。字をたくさん書くこと',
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
      nigate:'大きな音。とくにチャイムと校内放送',
      ochitsuku:'耳をふさぐ。静かな場所に移って数を数える',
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
      ochitsuku:'暗くて静かな場所で、少し横になって休む',
      tsutae:'顔をふせる。声は出さない',
    },
  },
  {
    id:'rin', name:'リン', seat:[6.9,5.0],
    look:{ skin:'#EEC49B', hair:'#6B4423', style:'pony', shirt:'#5FAE6E' },
    calm:66, engage:62, traits:['transition','change','wait','motivation'], hard:'away',
    profile:{
      suki:'体を動かすこと。走るのが速い',
      nigate:'見通しがないこと。待つ時間',
      ochitsuku:'次の予定を自分の目で見て確かめる',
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
// heal: 置いてあるだけで、合った子の安心感を1分あたりこれだけ戻す。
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
    desc:'1日の流れを絵で貼る。次に何があるか自分で確かめられる' },
  { id:'earmuff', name:'イヤーマフ', cost:1, tags:['sound'], heal:0.115, spot:[2.2,3.0], where:'any',
    img:'card_earmuff.png', short:'苦手な音を自分で遮る',
    desc:'机のそばに置く。苦手な音を自分で遮れる' },
  { id:'cooldown', name:'クールダウンスペース', cost:2, tags:['sound','crowd'], heal:0.085, spot:[8.6,4.9], where:'class',
    img:'card_cooldown.png', short:'つらいときに休める場所',
    desc:'仕切りとクッションの休憩場所。3人まで入れる。つらくなったら自分で避難できる' },
  { id:'timer', name:'タイマー', cost:1, tags:['transition'], heal:0.115, spot:[2.3,6.4], harm:['mei'], where:'class',
    img:'card_timer.png', short:'終わりを音で知らせる',
    desc:'決めた時刻になると、音で終わりを知らせる。終わりが分かると切り替えやすい' },
  { id:'seat', name:'座席の変更', cost:1, tags:['crowd','sound'], heal:0.115, spot:[8.5,3.0], where:'class',
    img:'card_seat.png', short:'刺激の少ない席に移す',
    desc:'刺激の少ない位置へ移す。人の動きが目に入りにくくなる' },
  { id:'taskbox', name:'個別課題ボックス', cost:2, tags:['difficult'], heal:0.13, spot:[1.5,2.2], where:'study',
    img:'card_taskbox.png', short:'その子に合う量の課題',
    desc:'その子の量と難しさに合わせた課題を用意しておく' },
  { id:'timetimer', name:'タイムタイマー', cost:2, tags:['transition','wait'], heal:0.13, spot:[2.0,4.3], where:'class',
    img:'card_timetimer.png', short:'残り時間が色の面で見える',
    desc:'時間の残りが、色の面で見えるタイマー。あとどれくらいかが目で分かると、待つことや切り替えに見通しが持てる' },
  { id:'blanket', name:'ふわふわの毛布', cost:1, tags:['sensory'], heal:0.115, spot:[8.7,6.45], where:'class',
    img:'card_blanket.png', short:'ふれると落ち着く',
    desc:'やわらかい小さな毛布。手の届くところに置いておき、使うかどうかは本人にまかせる' },
  { id:'piccard', name:'絵カード', cost:2, tags:['express'], heal:0.13, spot:[1.5,6.4], where:'any',
    img:'card_piccard.png', short:'指さしで気持ちを伝える',
    desc:'やすみたい・てつだって・いや などを、指さしで伝えるカード。1日の流れを貼る絵カードスケジュールとは別のもの' },
  { id:'sticker', name:'好きなキャラクターのシール', cost:1, tags:['motivation'], heal:0.115, spot:[6.0,1.3], where:'class',
    img:'card_sticker.png', short:'がんばりが目に見える',
    desc:'子どもごとの好きなキャラクターのシール。朝に本人と決めた「ここまでやったら1まい」の台紙' },
  { id:'promise', name:'約束カード', cost:2, tags:['rule'], heal:0.13, spot:[2.9,1.4], where:'any',
    img:'card_promise.png', short:'決まりと順番を確かめる',
    desc:'クラスの約束（3つ）を絵と短い文で貼ったカード。朝にみんなで確かめておき、困ったときに一緒に見直す' },
  { id:'bigbook', name:'拡大教科書', cost:2, tags:['read'], heal:0.13, spot:[7.2,6.6], where:'study',
    img:'card_bigbook.png', short:'字が大きく、行の間が広い',
    desc:'字を大きく、行の間を広げた教科書（年度はじめに用意しておいたもの）。字の多いページでも、どこを読むか追いやすい' },
];
export const PREP_POINTS = 8;

// ===== 交流学級（plan-v1 §4-2 の5b、指示書 I-03）=====
// その子は from〜to の分、教室にいない（できごとも起きず、安心感・参加度も止まる。席は空く）。
// after：そのできごとを閉じた時点（選んだ手に leave:n があれば n 分後）から出る。そのできごとが出なかった回は from から。
// 崩れている最中（離席・クールダウン中など）は、落ち着いてから出る。
export const KOURYU_MIN_LEFT = 3;   // 窓の残りがこれより短ければ出ていかない（落ち着くのを待っていた子が、0.1分だけ出て戻るのを防ぐ）
export const KOURYU = [
  { who:'haruto', from: 95, to:125 },
  { who:'yui',    from:315, to:350, after:'N16' },
];

// ===== イベント（お試し版は6件。子ども1人につき1件）=====
// id:    できごとの番号（docs/scenario/design.md §4 の E1・N1…）。出したかどうかはこれで区別する（同じ時刻の2件も両方出る）
// requires: その支援を置いていない回は、このできごとを出さない（出したことにする。N17）
// who:   交流学級に行っている子のできごとは出さない（出したことにする）
// kind:  prevent = 準備した支援を使う / onsite = その場の工夫 / bad = 考えるきっかけ用の不適切な対応
// needs: その選択肢が前提にしている支援ID（置いていなければ、選択肢には出るが押せない）。
//        ただし bad で needs 付き（置いてあるが使い方がよくない手）は、置いていない回には出さず、「あれば選べた」にも数えない
// st:    先生の体力の減り。こまかく個別に動くほど大きい
// min:   その対応にかかる時間（分）。時計がその分だけ進む
// cool:  true なら、クールダウンスペースへ送る（何分いてもらうかは、選んだあとに決める）
export const EVENTS = [
  {
    id:'E1', at: 5, who:'rin', title:'教室に入らず廊下を走る',
    text:'登校してきたリンさんが、ランドセルを背負ったまま廊下を走っている。「きょう、たいいく？ たいいく？」と聞きながら、教室の前を何度も往復している。',
    choices:[
      { needs:'schedule', kind:'prevent', st:3, text:'スケジュールの前まで一緒に行き、今日の順番を指でたどる',
        eff:{calm:14,engage:10}, cls:{calm:3,engage:2},
        res:'リンさんは絵カードを上から順に指でたどり、「たいいく、ない」と言って荷物を片づけに行った。' },
      { needs:null, kind:'onsite', st:9, min:3, text:'廊下で追いつき、今日の予定を口で説明する',
        eff:{calm:7,engage:4}, cls:{calm:0,engage:0},
        res:'3分ほど話して教室に入ったが、そのあいだ他の子の登校を見られなかった。' },
      { needs:null, kind:'bad', st:6, text:'「走らない。先に片づけなさい」と止める',
        eff:{calm:-11,engage:-7}, cls:{calm:-2,engage:-1},
        res:'リンさんは立ち止まったが、そのまま廊下にしゃがみこんでしまった。' },
      { needs:null, kind:'onsite', st:5, text:'黒板に今日の流れを大きく書き、入ってきた子から読めるようにする',
        eff:{calm:10,engage:7}, cls:{calm:4,engage:3},
        res:'リンさんは黒板を見て自分で席についた。ハルトさんも「1じかんめ、こくご」と確かめていた。' },
    ],
  },
  {
    id:'E2', at: 13, who:'mei', title:'くつ箱の前で動けない',
    text:'くつ箱の前が登校してきた子で混み合っている。メイさんは少し離れたところで立ち止まり、上ばきを持ったまま顔をふせている。',
    choices:[
      { needs:'cooldown', kind:'prevent', st:3, cool:true,
        text:'クールダウンスペースで待ってから、空いたころへ行ってもらう',
        eff:{calm:13,engage:6}, cls:{calm:1,engage:0},
        res:'仕切りの中で人がはけるのを待ち、メイさんは自分で上ばきをはいて教室に入った。\n{min}分たったら、自分で出てくる。' },
      { needs:'seat', kind:'prevent', st:4, text:'先に教室へ入り、変更した窓側の席で荷物を片づけてもらう',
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
    id:'E3', at: 24, who:'haruto', title:'予定の変更を聞いて固まる',
    text:'朝の会。「今日の3時間目は、体育館が使えないので教室でやります」と伝えたところ、ハルトさんが「たいいくかん、いく。きょう、いく」と早口になった。',
    choices:[
      { needs:'schedule', kind:'prevent', st:3, text:'スケジュールのカードを一緒に貼り替え、変わったことを目で見せる',
        eff:{calm:14,engage:10}, cls:{calm:3,engage:2},
        res:'ハルトさんは貼り替えを自分の目で見て、「きょうは、きょうしつ」と言い直した。' },
      { needs:null, kind:'onsite', st:7, text:'「いつなら体育館に行けるか」をその場で紙に書いて渡す',
        eff:{calm:10,engage:7}, cls:{calm:1,engage:1},
        res:'次に行ける日が分かると落ち着いた。見通しが文字で残ると強い。' },
      { needs:null, kind:'bad', st:5, text:'「今日は仕方ないよ。がまんしよう」と伝える',
        eff:{calm:-12,engage:-8}, cls:{calm:-3,engage:-2},
        res:'ハルトさんは声を大きくして同じことをくり返した。理由より先に、変わったこと自体がつらかった。' },
      { needs:null, kind:'onsite', st:9, min:3, text:'朝の会を止めて、ハルトさんの話を最後まで聞く',
        eff:{calm:11,engage:5}, cls:{calm:-1,engage:-2},
        res:'3分かけて落ち着いたが、朝の会が押して、ほかの子が待つことになった。' },
    ],
  },
  {
    id:'E4', at: 33, who:'yui', title:'みんなの前で話せない',
    text:'朝の会の当番で、ユイさんが前に出て今日のめあてを言う番。席から立ち上がったものの、下を向いたまま黙ってしまった。教室が静まり返る。',
    choices:[
      { needs:null, kind:'onsite', st:6, text:'「席から言う？ 先生が代わりに読む？」と選べるようにする',
        eff:{calm:13,engage:11}, cls:{calm:2,engage:2},
        res:'ユイさんは席から小さな声で言った。言い方を選べると、自分で決められる。' },
      { needs:'cooldown', kind:'prevent', st:3, cool:true,
        text:'クールダウンスペースで休んでから、やるかどうか決めてもらう',
        eff:{calm:11,engage:6}, cls:{calm:1,engage:0},
        res:'仕切りの中でひと息つき、ユイさんは「やる」と小さく言った。\n{min}分たったら、自分で出てくる。' },
      { needs:null, kind:'bad', st:5, text:'「だいじょうぶ、みんな聞いてるよ」とはげます',
        eff:{calm:-13,engage:-9}, cls:{calm:-2,engage:-1},
        res:'ユイさんは固まったまま動けなくなった。「みんなが聞いている」ことが、いちばんつらかった。' },
      { needs:null, kind:'onsite', st:8, text:'ユイさんの横に立ち、一緒に声を合わせて読む',
        eff:{calm:10,engage:9}, cls:{calm:1,engage:1},
        res:'小さな声だったが最後まで言えた。ひとりでやらせない形にすると動ける。' },
    ],
  },
  {
    id:'E5', at: 52, who:'sou', title:'予告なしのチャイムが鳴る',
    text:'1時間目のとちゅう、予告なく校内放送のチャイムが鳴る。ソウさんが耳をふさいで立ち上がり、「うるさい！」と叫ぶ。',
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
    id:'E6', at: 70, who:'kei', title:'プリントの前で手が止まる',
    text:'ケイさんのプリントは1問目のままで、鉛筆を持った手が5分ほど動いていない。こちらを見ようともしない。',
    choices:[
      { needs:'taskbox', kind:'prevent', st:3, text:'個別課題ボックスから、量を減らしたプリントに替える',
        eff:{calm:10,engage:16}, cls:{calm:1,engage:3},
        res:'「これなら、できる」と言って書き始めた。終わりが見えると手が動く子だった。' },
      { needs:null, kind:'onsite', st:7, text:'今やる1問だけを指で囲んで示す',
        eff:{calm:6,engage:10}, cls:{calm:1,engage:1},
        res:'囲んだ1問は書けた。ただし次の問題でまた止まり、そのたびに声をかける必要があった。' },
      { needs:null, kind:'bad', st:5, text:'「がんばって、あと5問だよ」とはげます',
        eff:{calm:-8,engage:-10}, cls:{calm:-1,engage:-1},
        res:'ケイさんは鉛筆を置き、プリントを裏返した。残りの多さが見えたことがつらかったようだ。' },
      { needs:null, kind:'onsite', st:11, min:5, text:'隣に座り、答えを口で言ってもらって代わりに書く',
        eff:{calm:8,engage:7}, cls:{calm:0,engage:-1},
        res:'5分つきっきりで進んだ。書く負担が理由だと分かったが、他の子を見る時間はなくなった。' },
    ],
  },
];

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
export const CALM_PER_MIN = 0.5;   // 1分あたりの、全員共通の下がり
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
export const COOL_SELF_MAX = 2;        // 自力で避難できる回数。これを超えたら先生が気づくしかない
export const COOL_LINE   = 34;         // これを切ると、自分でクールダウンへ行く
export const COOL_CALM   = 2.6;        // 中にいるあいだ、1分あたり安心感が上がる量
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
  text: '{name}さんが いすを押して立ち上がり、ドアのほうへ歩き出した。\nほかの子の手も止まり、教室がざわついている。',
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

// 子どもごとの「事前の話しかけ」（C-haruto など。docs/scenario/drafts/A_r2.md §3）。段4で流し込む。
// 形：{ id, who, title, text, choices, gym:{ text, choices } }。5 たいいく の時間は gym の版を出す（無ければ ふつうの版）。
// その子の分が無ければ CHECKIN_EVENT を使う。
// ★ 下の6件は仮置き（placeholder:true、文言の頭に（仮））。書き手の C-* ができたら、この配列ごと置き換える。
//   形だけ決めてある：その子の支援を置いていれば短い時間で大きく戻る（prevent）／置いていなければ、
//   その場の手（onsite）は min 分かかって戻りも小さい（時計が進むので、そのあいだに次のできごとが来うる）。
export const PRETALK_EVENTS = [
  { id:'C-haruto', who:'haruto', placeholder:true, title:'ようすを見に行く（仮）',
    text:'（仮）{name}さんのところへ行く。いまは大きく崩れてはいないが、少しずつ つらくなってきている。',
    choices: [
      { needs:'schedule', kind:'prevent', st:3,
        text:'（仮）絵カードスケジュールで、次にすることを一緒に指さす', eff:{calm:16,engage:6}, cls:{calm:1,engage:1},
        res:'（仮）次が見えると、{name}さんの肩から力が抜けた。' },
      { needs:'promise', kind:'prevent', st:3,
        text:'（仮）約束カードを見せて、「さっき決めたとおりだね」と確かめる', eff:{calm:16,engage:6}, cls:{calm:1,engage:1},
        res:'（仮）約束を確かめると、{name}さんは うなずいて座り直した。' },
      { needs:null, kind:'onsite', st:6, min:3,
        text:'（仮）次の予定を紙に書いて渡す', eff:{calm:9,engage:3}, cls:{calm:0,engage:-2},
        res:'（仮）{min}分かけて書いて渡すと、{name}さんは紙をにぎって少し落ち着いた。そのあいだ、ほかの子からは目が離れた。' },
      { needs:null, kind:'bad', st:2,
        text:'（仮）「さっき言ったでしょう」と言い聞かせる', eff:{calm:-8,engage:-3}, cls:{calm:0,engage:0},
        res:'（仮）{name}さんは口をとがらせて、そっぽを向いた。' },
    ] },
  { id:'C-yui', who:'yui', placeholder:true, title:'ようすを見に行く（仮）',
    text:'（仮）{name}さんのところへ行く。いまは大きく崩れてはいないが、少しずつ つらくなってきている。',
    choices: [
      { needs:'piccard', kind:'prevent', st:3,
        text:'（仮）絵カードを差し出して、いまの気持ちを指さしてもらう', eff:{calm:16,engage:6}, cls:{calm:1,engage:1},
        res:'（仮）{name}さんは「うるさい」のカードを指さした。伝わったことで、表情がゆるんだ。' },
      { needs:'earmuff', kind:'prevent', st:3,
        text:'（仮）イヤーマフをそっと渡す', eff:{calm:16,engage:6}, cls:{calm:1,engage:1},
        res:'（仮）音が遠くなると、{name}さんは顔を上げた。' },
      { needs:null, kind:'onsite', st:6, min:4,
        text:'（仮）静かな場所で となりに座る', eff:{calm:9,engage:3}, cls:{calm:0,engage:-2},
        res:'（仮）{min}分となりにいると、{name}さんの呼吸が落ち着いてきた。そのあいだ、ほかの子からは目が離れた。' },
      { needs:null, kind:'bad', st:2,
        text:'（仮）「どうしたの？ 言ってごらん」と言葉で聞き出そうとする', eff:{calm:-8,engage:-3}, cls:{calm:0,engage:0},
        res:'（仮）{name}さんは うつむいたまま、何も言わなかった。' },
    ] },
  { id:'C-kei', who:'kei', placeholder:true, title:'ようすを見に行く（仮）',
    text:'（仮）{name}さんのところへ行く。いまは大きく崩れてはいないが、少しずつ つらくなってきている。',
    choices: [
      { needs:'taskbox', kind:'prevent', st:3,
        text:'（仮）個別課題ボックスから、いまできる課題を出す', eff:{calm:16,engage:6}, cls:{calm:1,engage:1},
        res:'（仮）やることがはっきりすると、{name}さんの手が動き出した。' },
      { needs:'bigbook', kind:'prevent', st:3,
        text:'（仮）拡大教科書の同じページを開いて渡す', eff:{calm:16,engage:6}, cls:{calm:1,engage:1},
        res:'（仮）字が読めると、{name}さんは自分で続きを読みはじめた。' },
      { needs:null, kind:'onsite', st:6, min:4,
        text:'（仮）となりで1問いっしょに解く', eff:{calm:9,engage:3}, cls:{calm:0,engage:-2},
        res:'（仮）{min}分つきそうと、{name}さんは1問解けた。そのあいだ、ほかの子からは目が離れた。' },
      { needs:null, kind:'bad', st:2,
        text:'（仮）「みんなと同じところをやろうね」と促す', eff:{calm:-8,engage:-3}, cls:{calm:0,engage:0},
        res:'（仮）{name}さんは鉛筆を置いて、机に伏せかけた。' },
    ] },
  { id:'C-sou', who:'sou', placeholder:true, title:'ようすを見に行く（仮）',
    text:'（仮）{name}さんのところへ行く。いまは大きく崩れてはいないが、少しずつ つらくなってきている。',
    choices: [
      { needs:'timetimer', kind:'prevent', st:3,
        text:'（仮）タイムタイマーを見せて、待つ時間がどれだけ残っているかを一緒に見る', eff:{calm:16,engage:6}, cls:{calm:1,engage:1},
        res:'（仮）残りが見えると、{name}さんは待てる顔になった。' },
      { needs:'earmuff', kind:'prevent', st:3,
        text:'（仮）イヤーマフをそっと渡す', eff:{calm:16,engage:6}, cls:{calm:1,engage:1},
        res:'（仮）音が遠くなると、{name}さんの肩が下がった。' },
      { needs:null, kind:'onsite', st:6, min:3,
        text:'（仮）次の大きな音が何時何分に鳴るかを、時計で一緒に確かめる', eff:{calm:9,engage:3}, cls:{calm:0,engage:-2},
        res:'（仮）{min}分かけて確かめると、{name}さんは時計を見て うなずいた。そのあいだ、ほかの子からは目が離れた。' },
      { needs:null, kind:'bad', st:2,
        text:'（仮）「もうすぐだから待ってて」と言う', eff:{calm:-8,engage:-3}, cls:{calm:0,engage:0},
        res:'（仮）「もうすぐ」が いつなのか分からず、{name}さんは足を揺らしはじめた。' },
    ] },
  { id:'C-mei', who:'mei', placeholder:true, title:'ようすを見に行く（仮）',
    text:'（仮）{name}さんのところへ行く。いまは大きく崩れてはいないが、少しずつ つらくなってきている。',
    choices: [
      { needs:'blanket', kind:'prevent', st:3,
        text:'（仮）ふわふわの毛布をひざにかける', eff:{calm:16,engage:6}, cls:{calm:1,engage:1},
        res:'（仮）やわらかい手ざわりに、{name}さんの表情がゆるんだ。' },
      { needs:'piccard', kind:'prevent', st:3,
        text:'（仮）絵カードを差し出して、いまの気持ちを指さしてもらう', eff:{calm:16,engage:6}, cls:{calm:1,engage:1},
        res:'（仮）{name}さんは「つかれた」のカードを指さした。伝わったことで、少し戻った。' },
      { needs:null, kind:'onsite', st:6, min:3,
        text:'（仮）静かな場所を指さして、行くかどうかは本人にまかせる', eff:{calm:9,engage:3}, cls:{calm:0,engage:-2},
        res:'（仮）{min}分見守ると、{name}さんは自分で決めて座り直した。そのあいだ、ほかの子からは目が離れた。' },
      { needs:null, kind:'bad', st:2,
        text:'（仮）「がんばろうね」と肩をたたく', eff:{calm:-8,engage:-3}, cls:{calm:0,engage:0},
        res:'（仮）急にさわられて、{name}さんは体を固くした。' },
    ] },
  { id:'C-rin', who:'rin', placeholder:true, title:'ようすを見に行く（仮）',
    text:'（仮）{name}さんのところへ行く。いまは大きく崩れてはいないが、少しずつ つらくなってきている。',
    choices: [
      { needs:'timetimer', kind:'prevent', st:3,
        text:'（仮）タイムタイマーを見せて、「ここまでやったら おわり」と区切る', eff:{calm:16,engage:6}, cls:{calm:1,engage:1},
        res:'（仮）終わりが見えると、{name}さんは また手を動かしはじめた。' },
      { needs:'sticker', kind:'prevent', st:3,
        text:'（仮）好きなキャラクターのシールを見せて、「ここまでできたら1枚」と決める', eff:{calm:16,engage:6}, cls:{calm:1,engage:1},
        res:'（仮）{name}さんの目が シールに向いた。もうひとがんばりできそうだ。' },
      { needs:null, kind:'onsite', st:6, min:3,
        text:'（仮）教室の中のものを使う用事を頼む', eff:{calm:9,engage:3}, cls:{calm:0,engage:-2},
        res:'（仮）{min}分の用事をすませると、{name}さんは すっきりした顔で戻った。そのあいだ、ほかの子からは目が離れた。' },
      { needs:null, kind:'bad', st:2,
        text:'（仮）「まだ終わりじゃないよ」と言う', eff:{calm:-8,engage:-3}, cls:{calm:0,engage:0},
        res:'（仮）{name}さんは「いつ終わるの」と声を荒げた。' },
    ] },
];

// ふさぎ込んでいない子の名前を押したときに出る対応。こちらから動く唯一の手で、体力を使う。
// 安心感は1分に CALM_PER_MIN ずつ落ちていくので、待っているだけでは間に合わない。
export const CHECKIN_EVENT = {
  title: 'ようすを見に行く',
  text: '{name}さんのところへ行く。いまは大きく崩れてはいないが、肩に力が入っている。',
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
  text: '{name}さんは机に伏せたまま、鉛筆も持たずにじっとしている。\n声を上げないので、見ていなければ そのまま1時間が過ぎてしまう。',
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
  text: '{name}さんは仕切りの中にいる。息は落ち着いてきた。\nその間も授業は進んでいて、{name}さんの手は止まったままだ。',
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
  text: '{name}さんが床にうずくまり、耳をふさいで大きな声を上げている。\nことばは もう届かない。この場から離すしかない。',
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
export const STAMINA_MAX = 100; // 先生の体力
// 対応1回あたりの体力の減りにかける倍率。安心感が1分ごとに落ちていく教室では、
// 体験版（85分）のときに「先生は30回くらい動かないと間に合わない」で合わせた値。1日370分では釣り合い直しが要る（plan-v1 段4）。
export const STAMINA_COST_RATE = 1.0;

// ===== チュートリアル（最初に出る説明。文面を直すのはここだけでよい）=====
// fig は src/tutorial.js が描く図の名前。points は箇条書き（<b> が使える）。
export const TUTORIAL = [
  {
    fig: 'aim',
    title: 'あなたは、支援学級の担任です',
    lead: '自閉症・情緒障害 特別支援学級の担任として、6人の子どもの「登校から帰りの会までの1日」を進めます。',
    points: [
      'ねらいは、困ったことを<b>起こさせない</b>ことではありません。起きたときに、その子が<b>自分で立て直せる</b>ようにしておくことです。',
      `<b>安心感は、だれでも 1分に${CALM_PER_MIN}ずつ下がります。</b>1日（${DAY_MINUTES}分）で−${Math.round(CALM_PER_MIN * DAY_MINUTES)}。学校にいるだけで気を張っているからです。上げられるのは、できごとへの<b>対応</b>、こちらから<b>見に行くこと</b>、そして<b>休けい</b>だけです。`,
      'この教室の子は、<b>音・人の動き・急な変更・課題の量・切り替え</b>のどれかが苦手です。だれが何を苦手とするかは、一人ひとり違います。',
      'うまくいった日は、たいてい<b>朝の準備で決まっています。</b>それを手で動かして確かめるのが、このゲームです。',
    ],
  },
  {
    fig: 'layout',
    title: '画面の見かた',
    lead: '画面は4つに分かれています。',
    points: [
      '<b>① 上のバー</b>…… 時計と時間わり、クラス全体の<b>安心感・参加度</b>、そして<b>先生の体力</b>。速さ（一時停止／ふつう／2倍速）と音の切り替えもここです。',
      '<b>② 教室</b>…… 子どものようすが見えます。席にいるのか、立ち歩いているのか、休んでいるのか。',
      '<b>③ 右のパネル</b>…… 準備のあいだは6人の一覧（支援カードは ② の場所に並びます）、始まってからは一人ひとりの状態。<b>名前を押すとプロフィール</b>が出ます。',
      '<b>④ セリフ欄</b>…… できごとの説明と、えらべる対応が出ます。',
    ],
  },
  {
    fig: 'prep',
    title: '① 準備フェーズ：先に支援を置く',
    lead: `子どもが登校してくる前に、教室へ支援を用意します。置けるのは ${PREP_POINTS} ポイントぶんまでです。`,
    points: [
      '置いた支援は<b>その日ずっと効きます。</b>1分0.5の下がりは消せませんが、<b>その時間ならではの負担</b>（登校の混雑、急な変更、課題の多さ…）を減らします。それに加えて、<b>合う子の安心感をゆっくり戻しつづけます。</b>さらに、できごとのときに<b>強い対応が選べるようになり、先生の体力も減りません。</b>',
      'だれのどの苦手に備えるかを選びます。<b>6人ぜんいんぶんは置けません。</b>プロフィールを読んで決めてください。',
      '置いていない支援を使う対応は、できごとが起きたときに<b>選択肢には出ますが、押せません。</b>「これがあれば」と思った支援が、次に置くものです。',
    ],
  },
  {
    fig: 'event',
    title: '② 1日がはじまる：できごとが起きたら選ぶ',
    lead: '「とうこうを むかえる」を押すと時間が自動で進み、できごとが起きるとそこで止まります。',
    points: [
      '選択肢には印がつきます。<b>緑＝準備した支援が使える</b>／<b>うすい灰色＝用意していないので押せない</b>。押せる手の中から選びます。',
      '選んだあと、その子の安心感・参加度がどう動いたかが出ます。<b>まわりの子にも小さく伝わります。</b>',
      '正解がひとつだけ、とは限りません。<b>その場でしのげても、先生の体力は確実に減ります。</b>',
    ],
  },
  {
    fig: 'callon',
    title: '③ こちらから、見に行く',
    lead: 'できごとを待っているだけでは、落ちていく安心感に追いつきません。右のパネルで名前を押すと、その子のところへ行きます。',
    points: [
      '<b>これが、こちらから打てる唯一の手です。</b>プロフィールの下に「ようすを見に行く」が出ます。',
      '同じ子には<b>5分あけないと</b>続けて行けません。そして<b>1回ごとに先生の体力が減ります。</b>だれに使うかが、この教室のいちばん難しい判断です。',
      'ふさぎ込んでいる子は<b>呼んでくれません。</b>気づいて名前を押した人だけが、その子に会えます。',
      '<b>離席している子</b>には、<b>2分おきに</b>何度でも行けます。行けないときは、ボタンに理由が出ます。',
      'スマホでは、子どもの一覧は下に横並びで出ます。<b>教室の中の子を直接タップ</b>しても開きます。音とこの説明は、右上の<b>☰</b>の中にあります。',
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
      '<b>安心感と参加度の両方が 60 以上</b>でクリアです。どちらか一方だけ高くても足りません。',
      '<b>先生の体力が少ないと減点されます。</b>先生が持たない日は、良い日とは言えないからです。',
      '選んだ対応が1件ずつ残ります。<b>予防が効いた／その場でしのいだ／つらくさせた</b>の3つに分かれます。',
      '<b>「この結果になった理由」</b>も出ます。置いていれば選べた支援や、支援が合っていなかった子、体力の使いすぎを、ことばで返します。',
      'パニックに打つ手が残っていなければ、その場で<b>ゲームオーバー</b>。授業はそこで止まります。',
      '何度でもやり直せます。<b>同じ6人で、置く支援だけを変えて</b>くらべてみてください。',
    ],
  },
];
