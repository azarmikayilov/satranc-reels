"""Lichess satiri -> bulmaca verisi: tahta, hamleler, Turkce notasyon, zamanlama."""
import chess
TR = str.maketrans({'K': 'Ş', 'Q': 'V', 'R': 'K', 'B': 'F', 'N': 'A'})
VAL = {'p': 1, 'n': 3, 'b': 3, 'r': 5, 'q': 9, 'k': 0}

def tr(san):
    return san if san.startswith('O-') else san.translate(TR)

def material(b, side):
    return sum(VAL[p.symbol().lower()] * (1 if p.color == side else -1) for p in b.piece_map().values())

def timeline(n, mate, think=7):
    """n = cozen tarafin hamle sayisi (1-3). Son hamle 'son darbe' olarak ayrilir."""
    mid = {1: [], 2: [[12.0, 12.65], [13.55, 14.1]],
           3: [[12.0, 12.6], [13.0, 13.5], [13.95, 14.5], [14.9, 15.4]]}[n]
    fin = {1: 12.3, 2: 15.0, 3: 16.0}[n]
    d = think - 7; mid = [[round(x + d, 3) for x in m] for m in mid]; fin += d
    hit = fin + 1.15
    return dict(open=2.0, quiz=4.0, stop=11.0 + d, sol=12.0 + d, fin=fin, drop=hit - .29, hit=hit, fall=hit + .35,
                close=fin + 2.15, end=round(fin + 5.0, 3), moves=[[2.75, 3.4], *mid, [fin, hit]])

def build(pid, fen, moves, rating, url='', style='3d', think=7):
    b = chess.Board(fen)
    if not b.is_valid(): raise ValueError('gecersiz FEN ' + pid)
    solver = not b.turn; ms = moves.split() if isinstance(moves, str) else moves
    if len(ms) % 2 or not 1 <= len(ms) // 2 <= 3: raise ValueError('hamle sayisi 1-3 olmali ' + pid)
    ids, pieces = {}, []
    for sq, p in b.piece_map().items():
        ids[sq] = len(pieces)
        pieces.append(dict(id=len(pieces), type=p.symbol().lower(), white=p.color, sq=chess.square_name(sq)))
    start_king = chess.square_name(b.king(b.turn)); start_check = start_king if b.is_check() else None
    out, fens = [], []
    for u in ms:
        m = chess.Move.from_uci(u)
        if m not in b.legal_moves: raise ValueError(f'kuraldisi hamle {u} {pid}')
        e = dict(uci=u, san=tr(b.san(m)), white=b.turn, piece=ids[m.from_square], frm=u[:2], to=u[2:4],
                 capture=None, captureType=None, rook=None, promo=chess.piece_symbol(m.promotion) if m.promotion else None)
        if b.is_capture(m):
            cs = m.to_square if not b.is_en_passant(m) else chess.square(chess.square_file(m.to_square), chess.square_rank(m.from_square))
            e['captureType'] = b.piece_at(cs).symbol().lower(); e['capture'] = ids.pop(cs)
        if b.is_castling(m):
            r = chess.square_rank(m.from_square); k = chess.square_file(m.to_square) == 6
            a, c = chess.square(7 if k else 0, r), chess.square(5 if k else 3, r)
            ids[c] = ids.pop(a); e['rook'] = [ids[c], chess.square_name(a), chess.square_name(c)]
        ids[m.to_square] = ids.pop(m.from_square); b.push(m)
        e['check'] = chess.square_name(b.king(b.turn)) if b.is_check() else None
        out.append(e); fens.append(b.board_fen())
    mate, last = b.is_checkmate(), out[-1]
    head = ('ŞAH MAT!' if mate else 'YENİ VEZİR!' if last['promo'] == 'q' else
            {'q': 'VEZİR DÜŞTÜ!', 'r': 'KALE DÜŞTÜ!', 'b': 'FİL DÜŞTÜ!', 'n': 'AT DÜŞTÜ!'}.get(last['captureType'], 'KAZANDI!'))
    n = len(ms) // 2
    return dict(id=pid, rating=int(rating), url=url, whiteToSolve=solver, mate=mate, n=n, head=head, king=start_king,
                startCheck=start_check, finalKing=chess.square_name(b.king(not solver)), pieces=pieces, moves=out,
                fens=fens, style=style, T=timeline(n, mate, think))
