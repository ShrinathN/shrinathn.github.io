# Run inside FreeCAD GUI (offscreen):  flatpak run --env=QT_QPA_PLATFORM=offscreen org.freecad.FreeCAD export_cad.py
# Exports the visible solids of each FCStd in cad_jobs.txt to <out>/<name>_raw.glb
import FreeCAD, FreeCADGui, os
HERE = '/home/shinu/Documents/C/shrinathn.github.io/scripts'
OUT = os.environ.get('CAD_OUT', '/tmp/claude-1000/s/996763394836/scratchpad/cad')
FreeCADGui.showMainWindow()
import ImportGui
def shown(gd, o):
    v = gd.getObject(o.Name)
    if not v or not v.Visibility: return False
    seen = set()
    g = o.getParentGroup() or o.getParentGeoFeatureGroup()
    while g is not None and g.Name not in seen:   # containing folders / App::Part must be visible too
        seen.add(g.Name)
        gv = gd.getObject(g.Name)
        if g.TypeId in ('App::Part', 'App::DocumentObjectGroup') and gv and not gv.Visibility: return False
        g = g.getParentGroup() or g.getParentGeoFeatureGroup()
    return True
for line in open(HERE + '/cad_jobs.txt').read().strip().splitlines():
    name, path = line.split('|')
    try:
        doc = FreeCAD.openDocument(path); gd = FreeCADGui.getDocument(doc.Name)
        objs = [o for o in doc.Objects if hasattr(o, 'Shape') and o.TypeId not in ('App::Part', 'App::DocumentObjectGroup')
                and not o.TypeId.startswith('Sketcher') and not (o.TypeId.startswith('PartDesign::') and o.TypeId != 'PartDesign::Body') and not o.Shape.isNull() and o.Shape.Faces and shown(gd, o)]
        # drop objects whose shape is already included by a visible parent (e.g. features inside a Body)
        objs = [o for o in objs if not any(o in getattr(p, 'Group', []) and p in objs for p in doc.Objects)]
        ImportGui.export(objs, '%s/%s_raw.glb' % (OUT, name))
        print('OK', name, len(objs), [o.Label for o in objs][:12], flush=True)
        FreeCAD.closeDocument(doc.Name)
    except Exception as e:
        print('FAIL', name, e, flush=True)
os._exit(0)
