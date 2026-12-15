# Run inside FreeCAD (offscreen GUI, for colours):
#   flatpak run --env=QT_QPA_PLATFORM=offscreen org.freecad.FreeCAD make_extra_models.py
# Builds simple stand-in STEP models for parts that have a footprint but no 3D model in KiCad's library.
# Each model is centred on (0,0) with its base at z=0; resolve_models.py offsets it onto the footprint outline.
import FreeCAD as App, FreeCADGui as Gui, Part, json, os
HERE = '/home/shinu/Documents/C/shrinathn.github.io/scripts'
OUT = HERE + '/extra_3dmodels'
os.makedirs(OUT, exist_ok=True)
S = json.load(open(HERE + '/extra_sizes.json'))
Gui.showMainWindow()
import ImportGui
V = App.Vector

GREEN, SILVER, BLACK, GREY, BLUE, GOLD, WHITE, RED, NAVY = (
    (0.10, 0.42, 0.22), (0.78, 0.79, 0.81), (0.08, 0.08, 0.09), (0.30, 0.31, 0.33), (0.13, 0.33, 0.75),
    (0.85, 0.66, 0.25), (0.92, 0.92, 0.90), (0.75, 0.15, 0.12), (0.10, 0.12, 0.35))


def box(w, d, h, x=0, y=0, z=0):
    return Part.makeBox(w, d, h, V(x - w / 2, y - d / 2, z))


def cyl(r, h, x=0, y=0, z=0):
    return Part.makeCylinder(r, h, V(x, y, z))


def build(name, parts):
    doc = App.newDocument(name.replace('.', '_').replace('-', '_'))
    objs = []
    for i, (shape, col) in enumerate(parts):
        o = doc.addObject('Part::Feature', 'p%d' % i)
        o.Shape = shape
        o.ViewObject.ShapeColor = col
        objs.append(o)
    doc.recompute()
    ImportGui.export(objs, '%s/%s.step' % (OUT, name))
    App.closeDocument(doc.Name)
    print('made', name, flush=True)


def dims(stem):
    x0, y0, x1, y1 = S[stem]['bbox']
    return x1 - x0, y1 - y0, (x0 + x1) / 2, (y0 + y1) / 2


# LoRa modules: thin PCB with a metal can
for stem in ('HOPERF_RFM9XW_SMD', 'Ai-Thinker-Ra-01-LoRa'):
    w, d, _, _ = dims(stem)
    build(stem, [(box(w, d, 0.8), GREEN if 'RFM' in stem else BLACK),
                 (box(w - 1.6, d - 2.4, 1.6, z=0.8), SILVER)])

# nRF24L01 breakout: 2x4 header + module PCB standing on it
w, d, cx, cy = dims('nRF24L01_Breakout')
pads = [(px - cx, -(py - cy)) for px, py in S['nRF24L01_Breakout']['pads']]
parts = []
if pads:
    xs, ys = [p[0] for p in pads], [p[1] for p in pads]
    hx, hy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    parts.append((box(max(xs) - min(xs) + 2.54, max(ys) - min(ys) + 2.54, 2.5, hx, hy), BLACK))
    for px, py in pads:
        parts.append((box(0.64, 0.64, 8.5, px, py, -3.0), GOLD))
parts += [(box(w, d, 1.0, z=8.5), GREEN),
          (box(4, 4, 0.9, -2, 0, 9.5), BLACK),                     # nRF24L01+ chip
          (box(3.2, 1.6, 0.8, 3.5, 0, 9.5), SILVER)]               # crystal
build('nRF24L01_Breakout', parts)

# Cherry MX 1u switch (body centred on the footprint's fab outline)
build('SW_Cherry_MX_1.00u_PCB', [
    (box(14, 14, 5.0), BLACK),
    (Part.makeLoft([Part.Wire(Part.makePolygon([V(-7, -7, 5), V(7, -7, 5), V(7, 7, 5), V(-7, 7, 5), V(-7, -7, 5)])),
                    Part.Wire(Part.makePolygon([V(-5.5, -5, 11.6), V(5.5, -5, 11.6), V(5.5, 5, 11.6), V(-5.5, 5, 11.6), V(-5.5, -5, 11.6)]))], True), GREY),
    (box(4.0, 1.3, 3.6, z=11.6).fuse(box(1.2, 4.0, 3.6, z=11.6)), RED)])

# Hongfa JQC-3FF relay
w, d, _, _ = dims('Relay_SPDT_Hongfa_JQC-3FF_0XX-1Z')
build('Relay_SPDT_Hongfa_JQC-3FF_0XX-1Z', [(box(w, d, 15.3), BLUE)])

# XKB TS-1187A 5.1 mm SMD tactile switch
build('SW_Push_1P1T_XKB_TS-1187A', [(box(6.5, 5.1, 0.3), SILVER), (box(5.1, 5.1, 1.2, z=0.3), BLACK),
                                    (cyl(1.3, 0.5, z=1.5), GREY)])

# Molex U.FL receptacle
build('U.FL_Molex_MCRF_73412-0110_Vertical', [(box(2.6, 2.6, 0.35), WHITE), (cyl(1.0, 1.25, z=0.35), GOLD),
                                              (cyl(0.25, 1.1, z=0.35), GOLD)])
os._exit(0)
