import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from room_a import *
stage=sys.argv[1]; th=int(sys.argv[2]) if len(sys.argv)>2 else 4
reset(); lib.R.seed(5); fl=build(); bpy.context.view_layer.update(); s=bpy.context.scene; s.render.threads_mode='FIXED'; s.render.threads=th
s.world=bpy.data.worlds.new('w'); s.world.use_nodes=True
for _n in s.world.node_tree.nodes:
    if _n.type=='BACKGROUND': _n.inputs[0].default_value=(.004,.004,.006,1)
if stage=='count':
    for g,o in GROUP.items(): m=merge(g,o); m.data.calc_loop_triangles(); print(g,len(o),'objs',len(m.data.loop_triangles),'tris',flush=True)
import json,time
Q=float(os.environ.get('Q','1'))
def sz(n): return int(n*Q)
def spp(n): return max(4,int(n*(Q if Q<1 else 1)))
t0=time.time(); RAW=os.path.join(ART,'raw'); os.makedirs(RAW,exist_ok=True); META={}
if stage in('shell','floor'):
    o=merge(stage,GROUP[stage])
    if stage=='shell': cull(o,lambda c,n: abs(c.x)>4.98 or (n.z<-.9 and c.z<.02) or (n.z>.9 and c.z>1.94 and abs(c.x)>3.72) or (abs(n.z)>.9 and c.z>4.4) or c.y<-5.19 or c.y>9.29 or (abs(n.x)>.9 and abs(c.x)>5.1))
    boxuv(o); unwrap(o,.004 if stage=='shell' else .002); META=export(o,f'{OUT}/{stage}.bin'); bake(o,sz(2048 if stage=='shell' else 1024),f'{RAW}/{stage}.npy','LIGHT',spp(160))
if stage=='props':
    o=merge(stage,GROUP[stage]); unwrap(o,.0007); META=export(o,f'{OUT}/{stage}.bin',uv0=False); bake(o,sz(4096),f'{RAW}/props_c.npy','COLOR',2); bake(o,sz(2048),f'{RAW}/props.npy','LIGHT',spp(64))
if stage=='env':
    for g in('felt','rail','trim','body'):
        for o in GROUP[g]: 
            if g!='felt': o.hide_render=True
    c=bpy.data.cameras.new('p'); c.type='PANO'; 
    try: c.panorama_type='EQUIRECTANGULAR'
    except Exception: c.cycles.panorama_type='EQUIRECTANGULAR'
    o=bpy.data.objects.new('p',c); o.location=(.1,0,1.28); o.rotation_euler=(pi/2,0,0); coll().objects.link(o); s.camera=o
    for q in fl:
        if q[3]=='w' : lathe([(0,-.045),(.02,-.04),(.034,-.018),(.035,0),(.026,.026)],q[:3],emis((1,.77,.52),38.0),seg=16)
        if q[3]=='c': lathe([(0,-.02),(.0085,-.0),(0,.03)],q[:3],emis((1,.5,.13),60),seg=10)
    s.render.engine='CYCLES'; s.cycles.samples=spp(128); s.cycles.use_denoising=True; s.render.resolution_x=1024; s.render.resolution_y=512; s.render.image_settings.file_format='HDR'; s.render.filepath=f'{OUT}/env.hdr'; bpy.ops.render.render(write_still=True)
if stage in('rail','trim','body'):
    o=merge(stage,GROUP[stage]); boxuv(o); META=export(o,f'{OUT}/{stage}.bin',uv1=False)
if META: json.dump(META,open(f'{OUT}/{stage}.json','w'))
print(stage,'done',round(time.time()-t0),'s',flush=True)
