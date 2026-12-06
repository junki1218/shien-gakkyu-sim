// 支援学級シミュレーション：データ定義
// 名前・エピソードはすべて架空。特定の児童をモデルにしていない。

// ===== 1日の流れ（8:40〜12:00 を 200分として扱う） =====
export const DAY_MINUTES = 200;
export const START_HOUR = 8, START_MIN = 40;

export const TIMETABLE = [
  { from:   0, to:  20, label: '朝の会',      kind: 'kai'   },
  { from:  20, to:  65, label: '1 こくご',    kind: 'study' },
  { from:  65, to:  75, label: '休み時間',    kind: 'break' },
  { from:  75, to: 120, label: '2 さんすう',  kind: 'study' },
  { from: 120, to: 140, label: '中休み',      kind: 'break' },
  { from: 140, to: 185, label: '3 じりつ',    kind: 'jiritsu' },
  { from: 185, to: 200, label: '給食じゅんび', kind: 'prep'  },
];

// ===== 子ども6人 =====
// traits: sound=音に弱い / crowd=人の動きや気配に弱い / change=急な変更が苦手
//         difficult=課題の難しさで折れやすい / transition=切り替えと待ち時間が苦手
export const KIDS = [
  {
    id:'haruto', name:'ハルト', seat:[3.3,3.0],
    look:{ skin:'#F2C9A0', hair:'#3B2A20', style:'short', shirt:'#4E8FD0' },
    calm:74, engage:70, traits:['change'],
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
    calm:70, engage:66, traits:['sound','crowd'],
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
    calm:72, engage:56, traits:['difficult'],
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
    calm:62, engage:68, traits:['sound'],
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
    calm:58, engage:54, traits:['sound','crowd'],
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
    calm:66, engage:62, traits:['transition','change'],
    profile:{
      suki:'体を動かすこと。走るのが速い',
      nigate:'見通しがないこと。待つ時間',
      ochitsuku:'次の予定を自分の目で見て確かめる',
      tsutae:'歩きまわる。部屋から出ようとする',
    },
  },
];

// ===== 支援カード（準備フェーズ・合計9ポイント分／予算6ポイント） =====
export const SUPPORTS = [
  { id:'schedule', name:'絵カードスケジュール', cost:2, tags:['change','transition'], spot:[1.3,1.0],
    desc:'1日の流れを絵で貼る。次に何があるか自分で確かめられる' },
  { id:'earmuff', name:'イヤーマフ', cost:1, tags:['sound'], spot:[2.2,3.0],
    desc:'机のそばに置く。苦手な音を自分で遮れる' },
  { id:'cooldown', name:'クールダウンスペース', cost:2, tags:['sound','crowd'], spot:[8.6,4.9],
    desc:'仕切りとクッションの休憩場所。つらくなったら自分で避難できる' },
  { id:'timer', name:'タイマー', cost:1, tags:['transition'], spot:[2.0,4.3],
    desc:'残り時間が目で見える。終わりが分かると切り替えやすい' },
  { id:'seat', name:'座席の変更', cost:1, tags:['crowd','sound'], spot:[8.5,3.0],
    desc:'刺激の少ない位置へ移す。人の動きが目に入りにくくなる' },
  { id:'taskbox', name:'個別課題ボックス', cost:2, tags:['difficult'], spot:[1.5,2.2],
    desc:'その子の量と難しさに合わせた課題を用意しておく' },
];
export const PREP_POINTS = 6;

// ===== イベント8件 =====
// kind: prevent=準備した支援を使う / onsite=その場の工夫 / bad=考えるきっかけ用の不適切な対応
// needs: その選択肢が前提にしている支援ID（置いていない場合は効果が半分になる）
export const EVENTS = [
  {
    at: 6, who:'rin', title:'今日の予定が貼られていない',
    text:'朝の会のとちゅう。リンさんが席を立ち、黒板の前に行って「きょう、なにするの。なにするの」と何度もたずねる。',
    choices:[
      { needs:'schedule', kind:'prevent', text:'スケジュールの前に一緒に行き、今日の順番を指でたどる',
        eff:{calm:14,engage:10}, cls:{calm:3,engage:2},
        res:'リンさんは絵カードを上から順に指でたどり、「つぎ、こくご」と言って自分で席に戻った。' },
      { needs:null, kind:'onsite', text:'その場で紙に今日の順番を書いて渡す',
        eff:{calm:8,engage:5}, cls:{calm:1,engage:0},
        res:'書いたものを見て席に戻ったが、書き終えるまでの間、ほかの子が待つことになった。' },
      { needs:null, kind:'bad', text:'「朝の会が終わったら言うから、座っていて」と伝える',
        eff:{calm:-10,engage:-6}, cls:{calm:-2,engage:-1},
        res:'リンさんは「いま、いま」と言い続け、声が大きくなった。待つことがいちばん苦手な子だった。' },
      { needs:null, kind:'onsite', text:'黒板に今日の流れを大きく書き、全員に読み上げる',
        eff:{calm:10,engage:7}, cls:{calm:4,engage:3},
        res:'リンさんは落ち着き、ハルトさんも「3時間目、じりつだね」と確かめていた。' },
    ],
  },
  {
    at: 32, who:'sou', title:'予告なしのチャイムが鳴る',
    text:'1時間目のとちゅう、予告なく校内放送のチャイムが鳴る。ソウさんが耳をふさいで立ち上がり、「うるさい！」と叫ぶ。',
    choices:[
      { needs:'earmuff', kind:'prevent', text:'「イヤーマフ、使う？」と静かに差し出す',
        eff:{calm:15,engage:8}, cls:{calm:2,engage:1},
        res:'ソウさんは自分でイヤーマフをつけ、席に座り直した。放送が終わると自分から外した。' },
      { needs:'cooldown', kind:'prevent', text:'クールダウンスペースの方を手で示して見せる',
        eff:{calm:12,engage:4}, cls:{calm:2,engage:0},
        res:'ソウさんは仕切りの中に入り、数を数えて2分ほどで戻ってきた。' },
      { needs:null, kind:'bad', text:'「座りなさい」とはっきり声をかける',
        eff:{calm:-14,engage:-8}, cls:{calm:-4,engage:-3},
        res:'ソウさんはいすを押して、さらに大きな声を出した。苦手な音に、大きな声が重なった。' },
      { needs:null, kind:'onsite', text:'少し離れて見守り、放送が終わるのを待つ',
        eff:{calm:4,engage:-2}, cls:{calm:0,engage:-1},
        res:'放送が終わると自分で座った。ただし、その間の2分はクラス全体が落ち着かなかった。' },
    ],
  },
  {
    at: 50, who:'kei', title:'プリントの前で手が止まる',
    text:'ケイさんのプリントは1問目のままで、鉛筆を持った手が5分ほど動いていない。こちらを見ようともしない。',
    choices:[
      { needs:'taskbox', kind:'prevent', text:'個別課題ボックスから、量を減らしたプリントに替える',
        eff:{calm:10,engage:16}, cls:{calm:1,engage:3},
        res:'「これなら、できる」と言って書き始めた。終わりが見えると手が動く子だった。' },
      { needs:null, kind:'onsite', text:'今やる1問だけを指で囲んで示す',
        eff:{calm:6,engage:10}, cls:{calm:1,engage:1},
        res:'囲んだ1問は書けた。ただし次の問題でまた止まり、そのたびに声をかける必要があった。' },
      { needs:null, kind:'bad', text:'「がんばって、あと5問だよ」と励ます',
        eff:{calm:-8,engage:-10}, cls:{calm:-1,engage:-1},
        res:'ケイさんは鉛筆を置き、プリントを裏返した。残りの多さが見えたことがつらかったようだ。' },
      { needs:null, kind:'onsite', text:'隣に座り、答えを口で言ってもらって代わりに書く',
        eff:{calm:8,engage:6}, cls:{calm:0,engage:-1},
        res:'口では答えられた。書く負担が理由だと分かったが、他の子を見る時間は減った。' },
    ],
  },
  {
    at: 68, who:'haruto', title:'遊びの順番でもめる',
    text:'休み時間。ハルトさんとリンさんがボールの順番でもめている。ハルトさんが「ぼくが先だった」と早口になっている。',
    choices:[
      { needs:'timer', kind:'prevent', text:'タイマーを見せ、「3分ずつ」と区切りを決める',
        eff:{calm:12,engage:8}, cls:{calm:4,engage:3},
        res:'2人ともタイマーを見て納得した。残り時間が目に見えると、待てる子たちだった。' },
      { needs:null, kind:'onsite', text:'2人の言い分を順番に聞き、こちらで順番を決める',
        eff:{calm:7,engage:4}, cls:{calm:2,engage:1},
        res:'いったん収まった。ただし「次もそうなの」と、ハルトさんは確かめ続けていた。' },
      { needs:null, kind:'bad', text:'「けんかするなら、ボールは片づけます」と伝える',
        eff:{calm:-12,engage:-9}, cls:{calm:-5,engage:-4},
        res:'2人とも黙ったが、休み時間の残りはだれも遊ばなかった。' },
      { needs:null, kind:'onsite', text:'ボールをもう1つ出して、同時に遊べるようにする',
        eff:{calm:9,engage:11}, cls:{calm:3,engage:4},
        res:'もめごとは消えた。物を増やすだけで解決することもある。' },
    ],
  },
  {
    at: 92, who:'mei', title:'となりの音が気になる',
    text:'2時間目。メイさんが顔をふせて動かない。となりの席の子が鉛筆を机に当てる音が続いている。',
    choices:[
      { needs:'seat', kind:'prevent', text:'変更した座席（窓側のひとり机）へ静かに移ってもらう',
        eff:{calm:14,engage:11}, cls:{calm:2,engage:2},
        res:'移ったとたんに顔が上がり、計算を始めた。音と人の動きが減れば取り組める子だった。' },
      { needs:'cooldown', kind:'prevent', text:'クールダウンスペースで少し休んでから戻ってもらう',
        eff:{calm:13,engage:4}, cls:{calm:1,engage:0},
        res:'5分ほど横になって戻り、残りの時間は取り組めた。' },
      { needs:null, kind:'bad', text:'「メイさん、顔を上げて。みんなやっているよ」と声をかける',
        eff:{calm:-11,engage:-7}, cls:{calm:-2,engage:-2},
        res:'さらに深く顔をふせてしまった。見られていることが、いちばんつらかったようだ。' },
      { needs:null, kind:'onsite', text:'となりの子に、音の出にくい下敷きを渡す',
        eff:{calm:9,engage:7}, cls:{calm:2,engage:2},
        res:'音が小さくなり、メイさんは顔を上げた。環境の側を変えると、本人を動かさずに済む。' },
    ],
  },
  {
    at: 124, who:'yui', title:'外に行きたくない',
    text:'中休み。ユイさんは絵をかいていたが、ほかの子に「外いこう」と腕を引かれ、鉛筆を落としてうつむいている。',
    choices:[
      { needs:null, kind:'onsite', text:'「ユイさんは絵をかいて待つ、でいい？」と本人に確かめる',
        eff:{calm:13,engage:9}, cls:{calm:2,engage:1},
        res:'小さくうなずき、絵に戻った。断る言い方を代わりに示すと、本人の意思が通る。' },
      { needs:'cooldown', kind:'prevent', text:'クールダウンスペースで絵の続きをかいてもらう',
        eff:{calm:11,engage:8}, cls:{calm:1,engage:1},
        res:'仕切りの中で落ち着いてかいていた。誘われても気づかれにくい場所が助けになった。' },
      { needs:null, kind:'bad', text:'「せっかく誘ってくれたんだから、行ってみよう」と送り出す',
        eff:{calm:-13,engage:-10}, cls:{calm:-1,engage:-2},
        res:'外に出たが、ずっと壁ぎわに立っていた。戻ってからも絵には手をつけなかった。' },
      { needs:null, kind:'onsite', text:'誘った子に「あとで見せてもらおう」と伝え、遊びに誘い直す',
        eff:{calm:10,engage:7}, cls:{calm:3,engage:3},
        res:'誘った子も納得して外に出た。断ることが悪いことにならずに済んだ。' },
    ],
  },
  {
    at: 150, who:'rin', title:'活動の切り替えができない',
    text:'3時間目の自立活動。トランポリンの順番が終わったリンさんが、「もういっかい」と言って並び直し、次の活動に移れない。',
    choices:[
      { needs:'timer', kind:'prevent', text:'タイマーで「あと1回ぶん」を見せ、鳴ったら交代と決める',
        eff:{calm:13,engage:12}, cls:{calm:3,engage:3},
        res:'鳴った音を聞いて自分から降りた。終わりの合図が目と耳で分かると切り替えられる。' },
      { needs:'schedule', kind:'prevent', text:'スケジュールで次の活動を指し、「終わったら、これ」と示す',
        eff:{calm:11,engage:10}, cls:{calm:2,engage:2},
        res:'次がボール運動だと分かると、自分で移動した。先が見えることが支えになった。' },
      { needs:null, kind:'bad', text:'「順番は守ります」と手を取って列から離す',
        eff:{calm:-15,engage:-9}, cls:{calm:-4,engage:-3},
        res:'強く手を引かれ、床に座り込んでしまった。残りの時間は活動に入れなかった。' },
      { needs:null, kind:'onsite', text:'「次の次で、またできる」と口で約束する',
        eff:{calm:5,engage:4}, cls:{calm:0,engage:0},
        res:'いったん移動したが、「次の次っていつ」と何度も聞きに来た。' },
    ],
  },
  {
    at: 190, who:'sou', title:'給食当番が急に変わる',
    text:'給食の準備中。欠席があり、ソウさんの担当が「おぼん」から「食かん運び」に変わると伝えた。ソウさんが立ち止まり、両手を握っている。',
    choices:[
      { needs:'schedule', kind:'prevent', text:'当番表の絵カードを貼り替えて見せ、変わったことを目で示す',
        eff:{calm:13,engage:11}, cls:{calm:3,engage:2},
        res:'貼り替えを自分の目で見て納得し、食かんを運びに行った。' },
      { needs:null, kind:'onsite', text:'「2つのうち、どっちをやる？」と選べるようにする',
        eff:{calm:11,engage:12}, cls:{calm:2,engage:2},
        res:'少し考えて食かんを選んだ。自分で決めた仕事には取りかかりやすい。' },
      { needs:null, kind:'bad', text:'「今日は人が足りないから、お願い」と急いで伝える',
        eff:{calm:-10,engage:-8}, cls:{calm:-3,engage:-2},
        res:'その場から動かなくなり、配ぜんが遅れた。理由より先に、変更そのものがつらかった。' },
      { needs:null, kind:'onsite', text:'いったん席で待ってもらい、落ち着いてから伝え直す',
        eff:{calm:7,engage:3}, cls:{calm:0,engage:-1},
        res:'5分後には動けた。急がせないことで収まったが、準備の時間は短くなった。' },
    ],
  },
];

export const CLEAR_LINE = 60; // 安心度・参加度の両方がこの値以上でクリア
