from opcoes import *
for f in (aconchego, aventura, baiao):
    s, _ = f(); L = [(t, t + d, k, n) for n, q in s.tr.items() if not q['kit'] and n not in ('zabumba', 'bumbo', 'agogo', 'timpano') for t, d, k, v in q['n']]; seen = {}
    for i, (a, b, k, n) in enumerate(L):
        for c, d, j, m in L[i + 1:]:
            o = (min(b, d) - max(a, c)) * 60 / s.bpm
            if o > .33 and (k - j) % 12 in (1, 11): seen[(round(max(a, c), 2), n, k, m, j)] = round(o, 2)
    print(f.__name__, len(seen)); [print('  ', k, v) for k, v in sorted(seen.items())]
