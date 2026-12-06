"""Core procedural-geometry + GLB writer (no Blender needed). Units: metres, Y-up.
Conventions: +Z is the front of an object, -Z is the wall side. Floor items: origin at
floor, centred. Wall items: origin at wall contact, centred horizontally, y=0 at item bottom.
Ceiling items: origin on the ceiling plane, hanging down (-Y)."""
import numpy as np, trimesh, json, struct
from pygltflib import (GLTF2, Scene, Node, Mesh, Primitive, Accessor, BufferView, Buffer,
                       Material, PbrMetallicRoughness, Attributes, ARRAY_BUFFER, ELEMENT_ARRAY_BUFFER)

# ---------------------------------------------------------------- geometry container
class G:
    def __init__(s, V, F, N=None):
        s.V = np.asarray(V, float); s.F = np.asarray(F, np.int64)
        if N is None:
            N = trimesh.Trimesh(s.V, s.F, process=False).vertex_normals
        s.N = np.asarray(N, float)
    def t(s, x=0, y=0, z=0): return G(s.V + [x, y, z], s.F, s.N)
    def sc(s, x=1, y=1, z=1):
        k = np.array([x, y, z], float); N = s.N / k
        N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
        return G(s.V * k, s.F, N)
    def rot(s, axis, deg):
        R = trimesh.transformations.rotation_matrix(np.radians(deg), axis)[:3, :3]
        return G(s.V @ R.T, s.F, s.N @ R.T)
    def map(s, fn):  # arbitrary vertex deformation, normals recomputed smooth
        return G(fn(s.V.copy()), s.F)

def cat(*gs):
    gs = [g for g in gs if g is not None]; off = 0; V = []; F = []; N = []
    for g in gs:
        V.append(g.V); N.append(g.N); F.append(g.F + off); off += len(g.V)
    return G(np.concatenate(V), np.concatenate(F), np.concatenate(N))

def _orient(V, F, N):
    a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]
    fn = np.cross(b - a, c - a)
    vn = N[F[:, 0]] + N[F[:, 1]] + N[F[:, 2]]
    flip = (fn * vn).sum(1) < 0
    F = F.copy(); F[flip] = F[flip][:, ::-1]
    area = np.linalg.norm(fn, axis=1)
    return F[area > 1e-12]

# ---------------------------------------------------------------- profiles
def chaikin(pts, it=3):
    p = np.asarray(pts, float)
    for _ in range(it):
        q = [p[0]]
        for a, b in zip(p[:-1], p[1:]):
            q += [0.75 * a + 0.25 * b, 0.25 * a + 0.75 * b]
        q.append(p[-1]); p = np.array(q)
    return p

def densify(p, maxseg):
    out = [p[0]]
    for a, b in zip(p[:-1], p[1:]):
        n = int(np.ceil(np.linalg.norm(b - a) / maxseg))
        for k in range(1, n + 1): out.append(a + (b - a) * k / n)
    return np.array(out)

def prof(pts, it=3, seg=None):
    p = chaikin(pts, it)
    L = np.linalg.norm(np.diff(p, axis=0), axis=1).sum()
    return densify(p, seg or L / 45)

# ---------------------------------------------------------------- primitives
def lathe(profile, seg=56):
    """Surface of revolution about Y. profile=[(r,y)...]. Outward = left of travel direction when going up."""
    P = np.asarray(profile, float)
    keep = [0]
    for i in range(1, len(P)):
        if np.linalg.norm(P[i] - P[keep[-1]]) > 1e-7: keep.append(i)
    P = P[keep]; n = len(P)
    th = np.linspace(0, 2 * np.pi, seg, endpoint=False)
    V = np.concatenate([np.stack([r * np.cos(th), np.full(seg, y), r * np.sin(th)], 1) for r, y in P])
    F = []; eps = 1e-6
    for k in range(n - 1):
        r0, r1 = P[k, 0], P[k + 1, 0]
        if r0 < eps and r1 < eps: continue
        for j in range(seg):
            j2 = (j + 1) % seg
            a, b, c, d = k * seg + j, k * seg + j2, (k + 1) * seg + j2, (k + 1) * seg + j
            if r0 < eps: F.append([a, d, c])
            elif r1 < eps: F.append([a, c, b])
            else: F += [[a, c, b], [a, d, c]]
    F = np.array(F)
    a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]
    F = F[np.linalg.norm(np.cross(b - a, c - a), axis=1) > 1e-12]
    m = trimesh.Trimesh(V, F, process=False)
    return G(V, F, m.vertex_normals)

def rbox(size, r=0.0, n=5, c=(0, 0, 0)):
    """Rounded box with analytic normals. size=(x,y,z)."""
    H = np.array(size, float) / 2; r = float(min(r, H.min() * 0.999))
    if r <= 1e-6:
        m = trimesh.creation.box(size); V = m.vertices.copy(); F = m.faces
        return G(V + c, F, None)  # flat-ish; fine for tiny r=0 parts
    hi = H - r; k = np.linspace(0, 1, n + 1)
    nodes = [np.concatenate([-H[a] + r * k, hi[a] + r * k]) for a in range(3)]
    Vs = []; Fs = []; off = 0
    for a in range(3):
        b, cc = [i for i in range(3) if i != a]
        for s in (-1, 1):
            B, C = np.meshgrid(nodes[b], nodes[cc], indexing='ij')
            P = np.zeros(B.shape + (3,)); P[..., a] = s * H[a]; P[..., b] = B; P[..., cc] = C
            P = P.reshape(-1, 3); nb, nc = len(nodes[b]), len(nodes[cc])
            idx = np.arange(nb * nc).reshape(nb, nc); f = []
            for i in range(nb - 1):
                for j in range(nc - 1):
                    f += [[idx[i, j], idx[i + 1, j], idx[i + 1, j + 1]], [idx[i, j], idx[i + 1, j + 1], idx[i, j + 1]]]
            Vs.append(P); Fs.append(np.array(f) + off); off += len(P)
    V = np.concatenate(Vs); F = np.concatenate(Fs)
    p = np.clip(V, -hi, hi); d = V - p; L = np.linalg.norm(d, axis=1, keepdims=True)
    N = d / L; V = p + N * r
    # merge duplicate verts along cube edges
    key = np.round(V, 7); _, ui, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    V, N = V[ui], N[ui]; F = inv[F.reshape(-1)].reshape(-1, 3)
    F = _orient(V, F, N)
    return G(V + np.array(c, float), F, N)

def tube(path, r, sec=20, caps=True, taper=None):
    """Swept circle along a 3D polyline (parallel-transport frames)."""
    P = np.asarray(path, float); n = len(P)
    T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
    ref = np.array([0, 1, 0.]) if abs(T[0, 1]) < 0.9 else np.array([1, 0, 0.])
    nrm = np.cross(T[0], ref); nrm /= np.linalg.norm(nrm); frames = []
    for i in range(n):
        if i > 0:
            nrm = nrm - T[i] * np.dot(nrm, T[i]); nrm /= np.linalg.norm(nrm)
        frames.append((nrm.copy(), np.cross(T[i], nrm)))
    phi = np.linspace(0, 2 * np.pi, sec, endpoint=False)
    V = []; N = []
    for i in range(n):
        rr = r if taper is None else r * taper(i / (n - 1))
        d = np.outer(np.cos(phi), frames[i][0]) + np.outer(np.sin(phi), frames[i][1])
        V.append(P[i] + rr * d); N.append(d)
    V = np.concatenate(V); N = np.concatenate(N); F = []
    for i in range(n - 1):
        for j in range(sec):
            j2 = (j + 1) % sec
            a, b, c, d = i * sec + j, i * sec + j2, (i + 1) * sec + j2, (i + 1) * sec + j
            F += [[a, b, c], [a, c, d]]
    F = _orient(V, np.array(F), N); g = G(V, F, N)
    if caps:
        for end, sgn in ((0, -1), (n - 1, 1)):
            rr = r if taper is None else r * taper(end / (n - 1))
            d = np.outer(np.cos(phi), frames[end][0]) + np.outer(np.sin(phi), frames[end][1])
            ring = P[end] + rr * d; cen = P[end][None]
            Vc = np.concatenate([cen, ring]); Nc = np.tile(T[end] * sgn, (sec + 1, 1))
            Fc = np.array([[0, 1 + j, 1 + (j + 1) % sec] for j in range(sec)])
            g = cat(g, G(Vc, _orient(Vc, Fc, Nc), Nc))
    return g

def cyl(r, h, axis='y', c=(0, 0, 0), sec=48):
    p0 = np.array([0, -h / 2, 0.]); p1 = np.array([0, h / 2, 0.])
    g = tube([p0, p1], r, sec=sec)
    if axis == 'x': g = g.rot([0, 0, 1], -90)
    if axis == 'z': g = g.rot([1, 0, 0], 90)
    return g.t(*c)

def ribbon(L, w0, w1, bend, tilt_deg, seg=10, azimuth=0.0):
    """Curved tapered leaf blade rising from origin."""
    t = np.linspace(0, 1, seg); ang = np.radians(tilt_deg) + bend * t
    x = np.cumsum(np.concatenate([[0], np.sin(ang[:-1]) * L / (seg - 1)]))
    y = np.cumsum(np.concatenate([[0], np.cos(ang[:-1]) * L / (seg - 1)]))
    w = (w0 * (1 - t) + w1 * t) * np.sin(np.pi * np.clip(t * 0.9 + 0.1, 0, 1)) ** 0.5
    V = []; 
    for i in range(seg):
        V += [[x[i], y[i], -w[i] / 2], [x[i], y[i], w[i] / 2]]
    V = np.array(V); F = []
    for i in range(seg - 1):
        a = 2 * i; F += [[a, a + 2, a + 1], [a + 1, a + 2, a + 3]]
    F = np.array(F); g = G(V, F)
    g = G(g.V, g.F, np.tile([0, 0, 1.], (len(V), 1)))
    return g.rot([0, 1, 0], azimuth)

# ---------------------------------------------------------------- materials
def _lin(c): return (np.array(c, float) / 255.0) ** 2.2
def mat(name, rgb, metal=0.0, rough=0.5, emissive=None, alpha=1.0, double=False,
        clearcoat=0.0, transmission=0.0, emissive_strength=1.0):
    return dict(name=name, rgb=rgb, metal=metal, rough=rough, emissive=emissive, alpha=alpha,
                double=double, clearcoat=clearcoat, transmission=transmission, es=emissive_strength)

CERAMIC = mat('ceramic_gloss_white', (246, 246, 244), 0, 0.10, clearcoat=1.0)
CHROME  = mat('chrome', (225, 227, 230), 1.0, 0.07)
BLACK   = mat('matte_black', (22, 22, 24), 0.85, 0.42)
BRUSHED_GOLD = mat('brushed_gold', (205, 165, 90), 1.0, 0.28)
GLASS   = mat('glass_clear', (215, 232, 236), 0, 0.03, alpha=0.22, double=True, transmission=0.9)
MIRROR  = mat('mirror', (200, 205, 208), 1.0, 0.02)
LED_WARM = mat('led_warm', (255, 214, 150), 0, 0.5, emissive=(255, 190, 110), emissive_strength=3.0)
LED_SPOT = mat('led_spot', (255, 250, 235), 0, 0.5, emissive=(255, 245, 225), emissive_strength=4.0)
STONE_WHITE = mat('stone_white_marble', (232, 232, 230), 0, 0.22, clearcoat=0.6)
OAK     = mat('oak_matt', (196, 160, 118), 0, 0.55)
WALNUT  = mat('walnut_matt', (96, 66, 46), 0, 0.5)
GRAPHITE = mat('graphite_matt', (58, 60, 64), 0, 0.5)
LINEN   = mat('lacquer_off_white', (232, 229, 222), 0, 0.45)
COPPER_DARK = mat('bronze_shade', (92, 58, 38), 0.9, 0.4)
LEAF    = mat('leaf_green', (62, 112, 66), 0, 0.6, double=True)
POT     = mat('pot_stripes_dark', (30, 30, 32), 0, 0.7)
AMBER_GLASS = mat('amber_bottle', (120, 70, 30), 0, 0.15, clearcoat=1.0)
DARK_GLASS = mat('dark_bottle', (25, 25, 28), 0, 0.15, clearcoat=1.0)
CABLE   = mat('cable_black', (15, 15, 15), 0, 0.8)

# ---------------------------------------------------------------- GLB writer
def write_glb(path, name, parts, extras=None):
    """parts: list of (node_name, G, material_dict)."""
    gl = GLTF2(); blob = bytearray(); used = set(); mats = {}
    def add_view(data, target):
        while len(blob) % 4: blob.append(0)
        off = len(blob); blob.extend(data.tobytes())
        gl.bufferViews.append(BufferView(buffer=0, byteOffset=off, byteLength=len(data.tobytes()), target=target))
        return len(gl.bufferViews) - 1
    root_children = []
    for nm, g, m in parts:
        key = m['name']
        if key not in mats:
            es = m
            pbr = PbrMetallicRoughness(baseColorFactor=[*_lin(m['rgb']).tolist(), float(m['alpha'])],
                                        metallicFactor=float(m['metal']), roughnessFactor=float(m['rough']))
            ext = {}
            if m['clearcoat'] > 0:
                ext['KHR_materials_clearcoat'] = {'clearcoatFactor': m['clearcoat'], 'clearcoatRoughnessFactor': 0.04}; used.add('KHR_materials_clearcoat')
            if m['transmission'] > 0:
                ext['KHR_materials_transmission'] = {'transmissionFactor': m['transmission']}; used.add('KHR_materials_transmission')
            kw = dict(name=key, pbrMetallicRoughness=pbr, doubleSided=bool(m['double']),
                      alphaMode='BLEND' if m['alpha'] < 1 else 'OPAQUE')
            if m['emissive']:
                kw['emissiveFactor'] = _lin(m['emissive']).tolist()
                ext['KHR_materials_emissive_strength'] = {'emissiveStrength': m['es']}; used.add('KHR_materials_emissive_strength')
            if ext: kw['extensions'] = ext
            gl.materials.append(Material(**kw)); mats[key] = len(gl.materials) - 1
        V = g.V.astype(np.float32); N = g.N.astype(np.float32)
        N = N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)
        F = g.F.astype(np.uint32)
        bv_p = add_view(V, ARRAY_BUFFER); bv_n = add_view(N, ARRAY_BUFFER); bv_i = add_view(F.reshape(-1), ELEMENT_ARRAY_BUFFER)
        gl.accessors.append(Accessor(bufferView=bv_p, componentType=5126, count=len(V), type='VEC3', max=V.max(0).tolist(), min=V.min(0).tolist())); ap = len(gl.accessors) - 1
        gl.accessors.append(Accessor(bufferView=bv_n, componentType=5126, count=len(N), type='VEC3')); an = len(gl.accessors) - 1
        gl.accessors.append(Accessor(bufferView=bv_i, componentType=5125, count=F.size, type='SCALAR')); ai = len(gl.accessors) - 1
        gl.meshes.append(Mesh(name=nm, primitives=[Primitive(attributes=Attributes(POSITION=ap, NORMAL=an), indices=ai, material=mats[key])]))
        gl.nodes.append(Node(name=nm, mesh=len(gl.meshes) - 1)); root_children.append(len(gl.nodes) - 1)
    gl.nodes.append(Node(name=name, children=root_children, extras=extras or {}))
    gl.scenes.append(Scene(nodes=[len(gl.nodes) - 1])); gl.scene = 0
    gl.buffers.append(Buffer(byteLength=len(blob)))
    gl.set_binary_blob(bytes(blob))
    gl.extensionsUsed = sorted(used)
    gl.asset.generator = 'varomora-tilelib procedural'
    gl.save_binary(path)
    allV = np.concatenate([g.V for _, g, _ in parts])
    tris = int(sum(len(g.F) for _, g, _ in parts))
    return dict(bounds_min=allV.min(0).round(4).tolist(), bounds_max=allV.max(0).round(4).tolist(),
                size_m=(allV.max(0) - allV.min(0)).round(4).tolist(), triangles=tris)
