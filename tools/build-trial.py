# 体験版 game/ を、正式版 app/ から作り直す。
#
#   python tools/build-trial.py
#
# app/ の写し ＋ trial/ の差分（data-trial.js・main.js・trial.css）＝ game/。
# **game/ の中を直接いじらない**（次に作り直すと消える）。直すのは app/ か trial/。
# 正式版を直しても、これを走らせるまで体験版は変わらない。
import io, os, re, shutil, subprocess, sys
sys.stdout.reconfigure(encoding='utf-8')
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
APP, OUT, TRIAL = (os.path.join(ROOT, d) for d in ('app', 'game', 'trial'))
read = lambda *p: io.open(os.path.join(*p), encoding='utf-8').read()

def write(t, *p):
    with io.open(os.path.join(*p), 'w', encoding='utf-8', newline='\n') as f: f.write(t)

def swap(t, pairs, where):
    for a, b in pairs:
        assert t.count(a) == 1, f'{where}：置きかえる所が {t.count(a)} か所ある → {a[:50]}'
        t = t.replace(a, b)
    return t

def cut(t, start, end, where):          # start から end の手前までを消す
    assert t.count(start) == 1 and t.count(end) == 1, f'{where}：消す所が見つからない → {start[:40]}'
    i, j = t.index(start), t.index(end)
    assert i < j
    return t[:i] + t[j:]

# 1) 部品（JS）。保育園・支援ずかん・保護者との面談は入れない
JS = ['audio', 'data', 'game', 'manga', 'sim', 'tutorial', 'ui', 'world']
EDIT = {
    'sim':   [('を用意しないまま、1日を終えた', 'を用意しないまま、1時間目を終えた'),
              ('何もしなければ1日（', '何もしなければ1時間目の終わりまで（')],
    'ui':    [('<div class="res-grade-cap">1日の結果</div>', '<div class="res-grade-cap">1時間目までの結果</div>')],
    # 「次から出さない」の印を正式版と分ける（同じサイトなので、片方で消すともう片方でも出なくなる）
    'manga': [("'shien-sim-app.manga-skip'", "'shien-sim-trial.manga-skip'")],
}
texts = {f'{n}.js': swap(read(APP, 'src', f'{n}.js'), EDIT.get(n, []), n) for n in JS}
for n in ('data-trial.js', 'main.js'):
    texts[n] = read(TRIAL, n)

# 2) 画面。場面えらびと支援ずかんを外し、体験版の札を付ける
h = read(APP, 'index.html')
h = cut(h, '<!-- タイトルのあと：どちらの場面で遊ぶか', '<div id="app">', 'index.html')
h = swap(h, [('<title>支援学級シミュレーション（正式版・開発中）</title>', '<title>支援学級シミュレーション（体験版）</title>'),
             ('  <div class="ti-flash"></div>', '  <div class="ti-trial">体験版：1時間目まで</div>\n  <div class="ti-flash"></div>')], 'index.html')
css = read(APP, 'style.css') + read(TRIAL, 'trial.css')

# 3) 絵と音
KIDS = re.findall(r"^    id:'(\w+)', name:'[^']+', seat:", texts['data.js'], re.M)
assert len(KIDS) == 6, KIDS
CARDS = re.findall(r"img:'(card_\w+\.png)'", texts['data.js'])
def keep(d, f):
    if d in ('scenes', 'mendan'): return False
    if d == 'faces':  return f.split('.')[0].split('_')[1] in KIDS + ['teacher']
    if d == 'cards':  return f in CARDS
    return not f.startswith('hoiku_')

for d in ('src', 'assets'):
    shutil.rmtree(os.path.join(OUT, d), ignore_errors=True)
os.makedirs(os.path.join(OUT, 'src'))
for n, t in texts.items(): write(t, OUT, 'src', n)
write(h, OUT, 'index.html'); write(css, OUT, 'style.css')
n = 0
for base, _, files in os.walk(os.path.join(APP, 'assets')):
    d = os.path.relpath(base, os.path.join(APP, 'assets')).replace('\\', '/')
    for f in files:
        if keep(d, f):
            to = os.path.join(OUT, 'assets', d); os.makedirs(to, exist_ok=True)
            shutil.copyfile(os.path.join(base, f), os.path.join(to, f)); n += 1
print(f'game/ を作り直した（JS {len(texts)} 本・絵と音 {n} 個）')
sys.stdout.flush()
subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'stamp-version.py'), 'game'], check=True)
