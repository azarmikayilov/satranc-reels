"""Lichess acik bulmaca veritabanindan havuz secer -> data/puzzles.csv (bir kez calisir).
Yeniden secmek icin data/puzzles.csv dosyasini sil; kullanilanlar data/used.json'da kaldigi icin tekrar gelmez."""
import csv, hashlib, heapq, io, json, os, sys, urllib.request
import chess, zstandard
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'src'))
import prep
URL = 'https://database.lichess.org/lichess_db_puzzle.csv.zst'
CFG = json.load(open(os.path.join(ROOT, 'config.json'), encoding='utf-8'))
S = CFG['secim']
BANDS = [tuple(b) for b in S['puan_araliklari']]          # [en az, en cok, oran]

def band(r):
    return next((i for i, (a, b, _) in enumerate(BANDS) if a <= r <= b), None)

def good(fen, moves, mate):
    """Matsizlarda net kazanc sarti: son hamle tas alir (>=3 puan) ya da vezir cikar."""
    try: p = prep.build('x', fen, moves, 0)
    except ValueError: return False
    if any(m['promo'] not in (None, 'q') for m in p['moves']) or p['moves'][-1]['rook']: return False
    if mate or p['mate']: return mate and p['mate']
    b = chess.Board(fen); b.push_uci(moves.split()[0]); us = b.turn; before = prep.material(b, us)
    for u in moves.split()[1:]: b.push_uci(u)
    last = p['moves'][-1]
    return prep.material(b, us) - before >= 3 and (prep.VAL.get(last['captureType'], 0) >= 3 or last['promo'] == 'q')

def main(src=URL, size=S['havuz']):
    used = set(json.load(open(os.path.join(ROOT, 'data/used.json'))))
    want = {(i, m): round(size * share * (S['mat_orani'] if m else 1 - S['mat_orani'])) for i, (_, _, share) in enumerate(BANDS) for m in (True, False)}
    heaps = {k: [] for k in want}; seen = ok = 0
    req = urllib.request.Request(src, headers={'User-Agent': 'satranc-reels'}) if '://' in src else None
    raw = urllib.request.urlopen(req, timeout=120) if req else open(src, 'rb')
    with raw, zstandard.ZstdDecompressor().stream_reader(raw, read_across_frames=True) as z:
        for r in csv.DictReader(io.TextIOWrapper(z, encoding='utf-8', newline='')):
            seen += 1
            if int(r['Popularity']) < S['en_az_populerlik'] or int(r['NbPlays']) < S['en_az_oynanma']: continue
            n = len(r['Moves'].split()) // 2; b = band(int(r['Rating']))
            if b is None or not S['en_az_hamle'] <= n <= S['en_cok_hamle'] or r['PuzzleId'] in used: continue
            ok += 1; k = (b, 'mate' in r['Themes'].split())
            key = -int(hashlib.sha1(r['PuzzleId'].encode()).hexdigest()[:12], 16)   # sabit ama rastgele sira
            item = (key, r['PuzzleId'], r['FEN'], r['Moves'], int(r['Rating'])); h = heaps[k]
            if len(h) < want[k] * 5: heapq.heappush(h, item)
            elif item > h[0]: heapq.heapreplace(h, item)
    print(f'{seen} bulmaca okundu, {ok} tanesi filtreden gecti')
    pools = {k: [x for x in sorted(h, reverse=True) if good(x[2], x[3], k[1])][:want[k]] for k, h in heaps.items()}
    total = sum(map(len, pools.values()))
    if not total: raise SystemExit('Uygun bulmaca bulunamadi')
    share = {k: len(v) / total for k, v in pools.items()}; taken = dict.fromkeys(pools, 0); rows = []
    for i in range(total):      # turleri esit araliklarla dagit
        k = max((k for k in pools if taken[k] < len(pools[k])), key=lambda k: share[k] * (i + 1) - taken[k])
        x = pools[k][taken[k]]; taken[k] += 1; rows.append([x[1], x[2], x[3], x[4], int(k[1])])
    with open(os.path.join(ROOT, 'data/puzzles.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f); w.writerow(['id', 'fen', 'moves', 'rating', 'mate']); w.writerows(rows)
    print(f'{total} bulmaca secildi:', {f'{BANDS[k[0]][0]}-{BANDS[k[0]][1]} ' + ('mat' if k[1] else 'matsiz'): len(v) for k, v in pools.items()})

if __name__ == '__main__': main(*sys.argv[1:2])
