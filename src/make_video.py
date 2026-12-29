"""Tek bulmacadan video: python src/make_video.py --id X [--fen .. --moves .. --rating ..] [--out out]"""
import argparse, json, os, subprocess, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import prep, page
ROOT = page.ROOT
def run(*c, **k): return subprocess.run(c, cwd=ROOT, check=True, **k)

def make(pid, fen, moves, rating, url='', out='out', stills=None, name=None, style=None):
    with open(os.path.join(ROOT, 'config.json'), encoding='utf-8') as f: g = json.load(f).get('gorunum', {})
    n = len(moves.split()) // 2; style = style or g.get('stil', '3d')
    p = prep.build(pid, fen, moves, rating, url, style, int(g.get('dusunme_saniyesi', {}).get(str(n), 7)))
    d = os.path.join(ROOT, 'build', pid); os.makedirs(d, exist_ok=True)
    out = os.path.abspath(out); os.makedirs(out, exist_ok=True)
    pj, pg = os.path.join(d, 'puzzle.json'), os.path.join(d, 'page.html')
    with open(pj, 'w', encoding='utf-8') as f: json.dump(p, f, ensure_ascii=False)
    page.write(p, pg)
    # 1) sahnedeki taslar her hamleden sonra python-chess ile ayni mi?
    r = run('node', 'src/render.mjs', 'check', pg, capture_output=True, text=True).stdout
    boards = json.loads(next(l for l in r.splitlines() if l.startswith('BOARDS '))[7:])
    if boards != p['fens']: raise SystemExit(f'TAHTA HATASI {pid}\n{boards}\n{p["fens"]}')
    print('tahta dogrulandi:', ' '.join(m['san'] for m in p['moves']), '| mat' if p['mate'] else '| ' + p['head'], flush=True)
    if stills:
        run('node', 'src/render.mjs', 'still', pg, stills, d); return d
    # 2) goruntu: cekirdek sayisi kadar parca
    t0 = time.time(); N = round(p['T']['end'] * 30); k = max(1, min(4, os.cpu_count() or 2)); cut = [round(N * i / k) for i in range(k + 1)]
    segs = [os.path.join(d, f'seg{i}.mp4') for i in range(k)]
    for s in segs:
        if os.path.exists(s): os.remove(s)
    ps = [subprocess.Popen(['node', 'src/render.mjs', 'seg', pg, str(cut[i]), str(cut[i + 1]), segs[i]], cwd=ROOT) for i in range(k)]
    if any([q.wait() for q in ps]): raise SystemExit('render hatasi ' + pid)
    with open(os.path.join(d, 'list.txt'), 'w') as f: f.write(''.join(f"file '{s}'\n" for s in segs))
    # 3) ses ve birlestirme
    wav = os.path.join(d, 'audio.wav'); run(sys.executable, 'src/audio.py', pj, wav)
    base = name or f'satranc-{pid}'; mp4 = os.path.join(out, base + '.mp4')
    run('ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', os.path.join(d, 'list.txt'), '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
        '-af', 'aresample=192000,alimiter=limit=0.75:level=false,aresample=48000', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', mp4)
    # 4) son kontrol
    r = run('ffprobe', '-v', 'error', '-count_packets', '-select_streams', 'v:0', '-show_entries', 'stream=codec_name,width,height,nb_read_packets', '-of', 'json', mp4, capture_output=True, text=True).stdout
    st = json.loads(r)['streams'][0]; got = (st['codec_name'], int(st['width']), int(st['height']), int(st['nb_read_packets']))
    if got != ('h264', 1080, 1920, N): raise SystemExit(f'VIDEO HATASI {pid}: {got}, beklenen {N} kare')
    side = 'Beyaz' if p['whiteToSolve'] else 'Siyah'
    q = f'{p["n"]} hamlede mat' if p['mate'] else 'Kazandıran hamleyi bul'
    with open(os.path.join(out, base + '.txt'), 'w', encoding='utf-8') as f:
        f.write(f'{q}! {side} oynar. ♟️\nKaç saniyede buldun? Yorumlara yaz 👇\n\nZorluk: {p["rating"]}\nBulmaca: Lichess #{pid}\n\n#satranç #satrançbulmacası #şahmat #chess #chesspuzzle #zeka\n')
    print(f'{mp4} hazir, {time.time() - t0:.0f} sn', flush=True); return mp4

if __name__ == '__main__':
    a = argparse.ArgumentParser(description='Havuzdan: --id X | elle: --id X --fen .. --moves .. --rating ..')
    a.add_argument('--id', required=True)
    for k in ('fen', 'moves', 'rating', 'stills', 'name', 'style'): a.add_argument('--' + k)
    a.add_argument('--out', default='out'); o = a.parse_args()
    if not o.fen:
        sys.path.insert(0, os.path.join(ROOT, 'tools')); import pool
        r = next((r for r in pool.rows() if r['id'] == o.id), None)
        if not r: raise SystemExit('Havuzda yok: ' + o.id)
        o.fen, o.moves, o.rating = r['fen'], r['moves'], r['rating']
    try: make(o.id, o.fen, o.moves, o.rating, out=o.out, stills=o.stills, name=o.name, style=o.style)
    except (Exception, SystemExit) as e:
        if os.environ.get('GITHUB_ACTIONS'):      # xeta sebebi Actions sehifesinde aciq gorunsun
            print('::error::' + f'{type(e).__name__}: {e}'.replace('%', '%25').replace('\r', '').replace('\n', '%0A')[:900], flush=True)
        raise
