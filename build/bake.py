"""python bake.py <room a|b|c|d> <stage> [threads]   stage: count, env, or a group named in the room's SURF / ATLAS, or rail/trim/body"""
import sys,os,json,time,importlib; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
import lib
room,stage=sys.argv[1],sys.argv[2]; th=int(sys.argv[3]) if len(sys.argv)>3 else 4; M=importlib.import_module('room_'+room)
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'geo',room); RAW=os.path.join(ART,'raw',room); os.makedirs(OUT,exist_ok=True); os.makedirs(RAW,exist_ok=True)
reset(); lib.R.seed(5); fl=M.build(); bpy.context.view_layer.update(); s=bpy.context.scene; s.render.threads_mode='FIXED'; s.render.threads=th
s.world=bpy.data.worlds.new('w'); s.world.use_nodes=True
for _n in s.world.node_tree.nodes:
    if _n.type=='BACKGROUND': _n.inputs[0].default_value=(*getattr(M,'SKY',(.004,.004,.006)),1)
Q=float(os.environ.get('Q','1')); sz=lambda n:int(n*Q); spp=lambda n:max(4,int(n*(Q if Q<1 else 1)))
t0=time.time(); META={}; json.dump(fl,open(f'{OUT}/lights.json','w'))
if stage=='count':
    for g,o in GROUP.items(): m=merge(g,o); m.data.calc_loop_triangles(); print(g,len(o),'objs',len(m.data.loop_triangles),'tris',flush=True)
elif stage=='look':  # a quick picture from the game's camera, to compare with the approved hall renders
    for g in list(GROUP): merge(g,GROUP[g])
    p,l,f=eval(sys.argv[4]) if len(sys.argv)>4 else ((.95,-3.0,2.02),(.13,.75,.84),23.5)
    for q in fl:
        if q[3]=='w': lathe([(0,-.045),(.034,-.018),(.026,.026)],q[:3],emis((1,.77,.52),30.0),seg=12)
    camera(p,l,f); render(os.path.join(RAW,'look.png'),800,450,int(sys.argv[5]) if len(sys.argv)>5 else 24,exposure=getattr(M,'EXPOSURE',.5))
elif stage in M.SURF:
    c=M.SURF[stage]; o=merge(stage,GROUP[stage])
    if c.get('cull'): cull(o,c['cull'])
    boxuv(o); unwrap(o,c['margin']); META=export(o,f'{OUT}/{stage}.bin'); bake(o,sz(c['size']),f'{RAW}/{stage}.npy','LIGHT',spp(c.get('spp',96)))
elif stage in M.ATLAS:
    c=M.ATLAS[stage]; o=merge(stage,GROUP[stage])
    if c.get('cull'): cull(o,c['cull'])
    unwrap(o,c.get('margin',.0007)); META=export(o,f'{OUT}/{stage}.bin',uv0=False); bake(o,sz(c['color']),f'{RAW}/{stage}_c.npy','COLOR',2); bake(o,sz(c['light']),f'{RAW}/{stage}.npy','LIGHT',spp(c.get('spp',64)))
elif stage=='env':
    for g in('rail','trim','body','door'):
        for o in GROUP.get(g,[]): o.hide_render=True
    c=bpy.data.cameras.new('p'); c.type='PANO'
    try: c.panorama_type='EQUIRECTANGULAR'
    except Exception: c.cycles.panorama_type='EQUIRECTANGULAR'
    o=bpy.data.objects.new('p',c); o.location=M.PANO; o.rotation_euler=(pi/2,0,0); coll().objects.link(o); s.camera=o
    for q in fl:
        if q[3]=='w': lathe([(0,-.045),(.02,-.04),(.034,-.018),(.035,0),(.026,.026)],q[:3],emis((1,.77,.52),38.0),seg=16)
        if q[3]=='c': lathe([(0,-.02),(.0085,-.0),(0,.03)],q[:3],emis((1,.5,.13),60),seg=10)
    s.render.engine='CYCLES'; s.cycles.samples=spp(128); s.cycles.use_denoising=True; s.render.resolution_x=1024; s.render.resolution_y=512; s.render.image_settings.file_format='HDR'; s.render.filepath=f'{OUT}/env.hdr'; bpy.ops.render.render(write_still=True)
elif stage in('rail','trim','body'):
    o=merge(stage,GROUP[stage]); boxuv(o); META=export(o,f'{OUT}/{stage}.bin',uv1=False)
else: sys.exit('no such stage')
if META: json.dump(META,open(f'{OUT}/{stage}.json','w'))
print(room,stage,'done',round(time.time()-t0),'s',flush=True)
