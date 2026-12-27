# 公開前に1回走らせる：正式版 app/ のファイルの読み込みに版の印（?v=…）を付ける。
#
# なぜ：GitHub Pages はファイルごとに10分ずつブラウザに覚えさせる（Cache-Control: max-age=600）。
# push の直後だと、新しい style.css と古い index.html のように「版の混ざった画面」になることがある
# （2026-12-09、スマホでできごとの画面が崩れて見えた）。
#
# やり方：index.html の style.css・main.js に ?v= を付け、src/*.js どうしの読み込みは
# index.html の importmap で ?v= 付きに置きかえる。**JS のファイル自体は書きかえない**
# （書きかえると、tools/*.mjs のテストが同じ data.js を2つ別々に読んでしまう）。
#
#   python tools/stamp-version.py          今の日時で印を付け直す（何度走らせてもよい）
#   python tools/stamp-version.py check    印がそろっているかだけ見る（終了コード 1 = ずれ）
#   うしろに game を付けると体験版（ふだんは tools/build-trial.py が呼ぶ）
import io, re, sys, glob, json, datetime, os
sys.stdout.reconfigure(encoding='utf-8')

APP = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game' if 'game' in sys.argv else 'app')
HTML = os.path.join(APP, 'index.html')
MODS = sorted(os.path.basename(f) for f in glob.glob(os.path.join(APP, 'src', '*.js')))
THREE = {
    'three': 'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js',
    'three/addons/': 'https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/',
}
MAP_RE = re.compile(r'(<script type="importmap">\s*)(\{.*?\})(\s*</script>)', re.S)

t = io.open(HTML, encoding='utf-8').read()

if 'check' in sys.argv:
    imports = json.loads(MAP_RE.search(t).group(2))['imports']
    vs = set(re.findall(r'\?v=(\d+)', t))
    ok = len(vs) == 1 and all(f'./src/{m}' in imports for m in MODS)
    print('版の印:', ', '.join(sorted(vs)) or '(なし)', '／ importmap に全モジュール:', 'はい' if ok else 'いいえ')
    sys.exit(0 if ok else 1)

v = '?v=' + datetime.datetime.now().strftime('%Y%m%d%H%M')
t = re.sub(r'(href="style\.css)(\?v=[^"]*)?(")', lambda m: m.group(1) + v + m.group(3), t)
t = re.sub(r'(src="src/main\.js)(\?v=[^"]*)?(")', lambda m: m.group(1) + v + m.group(3), t)

# importmap は毎回まるごと書き直す
imports = dict(THREE)
for m in MODS:
    imports[f'./src/{m}'] = f'./src/{m}{v}'
body = '{"imports":{\n' + ',\n'.join(f'  "{k}":"{val}"' for k, val in imports.items()) + '\n}}'
t, n = MAP_RE.subn(lambda m: m.group(1) + body + m.group(3), t, count=1)
assert n == 1, 'importmap が見つからない'

io.open(HTML, 'w', encoding='utf-8', newline='\n').write(t)
print(f'{v} を付けた（style.css・main.js・importmap {len(MODS)} 本）')
