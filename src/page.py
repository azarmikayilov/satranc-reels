"""Bulmaca verisi + sahne kodu -> tek parca HTML sayfa."""
import json, base64, subprocess, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RANGES = [('latin', 'U+0000-00FF,U+0131,U+0152-0153,U+2000-206F'), ('latin-ext', 'U+0100-0130,U+0132-0151,U+0154-02FF,U+1E00-1EFF')]
def rd(p, m='r'):
    with open(os.path.join(ROOT, p), m, **({} if 'b' in m else {'encoding': 'utf-8'})) as f: return f.read()
def write(puzzle, out):
    b = out + '.bundle.js'
    subprocess.run(['npx', 'esbuild', 'src/scene.js', '--bundle', '--minify', '--format=iife', '--outfile=' + os.path.abspath(b), '--log-level=error'], cwd=ROOT, check=True)
    font = ''.join("@font-face{font-family:Anton;src:url(data:font/woff2;base64,%s);unicode-range:%s}" % (base64.b64encode(rd(f'node_modules/@fontsource/anton/files/anton-{s}-400-normal.woff2', 'rb')).decode(), u) for s, u in RANGES)
    js = lambda s: s.replace('</', '<\\/')
    with open(b, encoding='utf-8') as f: bundle = f.read()
    with open(out, 'w', encoding='utf-8') as f:
        f.write(f"<!DOCTYPE html><meta charset=utf-8><style>{font}body{{margin:0;background:#000}}</style><body><script>window.PUZZLE={js(json.dumps(puzzle, ensure_ascii=False))};window.MODELS={rd('data/models.json')};</script><script>{js(rd('src/direct.js'))}</script><script id=s type=text/plain>{bundle.replace('</script', '<' + chr(92) + '/script')}</script><script>Promise.all([document.fonts.load('80px Anton','A'),document.fonts.load('80px Anton','Şğİ')]).then(()=>{{const e=document.createElement('script');e.textContent=document.getElementById('s').textContent;document.body.append(e);}});</script>")
