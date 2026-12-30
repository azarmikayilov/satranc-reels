"""Hazir videolari Instagram-da Reels kimi paylasir (Meta-nin resmi API-si).

  python tools/instagram.py plan          -> indi paylasma vaxtidirmi? (GITHUB_OUTPUT: vaxt=beli/xeyr)
  python tools/instagram.py yoxla         -> token, hesab ve novbeni yoxlayir, hec ne paylasmir
  python tools/instagram.py paylas [ID]   -> novbeti (ve ya secilen) videonu paylasir
  python tools/instagram.py kec ID        -> videonu novbeden cixarir (el ile paylasmisansa)

Token yalniz IG_TOKEN muhit deyisenindedir (GitHub Secret). Hec vaxt fayla ve jurnala yazilmir."""
import csv, datetime as dt, hashlib, json, os, re, subprocess, sys, tempfile, time, urllib.error, urllib.parse, urllib.request
from zoneinfo import ZoneInfo
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CFG = {'aktiv': True, 'hesab': '', 'saatlar': ['13:00', '19:00', '22:00'], 'saat_qursagi': 'Asia/Baku', 'en_az_ara_deqiqe': 90,
       'baslangic': '2026-12-30', 'api': 'v27.0', 'ortuk_ms': 6000,
       **json.load(open(os.path.join(ROOT, 'instagram.json'), encoding='utf-8'))}
SF = os.path.join(ROOT, 'data', 'instagram.json'); TZ = ZoneInfo(CFG['saat_qursagi'])
GRAPH = os.environ.get('IG_GRAPH', 'https://graph.facebook.com'); RUP = os.environ.get('IG_RUPLOAD', 'https://rupload.facebook.com')
WAIT = float(os.environ.get('IG_WAIT', '15')); TOKEN = os.environ.get('IG_TOKEN', '').strip()

class Xeta(Exception): pass
class ApiXeta(Xeta):
    def __init__(s, msg, code=None, sub=None): super().__init__(msg); s.code, s.sub = code, sub

def clean(s): return str(s).replace(TOKEN, '***') if TOKEN else str(s)
def say(s):
    print(clean(s), flush=True); f = os.environ.get('GITHUB_STEP_SUMMARY')
    if f: open(f, 'a', encoding='utf-8').write(clean(s) + '\n\n')
def now(): return dt.datetime.fromisoformat(os.environ['IG_NOW']).astimezone(TZ) if os.environ.get('IG_NOW') else dt.datetime.now(TZ)

# ---------- veziyyet ----------
def load():
    s = json.load(open(SF, encoding='utf-8')) if os.path.exists(SF) else {}
    return {'paylasilan': s.get('paylasilan', []), 'gozleyen': s.get('gozleyen')}
def git(*a): return subprocess.run(['git', *a], cwd=ROOT, capture_output=True, text=True)
def save(s, msg):
    os.makedirs(os.path.dirname(SF), exist_ok=True)
    with open(SF, 'w', encoding='utf-8') as f: json.dump(s, f, ensure_ascii=False, indent=1); f.write('\n')
    if os.environ.get('IG_NOGIT'): return
    git('add', 'data/instagram.json')
    c = git('-c', 'user.name=github-actions[bot]', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com', 'commit', '-m', msg)
    if c.returncode: raise Xeta('Qeyd commit olunmadi: ' + c.stderr[-200:])
    for i in range(6):
        if git('push').returncode == 0: return
        git('-c', 'user.name=github-actions[bot]', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com', 'pull', '--rebase'); time.sleep(2 + i * 2)
    raise Xeta('Qeyd GitHub-a yazilmadi, tekrar paylasim riski olmasin deye dayandi')

# ---------- novbe ----------
def gh(*a):
    r = subprocess.run(['gh', *a], cwd=ROOT, capture_output=True, text=True)
    if r.returncode: raise Xeta('GitHub: ' + r.stderr[-300:])
    return r.stdout
def queue(s, every=False):
    done = {p['id'] for p in s['paylasilan']}; out = []
    for t in sorted(x['tagName'] for x in json.loads(gh('release', 'list', '--limit', '60', '--json', 'tagName'))):
        if not re.fullmatch(r'\d{4}-\d\d-\d\d', t) or (t < CFG['baslangic'] and not every): continue
        for n in sorted(a['name'] for a in json.loads(gh('release', 'view', t, '--json', 'assets'))['assets']):
            m = re.fullmatch(r'\d{4}-\d\d-\d\d_\d+_([A-Za-z0-9]+)\.mp4', n)
            if m and m[1] not in done: out.append({'id': m[1], 'tag': t, 'fayl': n})
    return out

def due(s):
    """Bugunku saatlardan nece dene kecib ve nece paylasim olub?"""
    if not CFG['aktiv']: return False, 'instagram.json faylinda sondurulub'
    if not TOKEN: return False, 'IG_TOKEN hele elave olunmayib'
    if not any(p.get('media') for p in s['paylasilan']) and not s['gozleyen']: return False, 'ilk paylasim el ile edilmelidir (paylas)'
    n = now(); passed = sum(n.strftime('%H:%M') >= h for h in CFG['saatlar'])
    ts = [dt.datetime.fromisoformat(p['vaxt']).astimezone(TZ) for p in s['paylasilan'] if p.get('media')]
    today = sum(t.date() == n.date() for t in ts)
    if today >= passed: return False, f'bu gun {today} paylasim olub, novbeti saat gozlenilir'
    if ts and (n - max(ts)).total_seconds() < CFG['en_az_ara_deqiqe'] * 60: return False, 'evvelki paylasimdan az vaxt kecib'
    return True, 'vaxtidir'

# ---------- metn ----------
def caption(pid):
    with open(os.path.join(ROOT, 'data', 'puzzles.csv'), encoding='utf-8') as f: r = next((r for r in csv.DictReader(f) if r['id'] == pid), None)
    if not r: raise Xeta('Tapmaca siyahida yoxdur: ' + pid)
    h = int(hashlib.sha1(pid.encode()).hexdigest(), 16); n = len(r['moves'].split()) // 2; k = int(r['rating'])
    side = 'Beyaz' if r['fen'].split()[1] == 'b' else 'Siyah'
    q = f'{n} hamlede mat' if int(r['mate']) else 'Kazandıran hamleyi bul'
    ask = ['Kaç saniyede buldun? Yorumlara yaz 👇', 'İlk hamleyi yorumlara yaz 👇', 'Süre dolmadan bulabildin mi? 👇', 'Bunu çözebilecek bir arkadaşını etiketle 👇', 'Takıldıysan kaydet, sonra tekrar dene 🔖'][h % 5]
    lvl = 'Başlangıç' if k < 1200 else 'Orta' if k < 1600 else 'Zor' if k < 2000 else 'Usta'
    tags = ['#satranç #satrançbulmacası #şahmat #chess #chesspuzzle', '#satranç #satrançtaktikleri #zeka #chess #chesstactics', '#satranç #satrançbulmacası #zekaoyunları #chess #checkmate'][h // 5 % 3]
    return f'{q}! {side} oynar. ♟️\n{ask}\n\nZorluk: {k} ({lvl})\nBulmaca: Lichess #{pid}\n\n{tags}'

# ---------- API ----------
def call(url, method='GET', body=None, headers=None, raw=None, timeout=120):
    h = {'Authorization': 'Bearer ' + TOKEN, **(headers or {})}; data = raw
    if body is not None: data = json.dumps(body).encode(); h['Content-Type'] = 'application/json'
    try:
        with urllib.request.urlopen(urllib.request.Request(url, data=data, method=method, headers=h), timeout=timeout) as r: return json.loads(r.read() or b'{}')
    except urllib.error.HTTPError as e:
        t = e.read().decode('utf-8', 'replace')
        try: j = json.loads(t)
        except ValueError: j = {}
        x = j.get('error') or j.get('debug_info') or {}; c = x.get('code')
        m = x.get('error_user_msg') or x.get('message') or t[:300]
        hint = {190: ' -> Token etibarsizdir ve ya vaxti bitib: yenisini yarat, IG_TOKEN-i yenile', 10: ' -> Icaze catmir: instagram_content_publish', 200: ' -> Icaze catmir: instagram_content_publish',
                4: ' -> API limiti, sonra ozu tekrar edecek', 9: ' -> Gundelik paylasim limiti'}.get(c, '')
        raise ApiXeta(f'Meta API {e.code} (kod {c}): {m}{hint}', c, x.get('error_subcode')) from None
    except (urllib.error.URLError, TimeoutError, ConnectionError) as e: raise ApiXeta(f'Sebeke xetasi: {e}') from None
def g(path, method='GET', **p):
    u = f'{GRAPH}/{CFG["api"]}/{path}'
    return call(u, method, body=p) if method == 'POST' else call(u + '?' + urllib.parse.urlencode(p))

def account():
    if not TOKEN: raise Xeta('IG_TOKEN yoxdur: Settings > Secrets and variables > Actions')
    try: a = g('me/assigned_instagram_accounts', fields='id,username').get('data', [])
    except ApiXeta as e:
        if e.code == 190: raise
        a = []
    if not a:   # Facebook Login ile alinmis token
        try: a = [x['instagram_business_account'] for x in g('me/accounts', fields='instagram_business_account{id,username}').get('data', []) if x.get('instagram_business_account')]
        except ApiXeta: a = []
    if CFG['hesab']: a = [x for x in a if x.get('username', '').lower() == CFG['hesab'].lower().lstrip('@')]
    if not a: raise Xeta('Bu token-e bagli Instagram hesabi tapilmadi')
    if len(a) > 1: raise Xeta('Bir nece hesab var, instagram.json-da "hesab" yaz: ' + ', '.join(x.get('username', x['id']) for x in a))
    return a[0]

def status(cid): return g(cid, fields='id,status,status_code')
def wait_ready(cid):
    for _ in range(40):
        s = status(cid); c = s.get('status_code')
        if c in ('FINISHED', 'PUBLISHED'): return c
        if c in ('ERROR', 'EXPIRED'): raise Xeta(f'Instagram videonu qebul etmedi: {s.get("status", c)}')
        time.sleep(WAIT)
    raise Xeta('Instagram videonu 10 deqiqede emal etmedi')

def convert(src, dst):
    """Instagram teleb: AAC 128k, edit list yoxdur, moov evvelde. Goruntu oldugu kimi kopyalanir."""
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-map', '0:v', '-map', '0:a', '-c:v', 'copy', '-af', 'adelay=45:all=1', '-c:a', 'aac', '-b:a', '128k', '-ar', '48000',
                    '-use_editlist', '0', '-movflags', '+faststart', '-shortest', dst], check=True)

def finish(s, acc):
    """gozleyen konteyneri yayimla. Yarimciq qalmis isde evvelce yayimlanib-yayimlanmadigini yoxlayir (tekrar paylasmamaq ucun)."""
    p = s['gozleyen']; mid = None
    if status(p['konteyner']).get('status_code') != 'PUBLISHED':
        try: mid = g(f'{acc["id"]}/media_publish', 'POST', creation_id=p['konteyner'])['id']
        except ApiXeta:
            time.sleep(WAIT)
            if status(p['konteyner']).get('status_code') != 'PUBLISHED': raise
    link = ''
    if mid:
        try: link = g(mid, fields='permalink').get('permalink', '')
        except ApiXeta: pass
    s['paylasilan'].append({'id': p['id'], 'fayl': p['fayl'], 'media': mid or 'yayimlandi', 'link': link, 'vaxt': now().isoformat(timespec='seconds')}); s['gozleyen'] = None
    save(s, f'Instagram: {p["id"]} paylasildi'); say(f'✅ Paylasildi: {p["fayl"]} {link}')

def post(pid=None):
    s = load(); acc = account(); say(f'Hesab: @{acc.get("username")}')
    if s['gozleyen']:
        c = status(s['gozleyen']['konteyner']).get('status_code')
        if c in ('FINISHED', 'PUBLISHED', 'IN_PROGRESS'): wait_ready(s['gozleyen']['konteyner']); return finish(s, acc)
        s['gozleyen'] = None
    if pid and any(p['id'] == pid for p in s['paylasilan']): raise Xeta(f'{pid} artiq paylasilib')
    q = queue(s, every=bool(pid)); v = next((x for x in q if x['id'] == pid), None) if pid else (q[0] if q else None)
    if not v: 
        if pid: raise Xeta(f'{pid} Releases-de tapilmadi')
        return say('Novbede video yoxdur')
    text = caption(v['id'])
    with tempfile.TemporaryDirectory() as d:
        gh('release', 'download', v['tag'], '--pattern', v['fayl'], '--dir', d); f = os.path.join(d, 'ig.mp4'); convert(os.path.join(d, v['fayl']), f)
        data = open(f, 'rb').read()
    for i in range(3):
        try:
            cid = g(f'{acc["id"]}/media', 'POST', media_type='REELS', upload_type='resumable', caption=text, share_to_feed=True, thumb_offset=CFG['ortuk_ms'])['id']
            r = call(f'{RUP}/ig-api-upload/{CFG["api"]}/{cid}', 'POST', raw=data, timeout=600, headers={'Authorization': 'OAuth ' + TOKEN, 'offset': '0', 'file_size': str(len(data)), 'Content-Type': 'application/octet-stream'})
            if not r.get('success'): raise ApiXeta('Yukleme alinmadi: ' + str(r)[:200])
            wait_ready(cid); break
        except Xeta as e:
            if i == 2 or getattr(e, 'code', None) in (190, 10, 200, 9): raise
            say(f'Yeniden cehd {i + 2}/3: {e}'); time.sleep(WAIT * 2)
    s['gozleyen'] = {**v, 'konteyner': cid}; save(s, f'Instagram: {v["id"]} yayimlanir'); finish(s, acc)

def check():
    a = account(); s = load(); q = queue(s); say(f'✅ Token isleyir. Hesab: @{a.get("username")}')
    try: g(f'{a["id"]}/content_publishing_limit', fields='quota_usage,config'); say('✅ Paylasim icazesi var')
    except ApiXeta as e: raise Xeta(f'Hesab gorunur, amma paylasim icazesi yoxlanmadi: {e}')
    try:
        x = g('debug_token', input_token=TOKEN).get('data', {}); t = x.get('expires_at')
        say('Token muddeti: ' + ('bitmir' if t == 0 else dt.datetime.fromtimestamp(t, TZ).strftime('%d.%m.%Y') if t else 'melum deyil'))
        if t and t - time.time() < 10 * 86400: print('::warning::Instagram token-inin vaxti 10 gunden az qalib')
    except ApiXeta: say('Token muddetini Meta gostermedi (Meta panelinde konfiqurasiyada bax)')
    say(f'Novbede {len(q)} video var' + (f', birinci: {q[0]["fayl"]}\n\n```\n{caption(q[0]["id"])}\n```' if q else ''))

if __name__ == '__main__':
    op, arg = (sys.argv[1:] + ['', ''])[:2]
    try:
        if arg and not re.fullmatch(r'[A-Za-z0-9]{1,12}', arg): raise Xeta('Yanlis ID')
        if op == 'plan':
            ok, why = due(load()); print(('Paylasilacaq: ' if ok else 'Paylasilmir: ') + why)
            if os.environ.get('GITHUB_OUTPUT'): open(os.environ['GITHUB_OUTPUT'], 'a').write(f'vaxt={"beli" if ok else "xeyr"}\n')
        elif op == 'yoxla': check()
        elif op == 'paylas': post(arg or None)
        elif op == 'kec':
            if not arg: raise Xeta('ID yaz')
            s = load(); s['paylasilan'].append({'id': arg, 'el_ile': True, 'vaxt': now().isoformat(timespec='seconds')}); save(s, f'Instagram: {arg} kecildi'); say(f'{arg} novbeden cixarildi')
        else: raise SystemExit(__doc__)
    except (Xeta, subprocess.CalledProcessError) as e:
        print('::error::' + clean(e).replace('%', '%25').replace('\n', '%0A')); sys.exit(1)
