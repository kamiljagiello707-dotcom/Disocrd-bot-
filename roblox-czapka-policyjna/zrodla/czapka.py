"""Buduje czapkę w Blenderze (pip install bpy). Użycie:
python czapka.py ao <plik_ao.png>   – wypala cienie (AO)
python czapka.py zapisz <folder>    – zapisuje czapka-policyjna.blend i .fbx"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import uklad as U
KAT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEK = os.path.join(KAT, 'tekstury')
pi = math.pi


class Siatka:
    def __init__(s): s.v, s.f, s.uv = [], [], []
    def p(s, *xyz): s.v.append(xyz); return len(s.v) - 1
    def sc(s, idx, uv): s.f.append(idx); s.uv.append(uv)

    def krata(s, wiersze, uvs, zamknij=False, odwroc=False):
        """wiersze[i][j] = indeks; uvs[i][j] = (u,v). Normalna na zewnątrz, gdy j rośnie w prawo, a i w górę."""
        for i in range(len(wiersze) - 1):
            a, b = wiersze[i], wiersze[i + 1]; n = len(a)
            for j in range(n if zamknij else n - 1):
                k = (j + 1) % n
                q = [a[j], a[k], b[k], b[j]]; t = [uvs(i, j), uvs(i, j + 1), uvs(i + 1, j + 1), uvs(i + 1, j)]
                if odwroc: q, t = q[::-1], t[::-1]
                s.sc(q, t)


def uv(pole, a, b):
    """a,b w 0–1 wewnątrz pola (b rośnie w górę), z marginesem 1.5 px"""
    x, y, w, h = U.POLA[pole]; m = 1.5
    return ((x + m + a * (w - 2 * m)) / U.T, 1 - (y + m + (1 - b) * (h - 2 * m)) / U.T)


def pkt(t, r, z):
    y = -r * math.cos(t); return (r * math.sin(t), y, z - U.POCHYL * y)      # z przodu ciut wyżej, z tyłu niżej


def promien_brzegu(t, h):
    P = U.PRZEKROJ[2:10]
    for (r0, h0), (r1, h1) in zip(P, P[1:]):
        if h0 <= h <= h1: return r0 + (r1 - r0) * (h - h0) / (h1 - h0) + U.fala(t)
    return P[-1][0] + U.fala(t)


def buduj():
    S = Siatka(); N = U.SEG; katy = [2 * pi * j / N for j in range(N)]
    # ── podwinięty brzeg (zamknięty pierścień) ──
    PR = U.PRZEKROJ; w = []
    for i, (r, h) in enumerate(PR):
        wsp = 1 if 2 <= i <= 9 else .4
        w.append([S.p(*pkt(t, r + U.fala(t) * wsp - .004 * (1 - min(1, U.szew(t) * 6)) * (2 <= i <= 9), U.DOL + h * U.WYS + (.006 * math.sin(3 * t + 1) + .004 * math.sin(7 * t)) * (i >= 7))) for t in katy])
    dl = [0]
    for (r0, h0), (r1, h1) in zip(PR, PR[1:]): dl.append(dl[-1] + math.hypot(r1 - r0, (h1 - h0) * U.WYS))
    pol, prz = N // 2, N // 4      # przód = kąty od -90 do 90
    for i in range(len(PR) - 1):
        for j in range(N):
            k = (j + 1) % N; jj = (j + prz) % N; pole = 'sciagacz_p' if jj < pol else 'sciagacz_t'; a = jj % pol
            S.sc([w[i][j], w[i][k], w[i + 1][k], w[i + 1][j]], [uv(pole, a / pol, dl[i] / dl[-1]), uv(pole, (a + 1) / pol, dl[i] / dl[-1]), uv(pole, (a + 1) / pol, dl[i + 1] / dl[-1]), uv(pole, a / pol, dl[i + 1] / dl[-1])])
    for j in range(N):
        k = (j + 1) % N; a = j % 18
        S.sc([w[-1][j], w[-1][k], w[0][k], w[0][j]], [uv('sciagacz_w', 1 - a / 18, 1), uv('sciagacz_w', 1 - (a + 1) / 18, 1), uv('sciagacz_w', 1 - (a + 1) / 18, 0), uv('sciagacz_w', 1 - a / 18, 0)])
    # ── góra: cztery kawałki zszyte na krzyż; na zewnątrz dzianina, w środku podszewka = jedna zamknięta bryła ──
    luk = U.luk_profilu(); x, y, sz, _ = U.POLA['kopula']; SK = (sz / 2 - 3) / luk[0] / sz
    def ku(t, s): return ((x + sz * (.5 + s * SK * math.sin(t))) / U.T, 1 - (y + sz * (.5 + s * SK * math.cos(t))) / U.T)
    def gora(t, i):
        z, r = U.PROFIL[i]; k = min(1, max(0, (z - .60) / .42)); m = U.szew(t)
        puf = (m ** .6 - .60) * .034 * k * min(1, r / .25)                      # każdy kawałek lekko napuchnięty, szew wciągnięty
        gl = .008 * math.sin(2 * t + .6) * k + .005 * math.sin(3 * t + 2) * k
        rr = r + U.fala(t + .4) * 1.1 * min(1, r / .5) + puf * min(1, r / .3) + gl
        a, b, c = pkt(t, rr, z + puf * (1 - r / .66) * 1.5); return (a - .012 * k, b + .014 * k, c)   # czubek ciut krzywo, jak w miękkiej czapce
    g = [[S.p(*gora(t, i)) for t in katy] for i in range(len(U.PROFIL))]; c = S.p(-.012, .014, U.CZUB - .012)
    for i in range(len(g) - 1):
        for j in range(N):
            k = (j + 1) % N; t0, t1 = katy[j], katy[j] + 2 * pi / N
            S.sc([g[i][j], g[i][k], g[i + 1][k], g[i + 1][j]], [ku(t0, luk[i]), ku(t1, luk[i]), ku(t1, luk[i + 1]), ku(t0, luk[i + 1])])
    for j in range(N):
        k = (j + 1) % N; t0, t1 = katy[j], katy[j] + 2 * pi / N
        S.sc([g[-1][j], g[-1][k], c], [ku(t0, luk[-2]), ku(t1, luk[-2]), ku(0, 0)])
    pod = [(.612, U.DOL + .03), (.590, .62), (.40, .905)]; pw = [[S.p(*pkt(t, *q)) for t in katy] for q in pod]; c2 = S.p(0, 0, 1.03); pv = [0, .5, .8]
    for i in range(3):
        for j in range(N):
            k = (j + 1) % N; a0, a1 = 1 - (j % 24) / 24, 1 - (j % 24 + 1) / 24
            if i < 2: S.sc([pw[i][k], pw[i][j], pw[i + 1][j], pw[i + 1][k]], [uv('podszewka', a1, pv[i]), uv('podszewka', a0, pv[i]), uv('podszewka', a0, pv[i + 1]), uv('podszewka', a1, pv[i + 1])])
            else: S.sc([pw[2][k], pw[2][j], c2], [uv('podszewka', a1, .8), uv('podszewka', a0, .8), uv('podszewka', (a0 + a1) / 2, 1)])
    for j in range(N):
        k = (j + 1) % N; S.sc([pw[0][j], pw[0][k], g[0][k], g[0][j]], [uv('podszewka', *q) for q in ((.1, .02), (.13, .02), (.13, .05), (.1, .05))])
    # ── gruba naszywka, wygięta tak jak brzeg ──
    n = 36; ob = U.obrys_naszywki(); suma = [0]
    for i in range(len(ob)): a, b = ob[i], ob[(i + 1) % len(ob)]; suma.append(suma[-1] + math.hypot((b[0] - a[0]) * U.NASZ_W, (b[1] - a[1]) * U.NASZ_H))
    kr = []
    for q in range(n): kr.append(ob[min(range(len(ob)), key=lambda i: abs(suma[i] - suma[-1] * q / n))])       # punkty co równą odległość
    srodek = U.DOL + U.WYS * .475
    def na(x, z, od):
        X, Z = x * U.NASZ_W / 2, z * U.NASZ_H / 2; t = X / .677; r = max(promien_brzegu(t, min(max((Z + srodek - U.DOL) / U.WYS, 0), .98)), .667)
        return pkt(t, r + od, srodek + Z)
    pier = [(1.0, -.035), (1.0, .013), (.972, .0225), (.925, .0215), (.900, .0165), (.45, .0175)]
    war = [[S.p(*na(x * s, z * s, od)) for x, z in kr] for s, od in pier]; c3 = S.p(*na(0, 0, .018)); c4 = S.p(*na(0, 0, -.035))
    def nu(i, q): a, b = kr[q % n]; s = pier[i][0] if i else .985; return uv('naszywka', .5 + .5 * a * s, .5 + .5 * b * s)
    maly = [uv('naszywka', *q) for q in ((.46, .93), (.47, .93), (.47, .94), (.46, .94))]
    for i in range(len(pier) - 1):
        for q in range(n):
            k = (q + 1) % n; S.sc([war[i][k], war[i][q], war[i + 1][q], war[i + 1][k]], [nu(i, q + 1), nu(i, q), nu(i + 1, q), nu(i + 1, q + 1)])
    for q in range(n):
        k = (q + 1) % n; S.sc([war[-1][k], war[-1][q], c3], [nu(5, q + 1), nu(5, q), uv('naszywka', .5, .5)]); S.sc([war[0][q], war[0][k], c4], maly[:3])
    return S


def obiekt(S):
    me = bpy.data.meshes.new('CzapkaPolicyjna'); me.from_pydata(S.v, [], S.f); l = me.uv_layers.new(name='UVMap')
    for poly, u in zip(me.polygons, S.uv):
        for li, c in zip(poly.loop_indices, u): l.data[li].uv = c
    ob = bpy.data.objects.new('CzapkaPolicyjna', me); bpy.context.scene.collection.objects.link(ob)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    me.validate(); return ob


def obraz(n, kolor=True):
    im = bpy.data.images.load(os.path.join(TEK, n), check_existing=True)
    if not kolor: im.colorspace_settings.name = 'Non-Color'
    return im


def material():
    m = bpy.data.materials.new('CzapkaPolicyjna'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    def tx(n, k, y): t = nt.nodes.new('ShaderNodeTexImage'); t.image = obraz(n, k); t.location = (-700, y); return t
    a, c, d = tx('czapka_kolor.png', True, 300), tx('czapka_roughness.png', False, 0), tx('czapka_normal.png', False, -300)
    nm = nt.nodes.new('ShaderNodeNormalMap'); nm.location = (-300, -300); nm.uv_map = 'UVMap'
    nt.links.new(a.outputs[0], b.inputs['Base Color']); nt.links.new(c.outputs[0], b.inputs['Roughness'])
    nt.links.new(d.outputs[0], nm.inputs['Color']); nt.links.new(nm.outputs[0], b.inputs['Normal']); b.inputs['Specular IOR Level'].default_value = .3
    return m


def czysto():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def raport(ob):
    me = ob.data; me.calc_loop_triangles(); bm = bmesh.new(); bm.from_mesh(me)
    zle = sum(1 for e in bm.edges if not e.is_manifold); zero = sum(1 for f in bm.faces if f.calc_area() < 1e-9); ng = sum(1 for f in bm.faces if len(f.verts) > 4)
    odw = 0; gdzie = {}
    l = me.uv_layers[0].data
    for p in me.polygons:
        q = [l[i].uv for i in p.loop_indices]; pole = sum(q[i].x * q[(i + 1) % len(q)].y - q[(i + 1) % len(q)].x * q[i].y for i in range(len(q))) / 2
        if pole < -1e-9: odw += 1; gdzie[tuple(round(c * 8) / 8 for c in q[0])] = gdzie.get(tuple(round(c * 8) / 8 for c in q[0]), 0) + 1
    mi = [min(v.co[i] for v in me.vertices) for i in range(3)]; ma = [max(v.co[i] for v in me.vertices) for i in range(3)]
    print('trojkaty', len(me.loop_triangles), '| wierzcholki', len(me.vertices), '| otwarte krawedzie', zle, '| zerowe', zero, '| >4 boki', ng, '| UV lustrzane', odw, gdzie)
    print('min', [round(x, 4) for x in mi], 'max', [round(x, 4) for x in ma]); bm.free(); return mi, ma


if __name__ == '__main__':
    tryb, cel = sys.argv[1:3]; czysto(); ob = obiekt(buduj()); mi, ma = raport(ob); sc = bpy.context.scene
    if tryb == 'ao':
        m = bpy.data.materials.new('ao'); m.use_nodes = True; t = m.node_tree.nodes.new('ShaderNodeTexImage'); im = bpy.data.images.new('ao', 1024, 1024); t.image = im; m.node_tree.nodes.active = t; ob.data.materials.append(m)
        sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.device = 'CPU'; w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = .35
        bpy.context.view_layer.objects.active = ob; ob.select_set(True); sc.render.bake.margin = 4; bpy.ops.object.bake(type='AO'); im.filepath_raw = os.path.abspath(cel); im.file_format = 'PNG'; im.save()
    else:
        ob.data.materials.append(material()); os.makedirs(cel, exist_ok=True)
        # punkt zaczepienia = HatAttachment (czubek głowy); czapka stoi przodem do -Y
        for v in ob.data.vertices: v.co.z -= .6
        ob.location = (0, 0, .6); bpy.context.view_layer.update()
        sc.unit_settings.system = 'NONE'
        for im in bpy.data.images:
            if im.filepath: im.pack()
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(os.path.join(cel, 'czapka-policyjna.blend')), compress=True)
        bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); ob.location = (0, 0, 0)
        bpy.ops.preferences.addon_enable(module='io_scene_fbx') if 'io_scene_fbx' not in bpy.context.preferences.addons else None
        for im in bpy.data.images:
            if im.packed_file: im.unpack(method='REMOVE') if hasattr(im, 'unpack') else None
        # ustawienia z dokumentacji Robloxa: Z Forward, Y Up, FBX Unit Scale, tekstury w środku; obrót zapisany w siatce
        bpy.ops.export_scene.fbx(filepath=os.path.abspath(os.path.join(cel, 'czapka-policyjna.fbx')), use_selection=True, object_types={'MESH'}, axis_forward='Z', axis_up='Y', bake_space_transform=True, apply_scale_options='FBX_SCALE_UNITS', path_mode='COPY', embed_textures=True, add_leaf_bones=False, bake_anim=False, use_tspace=False, mesh_smooth_type='OFF')
        print('zapisane')
