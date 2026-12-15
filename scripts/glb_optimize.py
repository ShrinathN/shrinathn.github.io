#!/usr/bin/env python3
"""Shrink a GLB for the web: bake node transforms, merge every primitive that
shares a material into one, weld duplicate vertices, and quantize positions to
int16 and normals to int8 (KHR_mesh_quantization, supported by three.js and
<model-viewer>). Optional --grid snaps vertices (in metres) before welding.

usage: glb_optimize.py in.glb out.glb [--grid 1e-5] [--center] [--no-normals]
"""
import json, struct, sys
import numpy as np

CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def read_glb(path):
    d = open(path, 'rb').read()
    off, j, b = 12, None, b''
    while off < len(d):
        ln, typ = struct.unpack('<II', d[off:off + 8])
        chunk = d[off + 8:off + 8 + ln]
        if typ == 0x4E4F534A:
            j = json.loads(chunk)
        elif typ == 0x004E4942:
            b = chunk
        off += 8 + ln
    return j, b


def accessor(j, b, i):
    a = j['accessors'][i]
    bv = j['bufferViews'][a['bufferView']]
    dt = np.dtype(CT[a['componentType']])
    n = NC[a['type']]
    start = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    stride = bv.get('byteStride', 0)
    if stride and stride != dt.itemsize * n:
        raw = np.frombuffer(b, np.uint8, count=stride * a['count'], offset=start).reshape(-1, stride)
        arr = raw[:, :dt.itemsize * n].copy().view(dt).reshape(-1, n)
    else:
        arr = np.frombuffer(b, dt, count=a['count'] * n, offset=start).reshape(-1, n)
    if a.get('normalized'):
        arr = arr.astype(np.float32) / np.iinfo(dt).max
    return arr.astype(np.float64) if n > 1 or dt == np.float32 else arr


def node_matrix(n):
    if 'matrix' in n:
        return np.array(n['matrix'], dtype=np.float64).reshape(4, 4).T
    t = np.array(n.get('translation', [0, 0, 0]), dtype=np.float64)
    x, y, z, w = n.get('rotation', [0, 0, 0, 1])
    s = np.array(n.get('scale', [1, 1, 1]), dtype=np.float64)
    R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                  [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                  [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
    M = np.eye(4)
    M[:3, :3] = R * s
    M[:3, 3] = t
    return M


def main():
    args = sys.argv[1:]
    src, dst = args[0], args[1]
    grid = float(args[args.index('--grid') + 1]) if '--grid' in args else 0.0
    keep_normals = '--no-normals' not in args
    j, b = read_glb(src)
    groups = {}  # material -> list of (pos, nrm, idx)

    def walk(ni, parent):
        n = j['nodes'][ni]
        M = parent @ node_matrix(n)
        if 'mesh' in n:
            for pr in j['meshes'][n['mesh']]['primitives']:
                if pr.get('mode', 4) != 4:
                    continue
                P = accessor(j, b, pr['attributes']['POSITION'])
                P = P @ M[:3, :3].T + M[:3, 3]
                if 'NORMAL' in pr['attributes']:
                    N = accessor(j, b, pr['attributes']['NORMAL']) @ np.linalg.inv(M[:3, :3])
                else:
                    N = np.zeros_like(P)
                I = accessor(j, b, pr['indices']).reshape(-1).astype(np.int64) if 'indices' in pr else np.arange(len(P))
                if np.linalg.det(M[:3, :3]) < 0:
                    I = I.reshape(-1, 3)[:, ::-1].reshape(-1)
                groups.setdefault(pr.get('material', -1), []).append((P, N, I))
        for c in n.get('children', []):
            walk(c, M)

    for root in j['scenes'][j.get('scene', 0)]['nodes']:
        walk(root, np.eye(4))

    allP = np.concatenate([p for g in groups.values() for p, _, _ in g])
    lo, hi = allP.min(0), allP.max(0)
    center = (lo + hi) / 2
    half = float(max((hi - lo).max() / 2, 1e-9))

    out_json = {'asset': {'version': '2.0', 'generator': 'glb_optimize.py'},
                'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'],
                'scene': 0, 'scenes': [{'nodes': [0]}],
                'nodes': [{'mesh': 0, 'scale': [half] * 3, 'translation': center.tolist()}],
                'meshes': [{'primitives': []}], 'materials': [], 'accessors': [], 'bufferViews': [],
                'buffers': [{}]}
    blob = bytearray()

    def add_view(arr, target):
        while len(blob) % 4:
            blob.append(0)
        o = len(blob)
        blob.extend(arr.tobytes())
        v = {'buffer': 0, 'byteOffset': o, 'byteLength': arr.nbytes, 'target': target}
        if target == 34962:
            v['byteStride'] = arr.shape[1] * arr.dtype.itemsize
        out_json['bufferViews'].append(v)
        return len(out_json['bufferViews']) - 1

    for mat, parts in groups.items():
        P = np.concatenate([p for p, _, _ in parts])
        N = np.concatenate([n for _, n, _ in parts])
        base, Is = 0, []
        for p, _, i in parts:
            Is.append(i + base)
            base += len(p)
        I = np.concatenate(Is)
        q = np.round((P - center) / half * 32767).clip(-32767, 32767).astype(np.int16)
        if grid:
            step = max(1, int(round(grid / half * 32767)))
            q = (np.round(q / step) * step).clip(-32767, 32767).astype(np.int16)
        ln = np.linalg.norm(N, axis=1, keepdims=True)
        N = np.where(ln > 0, N / np.maximum(ln, 1e-12), 0)
        qn = np.round(N * 127).astype(np.int8)
        rows = np.concatenate([np.ascontiguousarray(q).view(np.uint8).reshape(-1, 6),
                               np.ascontiguousarray(qn).view(np.uint8).reshape(-1, 3) if keep_normals
                               else np.zeros((len(q), 3), np.uint8)], 1)
        rows = np.ascontiguousarray(rows).view(np.dtype((np.void, 9))).reshape(-1)
        _, first, inv = np.unique(rows, return_index=True, return_inverse=True)
        inv = inv.reshape(-1)
        I = inv[I]
        tri = I.reshape(-1, 3)
        tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]
        if not len(tri):
            continue
        q = q[first]
        qn = qn[first]
        pos = np.zeros((len(q), 4), np.int16); pos[:, :3] = q
        acc = out_json['accessors']
        acc.append({'bufferView': add_view(pos, 34962), 'componentType': 5122, 'normalized': True, 'count': len(q),
                    'type': 'VEC3', 'min': (q.min(0) / 32767).tolist(), 'max': (q.max(0) / 32767).tolist()})
        attrs = {'POSITION': len(acc) - 1}
        if keep_normals:
            nrm = np.zeros((len(qn), 4), np.int8); nrm[:, :3] = qn
            acc.append({'bufferView': add_view(nrm, 34962), 'componentType': 5120, 'normalized': True,
                        'count': len(qn), 'type': 'VEC3'})
            attrs['NORMAL'] = len(acc) - 1
        idx = tri.reshape(-1)
        idx = idx.astype(np.uint16 if len(q) < 65535 else np.uint32)
        acc.append({'bufferView': add_view(idx, 34963), 'componentType': 5123 if idx.dtype == np.uint16 else 5125,
                    'count': len(idx), 'type': 'SCALAR'})
        m = dict(j['materials'][mat]) if mat >= 0 else {'pbrMetallicRoughness': {'baseColorFactor': [.7, .7, .7, 1]}}
        m.setdefault('pbrMetallicRoughness', {}).setdefault('metallicFactor', 0.1)
        m['pbrMetallicRoughness'].setdefault('roughnessFactor', 0.6)
        m['doubleSided'] = True
        out_json['materials'].append(m)
        out_json['meshes'][0]['primitives'].append({'attributes': attrs, 'indices': len(acc) - 1,
                                                    'material': len(out_json['materials']) - 1})

    while len(blob) % 4:
        blob.append(0)
    out_json['buffers'][0]['byteLength'] = len(blob)
    js = json.dumps(out_json, separators=(',', ':')).encode()
    js += b' ' * (-len(js) % 4)
    total = 12 + 8 + len(js) + 8 + len(blob)
    with open(dst, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total))
        f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack('<II', len(blob), 0x004E4942)); f.write(blob)
    print(f'{src} -> {dst}: {total / 1e6:.2f} MB, {sum(len(g) for g in groups.values())} prims -> '
          f'{len(out_json["meshes"][0]["primitives"])}')


if __name__ == '__main__':
    main()
