"""台本 A_r2 / B_r2 → data.js の EVENTS / PRETALK_EVENTS（feed-rules.md どおり機械的に）"""
import re, sys, json

ROOT = sys.argv[1]
A = open(ROOT + '/docs/scenario/drafts/A_r2.md', encoding='utf-8').read()
B = open(ROOT + '/docs/scenario/drafts/B_r2.md', encoding='utf-8').read()

def blocks(md):
    return re.findall(r'```yaml\n(.*?)```', md, re.S)

# ---------- 小さな YAML（この台本で使っている形だけ） ----------
def strip_comment(v):
    v = v.strip()
    if not v: return v
    if v[0] in '\'"':
        q = v[0]; i = 1; out = ''
        while i < len(v):
            ch = v[i]
            if q == "'" and ch == "'":
                if i + 1 < len(v) and v[i+1] == "'": out += "'"; i += 2; continue
                return ('Q', out)
            if q == '"' and ch == '\\':
                nx = v[i+1]; out += {'n': '\n', '"': '"', '\\': '\\'}[nx]; i += 2; continue
            if q == '"' and ch == '"':
                return ('Q', out)
            out += ch; i += 1
        raise ValueError('unterminated ' + v)
    m = re.search(r'\s#', v)
    if m: v = v[:m.start()].rstrip()
    return ('P', v)

def scalar(v):
    t, x = strip_comment(v)
    if t == 'Q': return x
    if x.startswith('[') and x.endswith(']'):
        return [y.strip() for y in x[1:-1].split(',') if y.strip()]
    if x == 'true': return True
    if x == 'false': return False
    if re.fullmatch(r'-?\d+', x): return int(x)
    return x

KEY = re.compile(r'^([A-Za-z_][\w]*):(?:\s+(.*))?$')

def parse(text):
    lines = [l for l in text.split('\n') if l.strip() and not l.strip().startswith('#')]
    pos = [0]
    ind = lambda l: len(l) - len(l.lstrip(' '))
    def block(indent):
        l = lines[pos[0]]
        if l.lstrip().startswith('- '):
            out = []
            while pos[0] < len(lines) and ind(lines[pos[0]]) == indent and lines[pos[0]].lstrip().startswith('- '):
                lines[pos[0]] = lines[pos[0]][:indent] + '  ' + lines[pos[0]][indent+2:]
                out.append(mapping(indent + 2))
            return out
        return mapping(indent)
    def mapping(indent):
        out = {}
        while pos[0] < len(lines) and ind(lines[pos[0]]) == indent and not lines[pos[0]].lstrip().startswith('- '):
            m = KEY.match(lines[pos[0]].strip())
            if not m: raise ValueError('bad line: ' + lines[pos[0]])
            k, v = m.group(1), m.group(2)
            pos[0] += 1
            if v is None or strip_comment(v)[1] == '':
                out[k] = block(ind(lines[pos[0]]))
            else:
                out[k] = scalar(v)
        return out
    res = []
    while pos[0] < len(lines):
        res += block(0)
    return res

# ---------- eff_hint → 数値（feed-rules §1・§2） ----------
LADDER = ['大きく−', '−', '小さく−', '±', '小さく＋', '＋', '大きく＋']
EFF = {'大きく＋': (16, 10), '＋': (9, 6), '小さく＋': (5, 3), '±': (0, 0), '小さく−': (-4, -2), '−': (-8, -3), '大きく−': (-12, -6)}
CLS = {'＋': (2, 1), '小さく＋': (1, 1), '±': (0, 0), '小さく−': (-1, -1), '−': (-2, -1)}
NAMES = {'ハルト': 'haruto', 'ユイ': 'yui', 'ケイ': 'kei', 'ソウ': 'sou', 'メイ': 'mei', 'リン': 'rin'}
notes = []

def level(word):
    word = word.replace('+', '＋').replace('-', '−').replace('ー', '−')
    for w in sorted(LADDER, key=len, reverse=True):
        if word.endswith(w): return w
    raise ValueError('level? ' + word)

def split_top(s):
    parts, depth, cur = [], 0, ''
    for ch in s:
        if ch == '（': depth += 1
        if ch == '）': depth -= 1
        if ch == '／' and depth == 0: parts.append(cur); cur = ''
        else: cur += ch
    parts.append(cur)
    return [p.strip() for p in parts if p.strip()]

def hint(s, where):
    """returns ({who: {calm, engage}}, cls) ; who '' = 本人"""
    eff, cls = {}, [0, 0]
    for part in split_top(str(s)):
        note = ''.join(re.findall(r'（(.*?)）', part))
        body = re.sub(r'（.*?）', '', part).strip()
        if body == '' or body.endswith('害なし'):
            notes.append(f'{where}: 「{part}」は数値にしない'); continue
        toks = body.split()
        subj = ''
        if toks[0] == '本人': toks = toks[1:]
        elif toks[0] == 'まわり':
            lv = level(toks[-1]); c = CLS[lv]; cls = [c[0], c[1]]; continue
        elif toks[0] in NAMES: subj = NAMES[toks[0]]; toks = toks[1:]
        metric, lv = toks[0], level(toks[-1])
        if 'より小さい' in note: lv = LADDER[LADDER.index(lv) - 1]
        e = eff.setdefault(subj, {'calm': 0, 'engage': 0})
        if metric == '安心感': e['calm'] = EFF[lv][0]
        elif metric == '参加度': e['engage'] = EFF[lv][1]
        else: raise ValueError(f'{where}: metric? {part}')
        m2 = re.search(r'まわりにも(大きく＋|小さく＋|＋|小さく−|−)', note)
        if m2: c = CLS[level(m2.group(1))]; cls = [c[0], c[1]]
    return eff, {'calm': cls[0], 'engage': cls[1]}

def st_of(c):
    k = c['kind']
    if k == 'prevent': return 3
    if k == 'bad': return 6
    return 7 if c.get('min') else 5

def conv_choice(c, who, where):
    h = c.get('eff_hint', '')
    if isinstance(h, dict):
        eff = {}
        for kid_id, v in h.items():
            e, cl = hint(v, f'{where}/{kid_id}')
            assert set(e) <= {''}, (where, v)
            eff[kid_id] = e.get('', {'calm': 0, 'engage': 0})
        cls = {'calm': 0, 'engage': 0}
    else:
        e, cls = hint(h, where)
        main = e.pop('', {'calm': 0, 'engage': 0})
        if e:   # 当事者でない子への効き（N8 のメイ）
            eff = {who: main, **e}
        else:
            eff = main
    out = {'needs': c.get('needs'), 'kind': c['kind'], 'st': st_of(c)}
    for k in ('min', 'cool', 'leave'):
        if k in c: out[k] = c[k]
    out['text'] = c['text']; out['eff'] = eff; out['cls'] = cls; out['res'] = c['res']
    return out

def at_of(v):
    if isinstance(v, int):        # 念のため（YAML 1.1 の 60 進）
        h, m = divmod(v, 60)
    else:
        h, m = map(int, str(v).split(':'))
    return h * 60 + m - (8 * 60 + 20)

# ---------- 指示書_r2 の差し替え（A2-01〜10） ----------
def setp(ev, path, old_frag, new):
    o = ev
    for p in path[:-1]: o = o[p]
    cur = o[path[-1]]
    assert old_frag in cur, (ev['id'], path, cur)
    o[path[-1]] = new

def apply_fixes(evs):
    E = {e['id']: e for e in evs}
    # A2-01 C-yui gym に その場の工夫を2番目に足す
    E['C-yui']['gym']['choices'].insert(1, {
        'kind': 'onsite',
        'text': 'かべぎわの{name}さんのとなりに、何も言わずに並んで立ち、「じゅんばんは さいごで いいよ」とだけ伝える',
        'res': '{name}さんは小さくうなずき、列のいちばんうしろについた。人の輪のまんなかに行かなくていいと分かると、足が動いた。',
        'eff_hint': '本人 安心感 ＋ ／ 参加度 小さく＋'})
    setp(E['N7'], ['choices', 3, 'res'], '釘の音がまた始まっていた',
         '3分見ていて、のりだと分かった。そのあいだ、ケイさんが部品の箱をひっくり返していた。')
    setp(E['C-haruto'], ['text'], 'スケジュールのほうを何度もふり返り',
         '{name}さんが、黒板の予定のほうを何度もふり返り、「つぎ、なに？」と早口で聞いてくる。')
    setp(E['C-haruto'], ['choices', 3, 'res'], 'スケジュールをふり返る回数が増えた',
         '「あとで」は、{name}さんにはいちばん分からないことばだった。黒板をふり返る回数が増えた。')
    setp(E['C-yui'], ['choices', 2, 'res'], 'その3分、ほかの子は見られなかった',
         '並んで座っていると、{name}さんは自分から席に戻った。')
    setp(E['C-mei'], ['choices', 3, 'res'], '見守っていた3分、ほかの子からは目が離れた',
         '{name}さんは自分で教室のすみへ移り、しばらくして席に戻った。')
    setp(E['C-kei'], ['gym', 'text'], 'ボールを持ったまま',
         '{name}さんが、自分の番になっても動かず、まわりの子の動きを見くらべている。')
    setp(E['C-kei'], ['gym', 'choices', 0, 'res'], '同じように投げた',
         '見本を見ると、{name}さんは同じように動いた。言われるより、見るほうが分かる。')
    setp(E['C-sou'], ['gym', 'choices', 1, 'text'], 'つぎの 笛は',
         '「つぎの 合図は、この じゅんばんが おわる とき」と言って、おわる時刻をホワイトボードに書く')
    setp(E['C-sou'], ['gym', 'choices', 1, 'res'], 'ゲームの残りの分',
         '{name}さんは時計とボードを見くらべ、残りの分を自分で数えた。鳴る時が分かれば、まだ平気でいられる。')
    setp(E['C-sou'], ['gym', 'choices', 2, 'res'], '耳をおさえたまま、列のうしろへ下がった',
         '{name}さんは「ふえ、うるさい」と声を大きくし、耳をおさえたまま列のうしろへ下がった。')
    setp(E['C-mei'], ['gym', 'text'], 'ひざをかかえて座っている',
         '{name}さんが、体育館のすみで、ひざをかかえて顔をふせている。')
    setp(E['C-yui'], ['gym', 'text'], '手元だけを見ている',
         '{name}さんが、体育館のかべぎわで肩をすくめ、足元だけを見ている。')
    setp(E['C-rin'], ['gym', 'choices', 0, 'text'], '番がいつかを指でおさえる',
         '持ち歩き用の体育の流れのカードで、いまのところを指でおさえ、列の前に何人いるかを一緒に数える')
    setp(E['C-rin'], ['gym', 'choices', 1, 'text'], 'ボールを拾って集める係',
         'コートの外に出たボールや、使い終わった用具を集める係を頼む')
    setp(E['C-rin'], ['gym', 'choices', 1, 'res'], '体育館を走ってボールを集め',
         '{name}さんは走って用具を集め、自分の番にはすぐ戻ってきた。')
    setp(E['N22'], ['choices', 3, 'res'], 'プリントのうらに絵をかきはじめていたが',
         '3分かけて、{name}さんの台紙ができた。そのあいだにリンさんが席を立って、窓のほうへ歩きはじめていたが、台紙は次の時間も使える。')

# ---------- 読む ----------
ab = blocks(A); bb = blocks(B)
a_events = parse(ab[0]) + parse(ab[1])
a_pretalk = parse(ab[2])
b_events = parse(bb[1])
apply_fixes(a_events + a_pretalk)

def conv_event(e):
    who = e['who']; who = who[0] if isinstance(who, list) and len(who) == 1 else who
    first = who if isinstance(who, str) else who[0]
    out = {'id': e['id'], 'at': at_of(e['at']), 'who': who}
    if e.get('star'): out['star'] = True
    if e.get('requires'): out['requires'] = e['requires']
    out['title'] = e['title']; out['text'] = e['text']
    out['choices'] = [conv_choice(c, first, f"{e['id']}#{i+1}") for i, c in enumerate(e['choices'])]
    return out

def conv_pretalk(p):
    out = {'id': p['id'], 'who': p['who'], 'title': p['title'], 'text': p['text'],
           'choices': [conv_choice(c, p['who'], f"{p['id']}#{i+1}") for i, c in enumerate(p['choices'])]}
    if 'gym' in p:
        out['gym'] = {'text': p['gym']['text'],
                      'choices': [conv_choice(c, p['who'], f"{p['id']}.gym#{i+1}") for i, c in enumerate(p['gym']['choices'])]}
    return out

events = [conv_event(e) for e in a_events + b_events]
pretalk = [conv_pretalk(p) for p in a_pretalk]

# ---------- JS に書き出す ----------
def js_str(s):
    return "'" + s.replace('\\', '\\\\').replace("'", "\\'").replace('\n', '\\n') + "'"
def js_eff(e):
    if 'calm' in e: return '{calm:%d,engage:%d}' % (e['calm'], e['engage'])
    return '{ ' + ', '.join(f"{k}:{js_eff(v)}" for k, v in e.items()) + ' }'
def js_choice(c, pad):
    head = f"needs:{js_str(c['needs']) if c['needs'] else 'null'}, kind:'{c['kind']}', st:{c['st']}"
    for k in ('min', 'leave'):
        if k in c: head += f", {k}:{c[k]}"
    if c.get('cool'): head += ', cool:true'
    return (f"{pad}{{ {head},\n"
            f"{pad}  text:{js_str(c['text'])},\n"
            f"{pad}  eff:{js_eff(c['eff'])}, cls:{js_eff(c['cls'])},\n"
            f"{pad}  res:{js_str(c['res'])} }},\n")
def js_choices(cs, pad):
    return ''.join(js_choice(c, pad) for c in cs)

def js_event(e):
    head = f"id:'{e['id']}', at:{e['at']}, who:" + (js_str(e['who']) if isinstance(e['who'], str)
                                                     else '[' + ', '.join(js_str(x) for x in e['who']) + ']')
    if e.get('star'): head += ', star:true'
    if e.get('requires'): head += f", requires:'{e['requires']}'"
    return (f"  {{\n    {head}, title:{js_str(e['title'])},\n    text:{js_str(e['text'])},\n"
            f"    choices:[\n{js_choices(e['choices'], '      ')}    ],\n  }},\n")

def js_pretalk(p):
    s = (f"  {{\n    id:'{p['id']}', who:'{p['who']}', title:{js_str(p['title'])},\n    text:{js_str(p['text'])},\n"
         f"    choices:[\n{js_choices(p['choices'], '      ')}    ],\n")
    if 'gym' in p:
        s += (f"    gym:{{\n      text:{js_str(p['gym']['text'])},\n"
              f"      choices:[\n{js_choices(p['gym']['choices'], '        ')}      ],\n    }},\n")
    return s + "  },\n"

json.dump({'events': events, 'pretalk': pretalk}, open(sys.argv[2] + '/feed.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
open(sys.argv[2] + '/events.js.txt', 'w', encoding='utf-8').write(''.join(js_event(e) for e in events))
open(sys.argv[2] + '/pretalk.js.txt', 'w', encoding='utf-8').write(''.join(js_pretalk(p) for p in pretalk))
print(len(events), 'events', len(pretalk), 'pretalk')
print('\n'.join(notes))
