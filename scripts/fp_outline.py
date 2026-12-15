"""Helpers to read a footprint's outline (F.Fab, else F.CrtYd, else pads) in footprint-local mm."""
import re

def blocks(text, head):
    """Yield (start, end) spans of '(head ...)' s-expressions."""
    i = 0
    pat = re.compile(r'\((%s)[\s\n]' % head)
    while True:
        m = pat.search(text, i)
        if not m: return
        depth, j = 0, m.start()
        while j < len(text):
            c = text[j]
            if c == '"':
                j = text.index('"', j + 1)
            elif c == '(':
                depth += 1
            elif c == ')':
                depth -= 1
                if depth == 0: break
            j += 1
        yield m.start(), j + 1
        i = j + 1

def outline(fp):
    for layer in ('F.Fab', 'B.Fab', 'F.CrtYd', 'B.CrtYd'):
        pts = []
        for kind in ('fp_line', 'fp_rect', 'fp_poly', 'fp_circle'):
            for s, e in blocks(fp, kind):
                b = fp[s:e]
                if re.search(r'\(layer "?%s"?\)' % re.escape(layer), b):
                    pts += [(float(x), float(y)) for x, y in re.findall(r'\((?:start|end|xy|center) (-?[\d.]+) (-?[\d.]+)\)', b)]
        if len(pts) >= 2:
            xs, ys = [p[0] for p in pts], [p[1] for p in pts]
            return min(xs), min(ys), max(xs), max(ys), layer
    pads = [(float(x), float(y)) for x, y in re.findall(r'\(pad [^\n]*?\(at (-?[\d.]+) (-?[\d.]+)', fp)]
    if pads:
        xs, ys = [p[0] for p in pads], [p[1] for p in pads]
        return min(xs) - 1, min(ys) - 1, max(xs) + 1, max(ys) + 1, 'pads'
    return None

def pads(fp):
    return [(float(x), float(y)) for x, y in re.findall(r'\(pad [^\n]*?\(at (-?[\d.]+) (-?[\d.]+)', fp)]
