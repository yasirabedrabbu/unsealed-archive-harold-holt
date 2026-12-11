import re, json, subprocess, math, os, wave, shutil
import numpy as np

SR = 44100
FPS = 60
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UP = os.environ.get('VOICE_DIR', os.path.join(ROOT, 'assets', 'voice'))  # 1.mp3/2.mp3/3.mp3 + .srt
OUT = os.path.join(ROOT, 'public')
os.makedirs(f'{OUT}/audio', exist_ok=True)


def _find_ffmpeg():
    for cand in (os.environ.get('FFMPEG'), shutil.which('ffmpeg'),
                 os.path.join(ROOT, 'node_modules', 'ffmpeg-static', 'ffmpeg.exe')):
        if cand and os.path.exists(cand):
            return cand
    raise SystemExit('ffmpeg not found: install ffmpeg, or run `npm i -D ffmpeg-static`')


FFMPEG = _find_ffmpeg()
os.makedirs(f'{OUT}/audio', exist_ok=True)

# ---------------- voice decode
def decode(f):
    cmd = [FFMPEG, '-v', 'error', '-i', f'{UP}/{f}.mp3', '-ac', '1', '-ar', str(SR),
           '-af', 'highpass=f=70,acompressor=threshold=0.12:ratio=3:attack=8:release=120:makeup=2,equalizer=f=3200:t=q:w=1:g=1.5',
           '-f', 'f32le', '-']
    return np.frombuffer(subprocess.run(cmd, capture_output=True).stdout, dtype=np.float32).copy()

voice_src = {1: decode(1), 2: decode(2), 3: decode(3)}
dur_src = {k: len(v) / SR for k, v in voice_src.items()}

# cuts: (start, end, gap_seconds, chapter_title) in original file time
CUTS = {
    1: [],
    2: [(16.05, 20.267, 0, None), (26.09, 28.22, 0, None), (35.65, 37.00, 0, None),
        (49.92, 51.49, 0, None), (54.91, 57.64, 1.7, 'The search'), (63.39, 64.68, 0, None),
        (72.25, 73.58, 0, None), (83.35, 84.59, 0, None), (89.24, 90.27, 0, None),
        (100.27, 101.50, 0, None), (106.14, 107.21, 0, None)],
    3: [(0, 2.62, 1.9, 'The briefcase'), (39.42, 42.49, 1.7, 'The four theories'),
        (92.57, 94.22, 0, None), (115.43, 120.10, 1.9, 'Why no answer for 38 years?'),
        (159.88, 162.01, 2.4, 'The big twist'), (169.615, 171.46, 0, None),
        (179.47, 181.01, 0, None), (191.48, 193.33, 0, None), (198.68, 200.19, 0, None),
        (212.615, 214.13, 0, None), (267.345, 268.375, 0, None)],
}
SOURCES_AT_CUTS = {
    (2, 16.05): 'SMITHSONIAN MAGAZINE', (2, 26.09): 'SMITHSONIAN MAGAZINE', (2, 35.65): 'WIKIPEDIA',
    (2, 49.92): 'NOW TO LOVE', (2, 63.39): 'WIKIPEDIA', (2, 72.25): 'WIKIPEDIA',
    (2, 83.35): 'LIBRARY OF CONGRESS', (2, 89.24): 'YAHOO NEWS', (2, 100.27): 'LIBRARY OF CONGRESS',
    (2, 106.14): 'NATIONAL ARCHIVES OF AUSTRALIA', (3, 92.57): 'NZ HERALD', (3, 169.615): 'SMITHSONIAN MAGAZINE',
    (3, 179.47): 'CIVFANATICS', (3, 191.48): 'SMITHSONIAN MAGAZINE', (3, 198.68): 'CIVFANATICS',
    (3, 212.615): 'CIVFANATICS', (3, 267.345): 'YAHOO NEWS',
}

items = []
PRE = 0.5
items.append(('sil', PRE, None))
for f in (1, 2, 3):
    if f == 2:
        items.append(('sil', 0.6, None))
    pos = 0.0
    for (a, b, gap, ch) in CUTS[f]:
        if a > pos + 0.01:
            items.append(('seg', f, pos, a))
        if gap:
            items.append(('sil', gap, ch))
        pos = b
    items.append(('seg', f, pos, dur_src[f]))
TAIL = 1.4
items.append(('sil', TAIL, None))

segmap, gaps, cutpts = [], [], {}
t = 0.0
for it in items:
    if it[0] == 'sil':
        if it[2]:
            gaps.append((t, it[1], it[2]))
        t += it[1]
    else:
        segmap.append((it[1], it[2], it[3], t))
        t += it[3] - it[2]
VOICE_END = t - TAIL
for f in (2, 3):
    for (a, b, gap, ch) in CUTS[f]:
        for (ff, sa, sb, os_) in segmap:
            if ff == f and abs(sb - a) < 1e-6:
                cutpts[(f, a)] = os_ + (sb - sa)

END_DUR = 7.5
TOTAL = VOICE_END + 1.0 + END_DUR
NSAMP = int(math.ceil(TOTAL * SR)) + SR

def T(f, tt):
    for (ff, a, b, os_) in segmap:
        if ff == f and a - 1e-9 <= tt <= b + 1e-9:
            return os_ + (tt - a)
    best = None
    for (ff, a, b, os_) in segmap:
        if ff != f:
            continue
        if tt < a and (best is None or a - tt < best[0]):
            best = (a - tt, os_)
        if tt > b and (best is None or tt - b < best[0]):
            best = (tt - b, os_ + (b - a))
    return best[1]

def GAP(title):
    for (s, d, ch) in gaps:
        if ch == title:
            return s, d
    raise KeyError(title)

voice = np.zeros(NSAMP, dtype=np.float32)
FADE = int(0.012 * SR)
for (f, a, b, os_) in segmap:
    x = voice_src[f][int(a * SR):int(b * SR)].copy()
    n = len(x)
    if n > 2 * FADE:
        x[:FADE] *= np.linspace(0, 1, FADE)
        x[-FADE:] *= np.linspace(1, 0, FADE)
    i0 = int(round(os_ * SR))
    voice[i0:i0 + n] += x
voice *= 0.9 / max(1e-6, np.abs(voice).max())

# ---------------- captions
def parse_srt(path):
    out = []
    for b in open(path).read().strip().split('\n\n'):
        l = b.split('\n')
        m = re.match(r'(\d+):(\d+):(\d+),(\d+) --> (\d+):(\d+):(\d+),(\d+)', l[1])
        g = list(map(int, m.groups()))
        out.append((int(l[0]), g[0] * 3600 + g[1] * 60 + g[2] + g[3] / 1000, g[4] * 3600 + g[5] * 60 + g[6] + g[7] / 1000, ' '.join(l[2:])))
    return out

SKIP = {2: {8, 9, 13, 23, 27, 31, 36, 39, 45, 48}, 3: {44}}
OVR = {
    (2, 15): dict(text='It was about 12:15.'),
    (2, 25): dict(text='The people on the beach raised the alarm.', start=57.738),
    (3, 1): dict(text='The archive holds something else too.', start=2.77),
    (3, 16): dict(text="I'll go through four theories.", start=42.59),
    (3, 30): dict(text='Evidence rating: Unproven. Theory 3: A foreign submarine took him.'),
    (3, 36): dict(text='Evidence rating: Unproven. Theory 4: There was a cover-up.', start=94.32),
    (3, 41): dict(text='Evidence rating: Unproven. Now you might ask a fair question.'),
    (3, 61): dict(text='Then came 2005.', start=162.111),
    (3, 68): dict(text='On September 2, 2005, his finding was: Holt', start=181.11),
    (3, 75): dict(text='But here is the twist that changes how we see this whole story.', start=200.289),
    (3, 80): dict(text='Eighty-five.', start=214.234),
}
FIX = [(r'\blbj\b', 'LBJ'), (r'\basio\b', 'ASIO'), (r'Graham', 'Graeme'), (r'Swim center', 'Swim Centre'),
       (r'Theory (\d) ', r'Theory \1: '), (r'Evidence rating supported\.', 'Evidence rating: Supported.'),
       (r'Disputed or unproven', 'Disputed, or Unproven'), (r'a simple what was', 'a simple question: What was'),
       (r'Evidence Unproven', 'Evidence rating: Unproven'), (r'\b85\.', 'Eighty-five.')]

words_all = []
for f in (1, 2, 3):
    for (idx, s, e, txt) in parse_srt(f'{UP}/{f}.srt'):
        if idx in SKIP.get(f, set()):
            continue
        o = OVR.get((f, idx))
        if o:
            txt = o['text']; s = o.get('start', s)
        for pat, rep in FIX:
            txt = re.sub(pat, rep, txt)
        toks = txt.split()
        if not toks:
            continue
        wts = [len(w) + 1 + (2 if re.search(r'[.,?!:]$', w) else 0) for w in toks]
        tot = sum(wts)
        a = s
        for w, wt in zip(toks, wts):
            d = (e - s) * wt / tot
            words_all.append(dict(w=w, f=f, a=a, b=a + d))
            a += d
words_all.sort(key=lambda x: (x['f'], x['a']))

# balanced caption pages
sentences, sent = [], []
for w in words_all:
    if sent and ((w['f'] != sent[-1]['f']) or (w['a'] - sent[-1]['b'] > 0.9) or re.search(r'[.?!:]$', sent[-1]['w'])):
        sentences.append(sent); sent = []
    sent.append(w)
if sent:
    sentences.append(sent)
pages = []
for sn in sentences:
    tot = sum(len(x['w']) + 1 for x in sn)
    k = max(1, math.ceil(tot / 38.0))
    if len(sn) > 7 * k:
        k = math.ceil(len(sn) / 7)
    target = tot / k
    cur, acc = [], 0
    for i, w in enumerate(sn):
        cur.append(w); acc += len(w['w']) + 1
        if acc >= target * 0.98 and i < len(sn) - 1:
            pages.append(cur); cur, acc = [], 0
    if cur:
        if pages and len(cur) == 1 and len(pages[-1]) < 7 and pages[-1][-1] is sn[sn.index(cur[0]) - 1]:
            pages[-1].extend(cur)
        else:
            pages.append(cur)

captions = []
for pg in pages:
    ws = [dict(w=w['w'], t0=round(T(w['f'], w['a']), 3), t1=round(T(w['f'], w['b']), 3)) for w in pg]
    for j in range(1, len(ws)):
        if ws[j]['t0'] < ws[j - 1]['t1']:
            ws[j]['t0'] = ws[j - 1]['t1']
        if ws[j]['t1'] < ws[j]['t0'] + 0.05:
            ws[j]['t1'] = ws[j]['t0'] + 0.05
    captions.append(dict(t0=ws[0]['t0'], t1=ws[-1]['t1'] + 0.18, words=ws))
for k in range(len(captions) - 1):
    if captions[k]['t1'] > captions[k + 1]['t0']:
        shift = captions[k]['words'][-1]['t1'] - captions[k + 1]['t0']
        captions[k + 1]['t0'] += shift
        for word in captions[k + 1]['words']:
            word['t0'] += shift
            word['t1'] += shift
    captions[k]['t1'] = max(captions[k]['words'][-1]['t1'] + 0.02, captions[k + 1]['t0'])

# ---------------- shots
FOC = {1: (27, 52), 2: (55, 58), 3: (38, 55), 4: (60, 55), 5: (50, 60), 6: (45, 72), 7: (30, 60), 8: (55, 52), 9: (50, 55),
       10: (33, 48), 11: (55, 58), 12: (75, 50), 13: (30, 58), 14: (50, 58), 15: (28, 45), 16: (62, 62), 17: (36, 52),
       18: (82, 55), 19: (25, 38), 20: (45, 55), 21: (55, 62), 22: (55, 50), 23: (50, 52), 24: (35, 50), 25: (38, 58),
       26: (50, 52), 27: (55, 62), 28: (58, 72), 29: (70, 55), 30: (60, 60)}
S = []
def shot(anchor, img, preset='in', trans='fade', fx=None, fy=None):
    S.append(dict(anchor=anchor, img=img, preset=preset, trans=trans, fx=fx, fy=fy))

shot((1, 0.0), 28, 'in', 'dip', 58, 55)
shot((1, 3.2), 4, 'panR', 'fade')
shot((1, 6.64), 11, 'in', 'cut')
shot((1, 8.80), 19, 'punch', 'flash')
shot((1, 10.5), 9, 'out', 'cut')
shot((1, 13.28), 26, 'in', 'fade')
shot((1, 17.8), 23, 'in', 'cut')
shot((1, 20.32), 27, 'in', 'fade', 55, 60)
shot((1, 22.7), 27, 'punch', 'cut', 56, 66)
shot((1, 24.64), 3, 'out', 'whip')
shot((1, 27.82), 1, 'in', 'fade')
shot((1, 30.38), 18, 'panL', 'fade')
shot((1, 34.26), 24, 'in', 'dip')
shot((1, 38.74), 4, 'out', 'whip')
shot((1, 42.9), 5, 'in', 'fade')
shot((1, 48.58), 9, 'panR', 'fade')
shot((1, 52.43), 14, 'in', 'cut')
shot((1, 55.63), 2, 'in', 'fade')
shot((1, 60.51), 5, 'panL', 'fade', 30, 55)
shot((1, 65.6), 5, 'punch', 'cut', 26, 45)
shot((1, 68.4), 4, 'panL', 'fade')
shot((1, 71.47), 2, 'out', 'fade')
shot((1, 76.27), 25, 'in', 'dip')
shot((1, 83.28), 6, 'in', 'whip')
shot((1, 84.88), 13, 'panR', 'fade')
shot((1, 89.04), 9, 'in', 'fade', 62, 60)
shot((1, 90.96), 7, 'in', 'cut')
shot((1, 94.32), 6, 'out', 'fade')
shot((1, 98.8), 13, 'in', 'fade', 50, 28)
shot((1, 102.16), 19, 'in', 'dip')
shot((1, 106.28), 6, 'in', 'cut', 40, 74)
shot((1, 111.0), 8, 'in', 'cut', 56, 45)
shot((1, 113.96), 8, 'punch', 'cut', 58, 42)
shot((1, 115.72), 9, 'out', 'fade')
shot((1, 120.76), 1, 'panR', 'fade')
shot((1, 124.28), 24, 'in', 'fade')
shot((2, 0.16), 9, 'in', 'dip')
shot((2, 3.76), 19, 'in', 'cut')
shot((2, 5.92), 7, 'panR', 'fade')
shot((2, 12.72), 10, 'in', 'fade')
shot((2, 20.40), 11, 'out', 'fade')
shot((2, 24.24), 11, 'in', 'fade', 55, 60)
shot((2, 28.14), 9, 'panL', 'fade')
shot((2, 30.54), 28, 'out', 'fade')
shot((2, 37.02), 19, 'punch', 'cut')
shot((2, 40.54), 19, 'in', 'cut', 55, 50)
shot((2, 42.54), 28, 'in', 'fade', 55, 45)
shot((2, 46.78), 13, 'panR', 'fade')
shot((2, 51.5), 8, 'in', 'dip', 55, 45)
shot(('gap', 'The search'), 12, 'in', 'flash')
shot((2, 59.91), 12, 'panL', 'fade')
shot((2, 64.71), 12, 'punch', 'cut', 78, 55)
shot((2, 65.8), 13, 'in', 'cut', 28, 55)
shot((2, 67.0), 14, 'in', 'cut')
shot((2, 68.55), 12, 'out', 'fade')
shot((2, 70.39), 9, 'in', 'dip', 60, 70)
shot((2, 73.67), 4, 'in', 'fade')
shot((2, 77.59), 5, 'in', 'fade', 55, 52)
shot((2, 84.59), 4, 'in', 'fade', 62, 58)
shot((2, 90.27), 15, 'in', 'dip')
shot((2, 93.62), 11, 'in', 'fade', 55, 58)
shot((2, 99.38), 15, 'in', 'cut', 28, 48)
shot((2, 101.54), 15, 'panR', 'fade')
shot((2, 107.36), 15, 'in', 'fade', 74, 36)
shot(('gap', 'The briefcase'), 17, 'in', 'dip')
shot((3, 5.2), 16, 'in', 'fade')
shot((3, 13.04), 17, 'in', 'fade', 56, 62)
shot((3, 17.0), 4, 'panR', 'fade')
shot((3, 19.6), 18, 'in', 'fade', 50, 40)
shot((3, 25.04), 1, 'in', 'fade')
shot((3, 26.71), 4, 'out', 'fade')
shot((3, 29.27), 5, 'panL', 'fade')
shot((3, 31.83), 22, 'in', 'fade')
shot((3, 37.59), 18, 'in', 'fade', 82, 55)
shot(('gap', 'The four theories'), 18, 'out', 'dip')
shot((3, 44.39), 22, 'panR', 'fade')
shot((3, 50.31), 19, 'in', 'whip')
shot((3, 54.95), 8, 'in', 'fade', 55, 50)
shot((3, 58.15), 7, 'in', 'fade')
shot((3, 62.71), 20, 'in', 'whip')
shot((3, 67.99), 22, 'in', 'fade', 60, 45)
shot((3, 70.39), 23, 'panL', 'fade')
shot((3, 77.25), 21, 'in', 'whip')
shot((3, 82.44), 21, 'out', 'fade')
shot((3, 86.6), 23, 'in', 'fade')
shot((3, 91.4), 23, 'punch', 'cut', 50, 52)
shot((3, 94.22), 21, 'in', 'fade', 55, 55)
shot((3, 97.92), 22, 'in', 'whip')
shot((3, 99.32), 24, 'in', 'fade')
shot((3, 103.08), 22, 'panL', 'fade')
shot((3, 108.9), 26, 'in', 'fade')
shot(('gap', 'Why no answer for 38 years?'), 23, 'in', 'dip')
shot((3, 122.63), 23, 'panR', 'fade')
shot((3, 128.55), 23, 'punch', 'cut', 50, 50)
shot((3, 132.25), 22, 'out', 'fade')
shot((3, 135.05), 24, 'in', 'fade')
shot((3, 138.65), 26, 'in', 'fade')
shot((3, 144.57), 18, 'in', 'fade', 55, 45)
shot((3, 148.25), 2, 'in', 'cut')
shot((3, 149.29), 1, 'in', 'cut', 30, 50)
shot((3, 150.65), 13, 'in', 'cut')
shot((3, 152.01), 18, 'out', 'fade')
shot((3, 155.21), 24, 'in', 'fade')
shot(('gap', 'The big twist'), 26, 'in', 'dip')
shot((3, 162.11), 23, 'in', 'flash', 50, 60)
shot((3, 164.18), 23, 'panR', 'fade')
shot((3, 171.46), 22, 'in', 'fade', 50, 55)
shot((3, 174.74), 25, 'in', 'fade')
shot((3, 181.11), 19, 'in', 'whip', 28, 38)
shot((3, 187.5), 9, 'in', 'fade')
shot((3, 193.48), 8, 'out', 'fade')
shot((3, 200.29), 26, 'in', 'dip', 50, 52)
shot((3, 204.3), 25, 'in', 'fade')
shot((3, 207.26), 24, 'in', 'fade', 35, 50)
shot((3, 215.86), 27, 'in', 'cut')
shot((3, 218.14), 27, 'punch', 'cut', 55, 66)
shot((3, 220.46), 4, 'panR', 'fade')
shot((3, 224.54), 4, 'in', 'cut', 62, 55)
shot((3, 226.0), 2, 'in', 'cut')
shot((3, 227.48), 28, 'in', 'cut', 56, 82)
shot((3, 228.85), 23, 'in', 'cut')
shot((3, 234.22), 26, 'out', 'dip')
shot((3, 236.22), 28, 'in', 'fade', 60, 40)
shot((3, 238.3), 19, 'out', 'fade')
shot((3, 242.97), 8, 'in', 'fade', 55, 48)
shot((3, 246.01), 9, 'out', 'fade')
shot((3, 248.25), 24, 'in', 'fade', 36, 50)
shot((3, 252.09), 29, 'in', 'fade')
shot((3, 258.65), 18, 'panL', 'fade')
shot((3, 262.01), 30, 'in', 'dip')
shot(('end', 0), 29, 'out', 'dip', 70, 55)

shots = []
for s in S:
    if s['anchor'][0] == 'end':
        st = VOICE_END + 0.9
    elif s['anchor'][0] == 'gap':
        st = GAP(s['anchor'][1])[0]
    else:
        st = T(s['anchor'][0], s['anchor'][1])
    shots.append(dict(img=s['img'], start=round(st, 3), preset=s['preset'], trans=s['trans'],
                      fx=(s['fx'] if s['fx'] is not None else FOC[s['img']][0]),
                      fy=(s['fy'] if s['fy'] is not None else FOC[s['img']][1])))
shots.sort(key=lambda x: x['start'])
shots[0]['start'] = 0.0
for i, s in enumerate(shots):
    s['end'] = round(shots[i + 1]['start'], 3) if i + 1 < len(shots) else round(TOTAL, 3)

# ---------------- overlays
OV = []
def ov(kind, f=None, t=None, dur=3.0, at=None, **kw):
    st = at if at is not None else T(f, t)
    OV.append(dict(kind=kind, t0=round(st, 3), dur=dur, **kw))

ov('dateType', 1, 0.3, 3.1, text='DECEMBER 17, 1967', sub='VICTORIA · AUSTRALIA')
ov('yearCount', 1, 13.45, 4.4, y0=1967, y1=2005, label='YEARS WITHOUT AN OFFICIAL FINDING', big='38')
ov('brandTitle', 1, 24.6, 8.7)
ov('caseTitle', 1, 34.2, 3.9, num='CASE FILE 001', title='THE DISAPPEARANCE OF HAROLD HOLT')
ov('chapter', 1, 38.7, 2.6, num='01', title='WHO WAS HOLT?')
ov('chapter', 1, 83.25, 2.7, num='02', title='THE CLOSE CALL')
ov('chapter', 2, 0.14, 2.7, num='03', title='THE BEACH')
CH_NUM = {'The search': '04', 'The briefcase': '05', 'The four theories': '06', 'Why no answer for 38 years?': '07', 'The big twist': '08'}
for (s, d, ch) in gaps:
    ov('chapter', at=s, dur=d + 0.7, num=CH_NUM[ch], title=ch.upper(), big=(ch == 'The big twist'))
ov('stat', 1, 40.2, 3.0, items=[dict(label='BORN', value='1908')])
ov('stat', 1, 43.2, 4.6, items=[dict(label='17TH PRIME MINISTER OF AUSTRALIA', value='JAN 1966')])
ov('quote', 1, 65.9, 3.0, text='“ALL THE WAY WITH LBJ”', label='HOLT AT THE WHITE HOUSE')
ov('location', 1, 89.2, 3.4, text='CHEVIOT BEACH · VICTORIA')
ov('stat', 1, 106.3, 3.4, items=[dict(label='DIVING AT CHEVIOT BEACH', value='MAY 20, 1967')])
ov('stat', 1, 115.9, 4.3, items=[dict(label='BEFORE THE DISAPPEARANCE', value='7 MONTHS')])
ov('stat', 2, 24.3, 2.9, items=[dict(label='ADULTS AT THE BEACH', value='5')])
ov('stat', 2, 30.75, 3.0, items=[dict(label='ABOUT', value='12:15 PM')])
ov('stat', 2, 77.7, 5.4, items=[dict(label='DECEMBER 19, 1967', value='PRESUMED DEAD')])
ov('stat', 2, 84.7, 5.0, items=[dict(label='AGE', value='59'), dict(label='MONTHS AS PM', value='22')])
ov('bigtext', 3, 23.6, 2.6, lines=['WHAT WAS HE HIDING?'])
ov('legend', 3, 44.6, 5.4)
ov('theory', 3, 50.31, 3.4, n=1, title='ACCIDENT')
ov('stamp', 3, 61.45, 2.6, text='SUPPORTED', tone='ok')
ov('theory', 3, 62.71, 3.4, n=2, title='SUICIDE')
ov('stamp', 3, 75.9, 1.9, text='UNPROVEN', tone='bad')
ov('theory', 3, 77.25, 3.4, n=3, title='FOREIGN SUBMARINE')
ov('quote', 3, 91.3, 2.5, text='“FANCIFUL”', label='THE CORONER’S WORD')
ov('stamp', 3, 95.46, 1.9, text='UNPROVEN', tone='bad')
ov('theory', 3, 96.79, 3.4, n=4, title='COVER-UP')
ov('stamp', 3, 107.6, 2.2, text='UNPROVEN', tone='bad')
ov('stat', 3, 122.9, 3.6, items=[dict(label='UNTIL', value='1985')])
ov('bigtext', 3, 129.7, 2.6, lines=['NO BODY.', 'NO INQUEST.'])
ov('stack', 3, 140.3, 5.4, header='FOR 38 YEARS', items=[dict(t=T(3, 140.5), text='NO OFFICIAL FINDING'), dict(t=T(3, 141.9), text='NO COURT JUDGMENT'), dict(t=T(3, 143.1), text='NO FORMAL ANSWER')])
ov('yearCount', 3, 152.1, 3.0, y0=1967, y1=2005, label='THE MYSTERY KEEPS GROWING', big='')
ov('stat', 3, 162.15, 2.7, items=[dict(label='THEN CAME', value='2005')])
ov('lower', 3, 165.0, 4.0, line1='GRAEME JOHNSTONE', line2='STATE CORONER OF VICTORIA')
ov('verdict', 3, 181.25, 5.6, label='SEPTEMBER 2, 2005 · THE FINDING', word='DROWNED', wordAt=T(3, 185.15))
ov('big85', 3, 207.4, 13.6, t_count0=T(3, 208.9), t_count1=T(3, 213.9), t_slam=T(3, 214.3), t_one=T(3, 218.2))
ov('stack', 3, 224.6, 8.6, header='', items=[dict(t=T(3, 224.7), text='A PRIME MINISTER'), dict(t=T(3, 226.05), text='A FAMOUS NAME'), dict(t=T(3, 227.5), text='A MISSING BODY'), dict(t=T(3, 228.95), text='A LAW OF SILENCE')])
ov('stack', 3, 243.0, 9.0, header='STILL OPEN', items=[dict(t=T(3, 243.1), text='HOW DID IT HAPPEN?'), dict(t=T(3, 246.1), text='WHY NO BODY?'), dict(t=T(3, 248.4), text='WHAT ELSE HAVE WE FORGOTTEN?')])
ov('location', 3, 262.2, 5.2, text='HAROLD HOLT MEMORIAL SWIMMING CENTRE · GLEN IRIS')
for (key, label) in SOURCES_AT_CUTS.items():
    ov('source', at=cutpts[key] - 1.3, dur=3.4, text=label)
ov('endcard', at=VOICE_END + 0.9, dur=END_DUR + 0.2)
OV.sort(key=lambda o: o['t0'])

# ---------------- SFX synthesis
rng = np.random.default_rng(7)

def tv_lp(x, a):
    y = np.empty_like(x); s = 0.0
    for i in range(len(x)):
        s += a[i] * (x[i] - s)
        y[i] = s
    return y

def mk_whoosh(dur=0.9, seed=1):
    r = np.random.default_rng(seed)
    n = int(dur * SR); x = r.standard_normal(n).astype(np.float64)
    tt = np.linspace(0, 1, n)
    fc = 250 + 5200 * np.sin(np.pi * tt) ** 1.5
    y = tv_lp(x, 1 - np.exp(-2 * np.pi * fc / SR))
    y = y - tv_lp(y, np.full(n, 0.01))
    y *= np.sin(np.pi * tt) ** 2
    return (y / np.abs(y).max() * 0.55).astype(np.float32)

def mk_hit(dur=2.2):
    n = int(dur * SR); tt = np.arange(n) / SR
    f = 38 + 90 * np.exp(-tt * 9)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 2.6)
    nz = np.random.default_rng(3).standard_normal(n)
    click = tv_lp(nz, np.full(n, 0.35)) * np.exp(-tt * 45) * 0.9
    rumble = tv_lp(nz, np.full(n, 0.012)) * np.exp(-tt * 1.8) * 5.0
    y = body * 0.9 + click * 0.6 + rumble * 0.35
    return (y / np.abs(y).max() * 0.9).astype(np.float32)

def mk_impact():
    sw_n = int(1.2 * SR)
    x = np.random.default_rng(5).standard_normal(sw_n)
    tt = np.linspace(0, 1, sw_n)
    y = tv_lp(x, 1 - np.exp(-2 * np.pi * (200 + 3500 * tt ** 2) / SR)) * (tt ** 2.5)
    y = y / np.abs(y).max() * 0.5
    return np.concatenate([y.astype(np.float32), mk_hit(2.4)])

def mk_riser(dur=5.0):
    n = int(dur * SR); tt = np.linspace(0, 1, n)
    x = np.random.default_rng(11).standard_normal(n)
    nz = tv_lp(x, 1 - np.exp(-2 * np.pi * (150 + 7000 * tt ** 2.2) / SR))
    nz = nz / np.abs(nz).max()
    f = 70 + 520 * tt ** 2.0
    sine = np.sin(2 * np.pi * np.cumsum(f) / SR)
    sine2 = np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR) * 0.4
    y = (nz * 0.7 + (sine + sine2) * 0.45) * (tt ** 2.0)
    y[-int(0.03 * SR):] *= np.linspace(1, 0, int(0.03 * SR))
    return (y / np.abs(y).max() * 0.7).astype(np.float32)

def mk_tick(seed):
    r = np.random.default_rng(seed); n = int(0.05 * SR); tt = np.arange(n) / SR
    nz = tv_lp(r.standard_normal(n), np.full(n, 0.5)) * np.exp(-tt * 380)
    tone = np.sin(2 * np.pi * (1500 + seed * 140) * tt) * np.exp(-tt * 520) * 0.6
    y = nz + tone
    return (y / np.abs(y).max() * 0.5).astype(np.float32)

def mk_stamp():
    n = int(0.9 * SR); tt = np.arange(n) / SR
    f = 55 + 120 * np.exp(-tt * 30)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 9)
    r = np.random.default_rng(9)
    click = tv_lp(r.standard_normal(n), np.full(n, 0.3)) * np.exp(-tt * 120)
    rattle = tv_lp(r.standard_normal(n), np.full(n, 0.05)) * np.exp(-tt * 14) * 0.6
    y = body * 0.9 + click * 0.5 + rattle * 0.3
    return (y / np.abs(y).max() * 0.85).astype(np.float32)

def mk_paper():
    n = int(0.4 * SR); tt = np.linspace(0, 1, n)
    x = np.random.default_rng(13).standard_normal(n)
    y = tv_lp(x, np.full(n, 0.35)) - tv_lp(x, np.full(n, 0.03))
    y = y * (0.6 + 0.4 * np.sin(2 * np.pi * 38 * tt)) * (np.exp(-tt * 6) * (1 - np.exp(-tt * 120)))
    return (y / np.abs(y).max() * 0.45).astype(np.float32)

def mk_pop():
    n = int(0.18 * SR); tt = np.arange(n) / SR
    f = 700 * np.exp(-tt * 14) + 180
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 22)
    return (y * 0.5).astype(np.float32)

def mk_bell(dur=5.0):
    n = int(dur * SR); tt = np.arange(n) / SR
    y = np.zeros(n)
    for k, (fr, am, dc) in enumerate([(220, 1.0, 0.9), (440, 0.7, 1.3), (660, 0.35, 1.9), (990, 0.15, 2.6), (1480, 0.08, 3.2)]):
        y += am * np.sin(2 * np.pi * fr * tt + 0.3 * k) * np.exp(-tt / dc) * (1 - np.exp(-tt * 300))
    return (y / np.abs(y).max() * 0.5).astype(np.float32)

SFX = dict(whooshA=mk_whoosh(0.9, 1), whooshB=mk_whoosh(0.75, 2), hit=mk_hit(), impact=mk_impact(), riser=mk_riser(),
           tick0=mk_tick(0), tick1=mk_tick(1), tick2=mk_tick(2), stamp=mk_stamp(), paper=mk_paper(), pop=mk_pop(), bell=mk_bell())
IMPACT_PRE = 1.2

events = []
def ev(t, name, g=1.0, pan=0.0):
    events.append((t, name, g, pan))

for i, s in enumerate(shots):
    if i == 0:
        continue
    st = s['start']
    if s['trans'] == 'whip':
        ev(st - 0.12, 'whooshA' if i % 2 else 'whooshB', 0.55, -0.3 if i % 2 else 0.3)
    elif s['trans'] == 'flash':
        ev(st - IMPACT_PRE, 'impact', 0.55)
    elif s['preset'] == 'punch':
        ev(st, 'hit', 0.45)
    elif s['trans'] == 'dip':
        ev(st - 0.2, 'whooshB', 0.22)

def typed(t0, n, g=0.25, rate=0.055):
    for k in range(n):
        ev(t0 + k * rate, f'tick{k % 3}', g * (0.7 + 0.3 * rng.random()), (rng.random() - 0.5) * 0.4)

for o in OV:
    k, t0 = o['kind'], o['t0']
    if k == 'dateType':
        typed(t0 + 0.2, 17, 0.3); ev(t0 + 0.05, 'hit', 0.35)
    elif k == 'yearCount':
        for j in range(30):
            ev(t0 + 0.15 + j * (o['dur'] - 1.2) / 30, f'tick{j % 3}', 0.18)
        if o.get('big'):
            ev(t0 + o['dur'] - 0.95, 'hit', 0.8)
    elif k == 'brandTitle':
        ev(t0, 'bell', 0.5); ev(t0 - 0.1, 'whooshA', 0.5)
    elif k == 'caseTitle':
        ev(t0 - 0.1, 'whooshB', 0.45); typed(t0 + 0.5, 12, 0.22); ev(t0 + 0.1, 'paper', 0.6)
    elif k == 'chapter':
        ev(t0, 'paper', 0.7)
        if not o.get('big'):
            ev(t0 + 0.05, 'hit', 0.4)
        typed(t0 + 0.4, min(14, len(o['title'])), 0.2)
    elif k == 'stat':
        ev(t0, 'pop', 0.55); typed(t0 + 0.15, min(10, len(o['items'][0]['value'])), 0.22)
        if len(o['items']) > 1:
            ev(t0 + 0.25, 'pop', 0.5)
    elif k == 'quote':
        ev(t0, 'hit', 0.5); ev(t0 - 0.05, 'whooshB', 0.4)
    elif k == 'location':
        typed(t0 + 0.2, 14, 0.2)
    elif k == 'bigtext':
        ev(t0, 'hit', 0.6)
        if len(o['lines']) > 1:
            ev(t0 + 0.5, 'hit', 0.6)
    elif k == 'legend':
        for j in range(3):
            ev(t0 + 0.4 + j * 0.45, 'pop', 0.5)
    elif k == 'theory':
        ev(t0 - 0.05, 'whooshA', 0.5, 0.2); ev(t0 + 0.12, 'hit', 0.5)
    elif k == 'stamp':
        ev(t0 + 0.12, 'stamp', 1.0)
    elif k == 'stack':
        for it in o['items']:
            ev(it['t'], 'pop', 0.6)
    elif k == 'lower':
        ev(t0, 'whooshB', 0.3); typed(t0 + 0.3, 10, 0.2)
    elif k == 'verdict':
        ev(o['wordAt'] - 0.02, 'hit', 0.9)
    elif k == 'big85':
        for j in range(20):
            ev(o['t_count0'] + j * (o['t_count1'] - o['t_count0']) / 20, f'tick{j % 3}', 0.22)
        ev(o['t_slam'] - IMPACT_PRE, 'impact', 0.9)
        ev(o['t_one'], 'stamp', 0.8)
    elif k == 'source':
        typed(t0 + 0.1, 5, 0.18)
    elif k == 'endcard':
        ev(t0, 'bell', 0.6); ev(t0 - 0.05, 'whooshA', 0.5)

gs, gd = GAP('The big twist')
ev(gs + gd - 5.0, 'riser', 0.75)
events = [e for e in events if e[2] > 0 and e[0] > -0.5]

sfx_buf = np.zeros((2, NSAMP), dtype=np.float32)
for (t0, name, g, pan) in events:
    x = SFX[name] * g
    i0 = int(round(t0 * SR))
    if i0 < 0:
        x = x[-i0:]; i0 = 0
    n = min(len(x), NSAMP - i0)
    if n <= 0:
        continue
    l = math.cos((pan + 1) * math.pi / 4); r = math.sin((pan + 1) * math.pi / 4)
    sfx_buf[0, i0:i0 + n] += x[:n] * l * 1.414
    sfx_buf[1, i0:i0 + n] += x[:n] * r * 1.414

# ---------------- music
kf = [(0, .30), (T(1, 10), .45), (T(1, 13.3), .65), (T(1, 23.5), .5), (T(1, 24.6), .75), (T(1, 36), .4),
      (T(1, 83), .5), (T(1, 101), .45), (T(2, 0.2), .45), (T(2, 37), .55), (GAP('The search')[0], .7),
      (T(2, 90), .5), (T(2, 110), .4), (GAP('The briefcase')[0], .45), (T(3, 38), .45),
      (GAP('The four theories')[0] + 1.5, .6), (T(3, 110), .6), (GAP('Why no answer for 38 years?')[0], .5),
      (T(3, 155), .75), (GAP('The big twist')[0], .95), (T(3, 181), .8), (T(3, 207), .85), (T(3, 214.3), 1.0),
      (T(3, 225), .7), (T(3, 234), .4), (T(3, 262), .35), (VOICE_END, .45), (VOICE_END + 1.0, .75), (TOTAL - 2.0, .5), (TOTAL, 0.2)]
kf.sort(key=lambda k: k[0])
kt = np.array([k[0] for k in kf]); kv = np.array([k[1] for k in kf])

N = NSAMP
music = np.zeros(N, dtype=np.float32)
CHK = SR * 30
chords_main = [(55.0, 1.0, 0.020), (82.41, .8, 0.033), (110.0, .9, 0.027), (130.81, .55, 0.041), (164.81, .5, 0.036), (196.0, .35, 0.046), (220.0, .25, 0.031)]
bright_t = T(3, 236)
for c0 in range(0, N, CHK):
    c1 = min(N, c0 + CHK)
    tt = np.arange(c0, c1, dtype=np.float64) / SR
    lvl = np.interp(tt, kt, kv)
    y = np.zeros(c1 - c0)
    for vi, (f, w, rate) in enumerate(chords_main):
        lfo = 0.55 + 0.45 * np.sin(2 * np.pi * rate * tt + vi * 1.7)
        for dt_, am in ((0.997, 0.5), (1.003, 0.5)):
            ph = 2 * np.pi * f * dt_ * tt
            wv = np.sin(ph) + 0.30 * lvl * np.sin(2 * ph + 0.5) + 0.12 * lvl ** 2 * np.sin(3 * ph + 1.0)
            y += wv * lfo * w * am * (0.55 + 0.6 * lvl)
    cs = np.clip((tt - bright_t) / 12.0, 0, 1) * np.clip(1 - (tt - (VOICE_END + 1.0)) / 30.0, 0, 1)
    y += np.sin(2 * np.pi * 138.59 * tt) * 0.22 * cs * (0.6 + 0.4 * np.sin(2 * np.pi * 0.05 * tt))
    y += np.sin(2 * np.pi * 277.18 * tt) * 0.08 * cs
    ph_ = (tt * 0.9) % 1.0
    beat = np.exp(-ph_ * 11) + 0.65 * np.exp(-np.clip(ph_ - 0.28, 0, None) * 12) * (ph_ > 0.28)
    y += np.sin(2 * np.pi * 48 * tt) * beat * (0.05 + 0.55 * lvl ** 3) * 0.9
    music[c0:c1] = y.astype(np.float32)

lo_n = N // 16 + 4
base = np.random.default_rng(21).standard_normal(lo_n)
base = np.convolve(base, np.ones(6) / 6, mode='same')
sea = np.interp(np.arange(N) / 16.0, np.arange(lo_n), base).astype(np.float32)
swell = (0.5 + 0.5 * np.sin(2 * np.pi * 0.085 * np.arange(N) / SR - 1.0)) ** 2
music += sea * swell * 0.55

bell_notes = [440.0, 523.25, 659.25, 783.99, 329.63]
tcur = 6.0
while tcur < TOTAL - 4:
    lvl = float(np.interp(tcur, kt, kv))
    fq = bell_notes[int(rng.integers(0, len(bell_notes)))]
    n = int(3.2 * SR); tt = np.arange(n) / SR
    b = (np.sin(2 * np.pi * fq * tt) + 0.3 * np.sin(2 * np.pi * fq * 2.01 * tt)) * np.exp(-tt / 0.9) * (1 - np.exp(-tt * 200))
    i0 = int(tcur * SR)
    amp = 0.16 + 0.10 * lvl
    for (dly, gg) in ((0, 1.0), (0.42, 0.35), (0.84, 0.15)):
        j0 = i0 + int(dly * SR)
        m = min(n, N - j0)
        if m > 0:
            music[j0:j0 + m] += (b[:m] * amp * gg).astype(np.float32)
    tcur += float(rng.uniform(5.5, 11.0) - 3.0 * lvl)

music = music / (np.sqrt(np.mean(music[:int(120 * SR)] ** 2)) + 1e-9) * 0.075
mL = music.copy()
mR = np.roll(music, int(0.013 * SR)) * 0.96
fi = int(1.5 * SR); mL[:fi] *= np.linspace(0, 1, fi); mR[:fi] *= np.linspace(0, 1, fi)
fo = int(2.5 * SR); end_i = int(TOTAL * SR)
mL[end_i - fo:end_i] *= np.linspace(1, 0, fo); mR[end_i - fo:end_i] *= np.linspace(1, 0, fo)
mL[end_i:] = 0; mR[end_i:] = 0

win = int(0.05 * SR)
env = np.convolve(np.abs(voice), np.ones(win) / win, mode='same')
act = (env > 0.02).astype(np.float64)
def smooth(a, att, rel):
    ka = 1 - math.exp(-1 / (att * 200)); kr = 1 - math.exp(-1 / (rel * 200))
    ds = a[::220]; s = 0.0; o = np.empty_like(ds)
    for i, v in enumerate(ds):
        s += (ka if v > s else kr) * (v - s)
        o[i] = s
    return np.interp(np.arange(len(a)), np.arange(len(ds)) * 220, o)
duck = (1.0 - 0.58 * smooth(act, 0.12, 0.6)).astype(np.float32)
mL *= duck; mR *= duck

# ---------------- mix + loudness
SFX_VOL = 0.40  # background sound effects
mix = np.zeros((2, N), dtype=np.float32)
mix[0] = voice + mL + sfx_buf[0] * SFX_VOL
mix[1] = voice + mR + sfx_buf[1] * SFX_VOL
mix = mix[:, :int(TOTAL * SR)]
tmp = os.path.join(OUT, 'audio', 'mix_raw.wav')
pcm = (np.clip(mix, -1, 1).T * 32767).astype('<i2')
with wave.open(tmp, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
subprocess.run([FFMPEG, '-y', '-v', 'error', '-i', tmp, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=9', '-ar', '44100', f'{OUT}/audio/master.wav'], check=True)
os.remove(tmp)

json.dump(dict(fps=FPS, duration=round(TOTAL, 3), voiceEnd=round(VOICE_END, 3), shots=shots, captions=captions, overlays=OV),
          open(f'{OUT}/timeline.json', 'w'), indent=1)
print('TOTAL', round(TOTAL, 2), 'frames', int(math.ceil(TOTAL * FPS)))
