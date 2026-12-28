"""python tools/pool.py pick 3 -> siradaki bulmacalar (JSON) | mark ID ID.. -> kullanildi olarak isaretle"""
import csv, json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PC, UJ = os.path.join(ROOT, 'data/puzzles.csv'), os.path.join(ROOT, 'data/used.json')
def rows():
    with open(PC, encoding='utf-8') as f: return list(csv.DictReader(f))
def used():
    with open(UJ) as f: return json.load(f)
if __name__ == '__main__':
    if sys.argv[1] == 'pick':
        n = max(1, min(10, int(sys.argv[2]))); u = set(used()); left = [r['id'] for r in rows() if r['id'] not in u]
        if not left: raise SystemExit('Havuz bitti: data/puzzles.csv dosyasini silip yeniden calistir')
        print(json.dumps([{'no': i + 1, 'id': x} for i, x in enumerate(left[:n])]))
    elif sys.argv[1] == 'mark':
        u = used(); u += [i for i in sys.argv[2:] if i not in u]
        with open(UJ, 'w') as f: json.dump(u, f, indent=0)
        print(len(u), 'bulmaca kullanildi')
