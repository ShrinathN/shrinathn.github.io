#!/usr/bin/env python3
"""Rewrite every (model "...") path in a .kicad_pcb so the KiCad 10 flatpak can find it.

Old boards reference ${KICAD6_3DMODEL_DIR}, ${KISYS3DMOD}, ':KICAD7_3DMODEL_DIR:' aliases and .wrl files,
none of which exist in the current library (STEP only). This maps them all to real files and
prints the ones that still cannot be found.

usage: resolve_models.py board.kicad_pcb out.kicad_pcb
"""
import os, re, sys, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fp_outline import blocks, outline

HOST_LIB = glob.glob('/var/lib/flatpak/runtime/org.kicad.KiCad.Library.Packages3D/*/*/active/files/3dmodels')[0]
SANDBOX_LIB = '/app/extensions/Library/3dmodels'
EXTS = ['.step', '.stp', '.STEP', '.STP', '.wrl', '.WRL']

src, dst = sys.argv[1], sys.argv[2]
prj = os.path.dirname(os.path.abspath(src))
text = open(src, encoding='utf-8').read()
missing, fixed = [], 0
# every 3D file anywhere under the project folder (and its parent), for last-resort lookup by name
local = {}
for root in {prj, os.path.dirname(prj)}:
    for f in glob.glob(root + '/**/*.*', recursive=True):
        if os.path.splitext(f)[1] in EXTS:
            local.setdefault(os.path.basename(f).lower(), f)


def variants(path):
    base, ext = os.path.splitext(path)
    return [path] + [base + e for e in EXTS if e != ext]


# parts renamed in the KiCad 10 library (or a demo ships the model): same package, new file
RENAMED = {
    'QFN-16-1EP_3x3mm_P0.5mm_EP1.75x1.75mm': 'Package_DFN_QFN.3dshapes/UQFN-16-1EP_3x3mm_P0.5mm_EP1.75x1.75mm.step',
    'VQFN-24-1EP_4x4mm_P0.5mm_EP2.5x2.5mm': 'Package_DFN_QFN.3dshapes/HVQFN-24-1EP_4x4mm_P0.5mm_EP2.1x2.1mm.step',
    'SOIC-8-1EP_3.9x4.9mm_P1.27mm_EP2.41x3.3mm': 'Package_SO.3dshapes/SOIC-8-1EP_3.9x4.9mm_P1.27mm_EP2.41x3.81mm.step',
    'SOP-8_3.9x4.9mm_P1.27mm': 'Package_SO.3dshapes/SOIC-8_3.9x4.9mm_P1.27mm.step',
    'SOP-8_3.76x4.96mm_P1.27mm': 'Package_SO.3dshapes/SOIC-8_3.9x4.9mm_P1.27mm.step',
    'SOIC-8_5.275x5.275mm_P1.27mm': 'Package_SO.3dshapes/SOIC-8_5.3x5.3mm_P1.27mm.step',
    'BatteryHolder_MPD_BH-18650-PC': 'Battery.3dshapes/BatteryHolder_MPD_BH-18650-PC2.step',
}
DEMO_USB = glob.glob('/var/lib/flatpak/app/org.kicad.KiCad/*/*/active/files/share/kicad/demos/*/lib/3dmodels/Connector_USB.3dshapes/USB_C_Receptacle_HRO_TYPE-C-31-M-12.STEP')


# parts with no model in any KiCad library release: simple stand-ins built by make_extra_models.py
EXTRA = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'extra_3dmodels')


def resolve(raw):
    stem = os.path.splitext(os.path.basename(raw))[0]
    if os.path.exists(f'{EXTRA}/{stem}.step'):
        return f'{EXTRA}/{stem}.step'
    if stem in RENAMED and os.path.exists(os.path.join(HOST_LIB, RENAMED[stem])):
        return os.path.join(SANDBOX_LIB, RENAMED[stem])
    if stem == 'USB_C_Receptacle_HRO_TYPE-C-31-M-12' and DEMO_USB:
        return DEMO_USB[0].replace(DEMO_USB[0].split('/files/')[0] + '/files', '/app')
    p = raw.replace('\\', '/')
    p = re.sub(r'^:KICAD\d*_3DMODEL_DIR:', '${LIB}/', p)
    p = re.sub(r'\$\{(KICAD\d*_3DMODEL_DIR|KISYS3DMOD)\}', '${LIB}', p)
    p = p.replace('${KIPRJMOD}', prj)
    if p.startswith('${LIB}'):
        rel = p[len('${LIB}'):].lstrip('/')
        for v in variants(rel):
            if os.path.exists(os.path.join(HOST_LIB, v)):
                return os.path.join(SANDBOX_LIB, v)
    else:
        if not os.path.isabs(p):
            p = os.path.join(prj, p)
        for v in variants(p):
            if os.path.exists(v):
                return v
    # last resort: same file name somewhere in the project or library
    name = os.path.splitext(os.path.basename(p))[0].lower()
    for e in EXTS:
        if (name + e.lower()) in local:
            return local[name + e.lower()]
    hits = glob.glob(f'{HOST_LIB}/*/{os.path.splitext(os.path.basename(p))[0]}.step')
    if hits:
        return hits[0].replace(HOST_LIB, SANDBOX_LIB)
    return None


def sub(m):
    global fixed
    raw = m.group(1)
    r = resolve(raw)
    if r is None:
        missing.append(raw)
        return m.group(0)
    fixed += 1
    return f'(model "{r}"'


out = re.sub(r'\(model "([^"]+)"', sub, text)
out = re.sub(r'\(model ([^"\s()]+)', lambda m: sub(re.match(r'\(model "?([^"\s()]+)', m.group(0))) if not m.group(1).startswith('"') else m.group(0), out)


def place_extra(fp):
    """Stand-ins are centred on the origin: move each onto its footprint's outline."""
    m = re.search(r'\(model "' + re.escape(EXTRA) + r'/[^"]+"', fp)
    if not m:
        return fp
    o = outline(fp)
    cx, cy = ((o[0] + o[2]) / 2, (o[1] + o[3]) / 2) if o else (0, 0)
    s, e = next(blocks(fp[m.start():], 'model'))
    new = f'{m.group(0)} (offset (xyz {cx:.3f} {-cy:.3f} 0)) (scale (xyz 1 1 1)) (rotate (xyz 0 0 0)))'
    return fp[:m.start()] + new + fp[m.start() + e:]


# Footprints whose 3D model faces the wrong way: (footprint name, model file) -> Z rotation.
# ThunderPad's XKB U262 USB-C footprint borrows the GCT USB4105 model, which opens into the board.
TURN = {('Connector_USB:USB_C_Receptacle_XKB_U262-16XN-4BVC11',
         'USB_C_Receptacle_GCT_USB4105-xx-A_16P_TopMnt_Horizontal.step'): 180}


def turn_model(fp):
    for (fname, model), deg in TURN.items():
        if f'"{fname}"' not in fp[:200]:
            continue
        m = re.search(r'\(model "[^"]*' + re.escape(model) + r'"', fp)
        if m:
            s, e = next(blocks(fp[m.start():], 'model'))
            body = fp[m.start():m.start() + e]
            body = re.sub(r'\(rotate \(xyz ([-\d.]+) ([-\d.]+) ([-\d.]+)\)\)',
                          lambda r: f'(rotate (xyz {r.group(1)} {r.group(2)} {float(r.group(3)) + deg:g}))', body)
            fp = fp[:m.start()] + body + fp[m.start() + e:]
    return fp


for head in ('footprint', 'module'):
    spans = list(blocks(out, head))
    for s0, e0 in reversed(spans):
        out = out[:s0] + turn_model(place_extra(out[s0:e0])) + out[e0:]
open(dst, 'w', encoding='utf-8').write(out)
print(f'{os.path.basename(src)}: {fixed} resolved, {len(missing)} missing')
for m in sorted(set(missing)):
    print('   MISSING', m)
