# wspólne: siatki z numpy, materiały, światło, render
# Blender jako biblioteka: pip install bpy numpy scipy pillow
import os, bpy, numpy as np, math, sys
from mathutils import Vector
TU=os.path.dirname(os.path.abspath(__file__)); WY=os.path.join(TU,'render'); os.makedirs(WY,exist_ok=True)
RNG=np.random.default_rng(7)
def lin(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]; return np.array([x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c])
ROZ=lin('#ff4f9a'); JROZ=lin('#ff9cc6'); BIEL=lin('#fff4f6'); KREM=lin('#ffe9d2'); MALINA=lin('#d81b68'); CZEK=lin('#4a2316'); MLECZ=lin('#8a4a2a'); CIASTO=lin('#e2a15c')
def nowa():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(kol=None,rough=.18,coat=1.0,sss=.15,attr=False,trans=0.0,bump=None):
    m=bpy.data.materials.new('m'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; p=n['Principled BSDF']
    p.inputs['Roughness'].default_value=rough; p.inputs['Coat Weight'].default_value=coat; p.inputs['Coat Roughness'].default_value=.06
    p.inputs['Subsurface Weight'].default_value=sss; p.inputs['Subsurface Radius'].default_value=(.35,.12,.10); p.inputs['Subsurface Scale'].default_value=.12
    p.inputs['Transmission Weight'].default_value=trans
    if attr:
        a=n.new('ShaderNodeVertexColor'); a.layer_name='kol'; l.new(a.outputs['Color'],p.inputs['Base Color'])
    else: p.inputs['Base Color'].default_value=(*kol,1)
    return m
def siatka(P,kol=None,zamU=False,zamV=False,m=None,nazwa='s'):
    # P: (nv,nu,3)
    nv,nu=P.shape[:2]; V=P.reshape(-1,3); u=np.arange(nu if zamU else nu-1); v=np.arange(nv if zamV else nv-1); U,W=np.meshgrid(u,v)
    a=W*nu+U; b=W*nu+(U+1)%nu; c=((W+1)%nv)*nu+(U+1)%nu; d=((W+1)%nv)*nu+U
    F=np.stack([a,b,c,d],-1).reshape(-1,4)
    me=bpy.data.meshes.new(nazwa); me.vertices.add(len(V)); me.vertices.foreach_set('co',V.astype(np.float32).ravel())
    me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.astype(np.int32).ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,F.size,4,dtype=np.int32))
    me.update(calc_edges=True); me.validate(); me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),dtype=bool))
    if kol is not None:
        k=me.color_attributes.new('kol','FLOAT_COLOR','POINT'); C=np.ones((len(V),4),np.float32); C[:,:3]=kol.reshape(-1,3); k.data.foreach_set('color',C.ravel())
    o=bpy.data.objects.new(nazwa,me); bpy.context.collection.objects.link(o)
    if m: me.materials.append(m)
    return o
def smooth(x,a,b): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def mix(a,b,t): return a+(b-a)*t[...,None]
def grupa(obs,nazwa='g'):
    e=bpy.data.objects.new(nazwa,None); bpy.context.collection.objects.link(e)
    for o in obs: o.parent=e
    return e
def swiatlo(poz,cel,roz,moc,kol=(1,1,1)):
    L=bpy.data.lights.new('a','AREA'); L.size=roz; L.energy=moc; L.color=kol; o=bpy.data.objects.new('a',L); bpy.context.collection.objects.link(o)
    o.location=poz; o.rotation_euler=(Vector(cel)-Vector(poz)).to_track_quat('-Z','Y').to_euler(); return o
def studio(cam=(0,-9,1.6),cel=(0,0,0),lens=70,w=800,h=800,probki=64,przez=True,watki=2,tlo=(1.0,.86,.92),sila=.55):
    s=bpy.context.scene; c=bpy.data.cameras.new('c'); c.lens=lens; o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o)
    o.location=cam; o.rotation_euler=(Vector(cel)-Vector(cam)).to_track_quat('-Z','Y').to_euler(); s.camera=o
    W=bpy.data.worlds.new('w'); s.world=W; W.use_nodes=True; W.node_tree.nodes['Background'].inputs[0].default_value=(*tlo,1); W.node_tree.nodes['Background'].inputs[1].default_value=sila
    r=s.render; r.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=probki; s.cycles.use_denoising=True; s.cycles.max_bounces=8; r.threads_mode='FIXED'; r.threads=watki
    r.resolution_x=w; r.resolution_y=h; r.film_transparent=przez; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'
    s.view_settings.view_transform='Standard'; s.view_settings.look='None'
def render(p): bpy.context.scene.render.filepath=p; bpy.ops.render.render(write_still=True)
