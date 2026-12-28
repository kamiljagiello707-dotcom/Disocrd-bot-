"""Rendery podglądowe: python podglad.py <folder> <kadr,...> [szer] [probki]"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, mathutils
import czapka as C
cel, kadry = sys.argv[1], sys.argv[2].split(','); szer = int(sys.argv[3]) if len(sys.argv) > 3 else 900; pr = int(sys.argv[4]) if len(sys.argv) > 4 else 48
C.czysto(); ob = C.obiekt(C.buduj()); ob.data.materials.append(C.material()); sc = bpy.context.scene
def mat(n, kol, r=.55):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*kol, 1); b.inputs['Roughness'].default_value = r; return m
postac = []
def dodaj(o, m): o.data.materials.append(m); postac.append(o); return o
def klocek(sr, w, m):
    bpy.ops.mesh.primitive_cube_add(size=1, location=sr); o = bpy.context.object; o.scale = w; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    b = o.modifiers.new('b', 'BEVEL'); b.width = .02; b.segments = 2; return dodaj(o, m)
SK, TU, SP, CZ = mat('skora', (.62, .64, .68)), mat('bluza', (.022, .035, .085)), mat('spodnie', (.012, .017, .035)), mat('czarny', (.01, .01, .012), .35)
# postać R6: głowa = walec o promieniu 0.6 i wysokości 1.2 z zaokrąglonymi brzegami, tułów 2x2x1, ręce i nogi 1x2x1
bpy.ops.mesh.primitive_cylinder_add(radius=.6, depth=1.2, vertices=64, location=(0, 0, 0)); g = bpy.context.object; b = g.modifiers.new('b', 'BEVEL'); b.width = .24; b.segments = 6; b.limit_method = 'ANGLE'
for p in g.data.polygons: p.use_smooth = True
dodaj(g, SK)
klocek((0, 0, -1.5), (2, 1, 2), TU)
for s in (-1, 1): klocek((1.5 * s, 0, -1.5), (1, 1, 2), TU); klocek((.5 * s, 0, -3.5), (1, 1, 2), SP); klocek((1.5 * s, 0, -2.42), (1.01, 1.01, .2), SK)
def walek(t, z, rx, rz, kol):   # element buzi nałożony na głowę
    n = 24; v = [(0, 0, 0)]; pk = []
    for i in range(n): a = 2 * math.pi * i / n; tt = t + rx * math.cos(a) / .6; pk.append((.604 * math.sin(tt), -.604 * math.cos(tt), z + rz * math.sin(a)))
    me = bpy.data.meshes.new('b'); me.from_pydata([(.606 * math.sin(t), -.606 * math.cos(t), z)] + pk, [], [(0, i + 1, (i + 1) % n + 1) for i in range(n)]); o = bpy.data.objects.new('b', me); sc.collection.objects.link(o); dodaj(o, kol)
walek(-.21, .165, .036, .082, CZ); walek(.21, .165, .036, .082, CZ)
n = 20; vs = []
for i in range(n + 1):
    a = -1 + 2 * i / n; t = a * .40; z = -.30 + .20 * abs(a) ** 2.1; g2 = (.028 + .012 * a * a) * math.sqrt(max(0, 1 - a ** 10)) + .004
    vs += [(.605 * math.sin(t), -.605 * math.cos(t), z - g2), (.605 * math.sin(t), -.605 * math.cos(t), z + g2)]
me = bpy.data.meshes.new('u'); me.from_pydata(vs, [], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)]); o = bpy.data.objects.new('u', me); sc.collection.objects.link(o); dodaj(o, CZ)
w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.80, .85, .95, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .36; sc.world = w
def swiatlo(poz, moc, roz, kol=(1, 1, 1)):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = moc; l.size = roz; l.color = kol; o = bpy.data.objects.new('l', l); o.location = poz; o.rotation_euler = (mathutils.Vector((0, 0, .1)) - o.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o); return o
sw = [swiatlo((3.2, -4.2, 4.2), 215, 1.6, (1, .97, .92)), swiatlo((-4.5, -2.5, 1.8), 70, 3, (.85, .92, 1)), swiatlo((0.5, 4.5, 3.5), 200, 2, (.8, .9, 1))]
kam = bpy.data.cameras.new('k'); ko = bpy.data.objects.new('k', kam); sc.collection.objects.link(ko); sc.camera = ko
sc.render.engine = 'CYCLES'; sc.cycles.samples = pr; sc.cycles.use_denoising = True; sc.cycles.device = 'CPU'; sc.cycles.max_bounces = 4; sc.view_settings.view_transform = 'Standard'; sc.render.film_transparent = True; sc.render.image_settings.file_format = 'PNG'; sc.render.threads_mode = 'FIXED'; sc.render.threads = int(os.environ.get('WATKI', '4'))
# nazwa: (kąt od przodu, wysokość kamery w stopniach, odległość, cel z, ogniskowa, z postacią, proporcja h/w)
K = {'glowa': (-31, 7, 7, .28, 118, 1, 1), 'sama': (-31, 7, 7, .62, 118, 0, 1), 'przod': (0, 3, 14, -1.7, 85, 1, 1.35), 'skos': (35, 10, 14, -1.7, 85, 1, 1.35), 'tyl': (155, 10, 14, -1.7, 85, 1, 1.35), 'bok': (90, 4, 7, .3, 105, 1, 1), 'tylglowa': (180, 8, 7, .3, 105, 1, 1), 'gora': (25, 50, 7, .6, 110, 1, 1), 'naszywka': (3, 4, 4, .50, 210, 0, 1), 'przodglowa': (0, 2, 7, .28, 105, 1, 1), 'spod': (20, -38, 6, .6, 95, 0, 1)}
def ustaw(k):
    a, e, d, z, f, p, pro = K[k] if isinstance(k, str) else k; a, e = math.radians(a), math.radians(e); c = mathutils.Vector((0, 0, z)); ko.location = c + d * mathutils.Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))); ko.rotation_euler = (c - ko.location).to_track_quat('-Z', 'Y').to_euler(); kam.lens = f
    for o in postac: o.hide_render = not p
    sc.render.resolution_x = szer; sc.render.resolution_y = int(szer * pro)
if __name__ == '__main__':
    for k in kadry:
        if k.startswith('obrot'):       # obrotA-B-N
            a, b, n = map(int, k[5:].split('-'))
            for i in range(a, b): ustaw((360 * i / n, 8, 7.6, .16, 95, 1, 1)); sc.render.filepath = os.path.join(cel, f'o{i:03d}.png'); bpy.ops.render.render(write_still=True)
            continue
        ustaw(k); sc.render.filepath = os.path.join(cel, k + '.png'); bpy.ops.render.render(write_still=True)
    print('ok', kadry)
