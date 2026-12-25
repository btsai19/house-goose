"""Shared kit for the real-time rooms: tagged groups, low-poly furniture, light baking and mesh export."""
import sys,os,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from lib import *
import lib
ART=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','art')
# object coordinates travel as a vertex attribute so meshes can be joined without the grain moving
def _obj(s):
    a=s.t.nodes.new('ShaderNodeAttribute'); a.attribute_name='oc'; return a.outputs['Vector']
N.obj=_obj
T=.80
GROUP={}; _cur=['props']
class group:
    def __init__(s,n): s.n=n
    def __enter__(s): s.b=set(bpy.data.objects)
    def __exit__(s,*a): GROUP.setdefault(s.n,[]).extend(o for o in bpy.data.objects if o not in s.b and o.type in('MESH','CURVE') and not o.hide_render and o.location.z>-40)
def lowchip(col,n,loc,j=.002,r=.031):
    h=.0062; x,y,z=loc; b=paint(CH[col],.42,grime=.35); i=paint((.66,.58,.43),.5,grime=.35)
    for k in range(n):
        o=lathe([(r,0),(r,h),(r*.66,h),(0,h)] if k==n-1 else [(r,0),(r,h)],(x+R.gauss(0,j),y+R.gauss(0,j),z+k*h),None,16,(0,0,R.random()*6),angle=30,mats=[b,i],pm=[0,0,1][: (3 if k==n-1 else 1)])
        me=o.data
        for p in me.polygons:
            if p.index<16 and p.index%4==0: p.material_index=1
def barrel2(loc,r,L,rot,mat,hoop): 
    p=[(0,-L/2+.03),(r*.80,-L/2+.03),(r*.82,-L/2),(r*.86,-L/2)]+[(r*(.86+.14*math.cos(pi*t/2)),L/2*t) for t in[-.7,-.35,0,.35,.7]]+[(r*.86,L/2),(r*.82,L/2),(r*.80,L/2-.03),(0,L/2-.03)]
    lathe(p,loc,mat,32,rot,angle=50)
    for t in(-.88,-.62,-.32,.32,.62,.88):
        q=r*(.86+.14*math.cos(pi*t/2))+.004; lathe([(q-.004,L/2*t-.022),(q,L/2*t-.022),(q,L/2*t+.022),(q-.004,L/2*t+.022)],loc,hoop,32,rot)
def stool2(p,h,r,seat,leg):
    x,y,z=p; lathe([(0,h),(r*.7,h+.012),(r*.93,h),(r,h-.028),(r*.95,h-.055),(0,h-.055)],p,seat,28); lathe([(r*.98,h-.055),(r*.98,h-.075),(0,h-.075)],p,leg,28)
    for i in range(4): a=pi/4+pi/2*i; tube([(x+r*.72*math.cos(a),y+r*.72*math.sin(a),h-.07),(x+r*1.12*math.cos(a),y+r*1.12*math.sin(a),0)],.016,leg,res=2)
    lathe([(r*.98,.2),(r*1.02,.21),(r*.98,.22)],p,leg,28)
def lampgeo(loc,ceil,r,h,out,inn,energy,col,size):
    x,y,z=loc; p=[(.035,h+.06),(.04,h+.02),(.05,h),(r*.55,h*.55),(r*.93,h*.12),(r,0)]; inner=[(q-.006 if q>.05 else q-.004,w-.004) for q,w in p][::-1]
    lathe(p+[(r+.004,-.003),(r-.004,-.004)]+inner,loc,mats=[out,inn],pm=[0]*(len(p)+1)+[1]*len(inner),seg=48)
    tube([(x,y,z+h+.04),(x,y,ceil)],.005,paint((.02,.016,.014),.6),res=1)
    spot((x,y,z+h*.3),energy,col,size,.55,.05)
def dome(r,h): return [(.03,h+.05),(.035,h),(.06,h*.99)]+[(r*math.sin(a),h*math.cos(a)) for a in [pi/2*i/9 for i in range(2,10)]]
def flatshade(r,h): return [(.03,h+.09),(.04,h+.02),(.075,h),(.09,h*.75),(r*.6,h*.42),(r*.96,h*.08),(r,0),(r,-.012)]
def lampof(p,loc,ceil,out,inn,energy,col,size,fl,cord=True):
    """a hanging lamp from any profile; the bulb itself is drawn live, so only its place is noted"""
    x,y,z=loc; h=p[1][1]; r=p[-1][0]; inner=[(q-.006 if q>.05 else q-.004,w-.004) for q,w in p][::-1]
    lathe(p+[(r+.004,p[-1][1]-.003),(r-.004,p[-1][1]-.004)]+inner,loc,mats=[out,inn],pm=[0]*(len(p)+1)+[1]*len(inner),seg=40)
    if cord: tube([(x,y,z+h+.04),(x,y,ceil)],.005,paint((.02,.016,.014),.6),res=1)
    spot((x,y,z+h*.3),energy,col,size,.55,.05); fl.append((x,y,z+h*.42,'w'))
def bottle2(loc,h=.3,r=.037,col=(.05,.2,.07),label=None):
    """bottles are drawn opaque: baked light cannot show real glass"""
    p=[(r*.8,0),(r,.008),(r,h*.52),(r*.92,h*.6),(r*.45,h*.72),(r*.36,h*.78),(r*.34,h*.97),(r*.42,h*.975),(r*.42,h),(0,h)]
    lathe(p,loc,paint(col,.12,coat=1.0,grime=.1),14)
    if label: lathe([(r+.0008,h*.16),(r+.0008,h*.44)],loc,label,14)
def plane(name,x0,x1,y0,y1,z,n,mat):
    v=[(x0+(x1-x0)*i/n,y0+(y1-y0)*j/n,z) for j in range(n+1) for i in range(n+1)]; return obj(name,v,[(j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i) for j in range(n) for i in range(n)],mat)
PICS={}
def pic(name,w,h,loc,rot,part=None):
    """a printed thing on the wall; all of a room's prints share one sheet (see tex.py), so its place on the sheet is its uv"""
    o=quad(w,h,loc,rot,paint((.6,.55,.45),.7,grime=0)); u0,v0,u1,v1=PICS[name if part is None else f'{name}{part}']; me=o.data
    for l in me.uv_layers[0].data: l.uv=(u0+(u1-u0)*l.uv[0],1-(v1+(v0-v1)*l.uv[1]))
    o['uvkeep']=1; return o
def table_shadow(grn,rl,oak,br):
    """the hero table: casts shadow and bounce during the bake, drawn live in the game"""
    W_,H_=2.86,1.5
    with group('felt'): poly(rrect(W_,H_,.30,10),T-.05,T,felt(grn),bv=0)
    with group('rail'): ring(rrect(W_-.02,H_-.02,.29,10),pad(.13,.085,8,T+.005),rl)
    with group('trim'): ring(rrect(W_-.02,H_-.02,.29,10),[(-.012,T),(-.012,T+.004),(.0,T+.006),(.004,T)],br)
    with group('body'):
        ring(rrect(W_,H_,.30,10),[(0,T-.05),(.075,T-.05),(.075,T-.075),(.05,T-.09),(.05,T-.22),(.065,T-.235),(.05,T-.26),(-.02,T-.26),(-.02,T-.05)],oak)
        for sx in(-1,1):
            for sy in(-1,1): lathe([(.0,.0),(.075,0),(.08,.03),(.055,.07),(.045,.12),(.07,.19),(.085,.27),(.07,.36),(.05,.40),(.062,.42),(.062,.44),(.05,.46),(.075,.5),(.08,.56)],(sx*1.12,sy*.48,0),oak,32)
        box((2.2,.09,.07),(0,0,.16),oak)
# ---------- mesh plumbing ----------
def merge(name,objs):
    dg=bpy.context.evaluated_depsgraph_get(); new=[]
    for o in objs:
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg)
        if not len(me.polygons): continue
        n=len(me.vertices); co=np.empty(n*3,'f'); me.vertices.foreach_get('co',co)
        a=me.attributes.new('oc','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',co)
        if not me.uv_layers: me.uv_layers.new(name='UVMap')
        me.uv_layers[0].name='UVMap'
        k=me.attributes.new('keep','FLOAT','FACE'); k.data.foreach_set('value',np.full(len(me.polygons),1.0 if o.get('uvkeep') else 0.0,'f'))
        q=bpy.data.objects.new(name,me); q.matrix_world=o.matrix_world.copy(); coll().objects.link(q); new.append(q)
    for o in objs: o.hide_render=True; o.hide_set(True)
    if len(new)>1:
        with bpy.context.temp_override(active_object=new[0],object=new[0],selected_objects=new,selected_editable_objects=new): bpy.ops.object.join()
    o=new[0]
    M=o.matrix_world.copy(); o.data.transform(M); o.matrix_world=Matrix.Identity(4); return o
def boxuv(o):
    """metre-scale projection on UVMap, keeping faces that already carry arc-length uv"""
    me=o.data; nl=len(me.loops); uv=np.empty(nl*2,'f'); L=me.uv_layers['UVMap'].data; L.foreach_get('uv',uv); uv=uv.reshape(-1,2)
    co=np.empty(len(me.vertices)*3,'f'); me.vertices.foreach_get('co',co); co=co.reshape(-1,3)
    keep=np.empty(len(me.polygons),'f'); me.attributes['keep'].data.foreach_get('value',keep)
    for p in me.polygons:
        if keep[p.index]>.5: continue
        n=[abs(c) for c in p.normal]; ax=n.index(max(n)); i,j=((1,2),(0,2),(0,1))[ax]
        for l in p.loop_indices: v=co[me.loops[l].vertex_index]; uv[l]=(v[i],v[j])
    L.foreach_set('uv',uv.ravel())
def cull(o,test):
    import bmesh
    b=bmesh.new(); b.from_mesh(o.data); kill=[f for f in b.faces if test(f.calc_center_median(),f.normal)]; n=len(b.faces); bmesh.ops.delete(b,geom=kill,context='FACES'); b.to_mesh(o.data); b.free(); print('culled',len(kill),'of',n,flush=True)
def unwrap(o,margin=.003,angle=66,weight=None):
    me=o.data; lm=me.uv_layers.new(name='LM'); me.uv_layers.active=lm; me.uv_layers['UVMap'].active_render=True
    for x in bpy.context.view_layer.objects: x.select_set(False)
    bpy.context.view_layer.objects.active=o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(angle),island_margin=margin,area_weight=0,scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
def bake(o,size,path,typ,spp,h=None):
    im=bpy.data.images.new('bk',size,h or size,float_buffer=True,alpha=True); im.colorspace_settings.name='Linear Rec.709'
    ok=next(m for m in o.data.materials if m)
    for i,m in enumerate(o.data.materials):
        if not m: o.data.materials[i]=ok
    for m in o.data.materials:
        nt=m.node_tree; t=nt.nodes.new('ShaderNodeTexImage'); t.image=im; nt.nodes.active=t
        for n in nt.nodes: n.select=False
        t.select=True
    s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.samples=spp; c.use_adaptive_sampling=False; c.use_denoising=False; c.max_bounces=5; c.diffuse_bounces=4; c.sample_clamp_indirect=5; c.caustics_reflective=False; c.caustics_refractive=False
    b=s.render.bake; b.margin=8; b.use_clear=True
    for x in bpy.context.view_layer.objects: x.select_set(False)
    bpy.context.view_layer.objects.active=o; o.select_set(True)
    if typ=='LIGHT': b.use_pass_direct=b.use_pass_indirect=True; b.use_pass_color=False; bpy.ops.object.bake(type='DIFFUSE')
    elif typ=='COLOR': b.use_pass_direct=b.use_pass_indirect=False; b.use_pass_color=True; bpy.ops.object.bake(type='DIFFUSE')
    else:
        b.use_pass_direct=b.use_pass_indirect=True; b.use_pass_diffuse=True; b.use_pass_glossy=False; b.use_pass_transmission=False; b.use_pass_emit=True; bpy.ops.object.bake(type='COMBINED')
    a=np.empty(size*(h or size)*4,'f'); im.pixels.foreach_get(a); a=a.reshape(h or size,size,4)[::-1]; np.save(path,a[...,:4].astype('f2')); print('baked',path,float(a[...,:3].max()),float(a[...,3].mean()),flush=True); return a
def export(o,path,uv0=True,uv1=True,extra=None):
    """compact binary: float32 pos, int8 normal, float32/uint16 uvs, uint32 index; y-up for three.js"""
    me=o.data; me.calc_loop_triangles(); nl=len(me.loops); vi=np.empty(nl,'i'); me.loops.foreach_get('vertex_index',vi)
    co=np.empty(len(me.vertices)*3,'f'); me.vertices.foreach_get('co',co); co=co.reshape(-1,3)[vi]
    nm=np.empty(nl*3,'f'); me.corner_normals.foreach_get('vector',nm); nm=nm.reshape(-1,3)
    cols=[np.round(co*8192),np.round(nm*127)]; U=[]
    for f,n in((uv0,'UVMap'),(uv1,'LM')):
        if f: u=np.empty(nl*2,'f'); me.uv_layers[n].data.foreach_get('uv',u); u=u.reshape(-1,2); U.append(u); cols.append(np.round(u*16384))
    if extra is not None: cols.append(extra[:,None])
    key=np.concatenate(cols,1).astype('i8'); _,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel()
    tr=np.empty(len(me.loop_triangles)*3,'i'); me.loop_triangles.foreach_get('loops',tr); idx=inv[tr].astype('u4')
    P=co[ix][:,[0,2,1]]*np.array([1,1,-1],'f'); Nn=nm[ix][:,[0,2,1]]*np.array([1,1,-1],'f')
    parts=[P.astype('<f4').tobytes(),np.concatenate([np.round(Nn*127),np.zeros((len(ix),1))],1).astype('i1').tobytes()]+[u[ix].astype('<f4').tobytes() for u in U]
    if extra is not None: parts.append(extra[ix].astype('<f4').tobytes())
    parts.append(idx.astype('<u4').tobytes()); open(path,'wb').write(b''.join(parts)); info=dict(v=len(ix),i=len(idx),uv0=uv0,uv1=uv1,extra=extra is not None); print('export',os.path.basename(path),info,flush=True); return info
