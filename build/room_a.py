"""Old cellar, rebuilt for real time: geometry in tagged groups, light baked into textures."""
import sys,os,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from lib import *
import lib
ART=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','art')
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','a'); os.makedirs(OUT,exist_ok=True)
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
def build():
    BR=ph('cellarbrick',size=2.6,val=.85,sat=.85,bump=1.0,bdist=.035,dirt=0); FL=ph('cellarfloor',size=2.9,val=.36,sat=.8,rough=.5,bump=.8,bdist=.012,dirt=0)
    oak=ph('oak',size=1.3,val=.95,rough=.62,coat=.25,bump=.35,bdist=.004,dirt=.4); st=plaster((.23,.2,.165))
    cask=wood((.10,.045,.02),(.24,.125,.058),axis=2,rough=.6,coat=.05); iron=metal((.12,.11,.10),.5,dirt=.6); br=metal((.62,.38,.13),.24); shade=metal((.30,.17,.06),.35,dirt=.5)
    W=3.7; y0,y1=-5.2,9.0; S=1.95; RI=1.75
    with group('floor'): 
        n=28; v=[(-W-1.4+(2*W+2.8)*i/n,y0+(y1-y0)*j/n,0) for j in range(n+1) for i in range(n+1)]; obj('floor',v,[(j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i) for j in range(n) for i in range(n)],FL)
    def arch(w,sp,ri,n=36): return [(w*math.cos(pi*i/n),sp+ri*math.sin(pi*i/n)) for i in range(n+1)]
    def shell(p,ya,yb,mat):
        v=[];uv=[];d=0
        for i,(x,z) in enumerate(p):
            if i: d+=math.dist(p[i],p[i-1])
            v+=[(x,ya,z),(x,yb,z)]; uv+=[(ya,d),(yb,d)]
        o=obj('shell',v,[(2*i+1,2*i,2*i+2,2*i+3) for i in range(len(p)-1)],mat,uvs=uv,smooth=True); o['uvkeep']=1; return o
    BRF=ph('cellarbrick',size=2.6,val=.85,sat=.85,bump=1.0,bdist=.035,dirt=0,proj='FLAT')
    ribs=[-2.2,1.1,4.4,7.7]; nich=[-.55,2.75,6.05]
    with group('shell'):
        shell(arch(W,S,RI),y0,y1,BRF)
        for y in ribs:
            a=arch(W+.02,S,RI+.02); b=arch(W-.17,S,RI-.17); shell(b,y-.23,y+.23,BRF)
            for sgn,yy in((-1,y-.23),(1,y+.23)):
                v=[(x,yy,z) for x,z in a]+[(x,yy,z) for x,z in b]; n=len(a); obj('rib',v,[(i,i+1,n+i+1,n+i) if sgn<0 else (n+i,n+i+1,i+1,i) for i in range(n-1)],BR)
            for sx in(-1,1): box((.34,.62,S-.12),(sx*(W-.02),y,(S-.12)/2),BR,bv=0)
        for sx in(-1,1):
            w=box((1.3,y1-y0,S),(sx*(W+.65),(y0+y1)/2,S/2),BR,bv=0)
            for y in nich+[-3.8]:
                o=[(-1.05,-.1),(1.05,-.1)]+[(1.05*math.cos(pi*i/20),.85+.9*math.sin(pi*i/20)) for i in range(21)]
                c=poly(o,-.75,.75,None,loc=(sx*(W+.35),y,0),rot=(pi/2,0,pi/2),bv=0); c.hide_render=True
                m=w.modifiers.new('b','BOOLEAN'); m.object=c; m.operation='DIFFERENCE'; m.solver='EXACT'
        bw=box((2*W+3,.4,5),(0,y1+.1,2),BR,bv=0); cc=lathe([(0,-3),(1.12,-3),(1.12,3),(0,3)],(1.05,y1,1.28),None,48,(pi/2,0,0)); cc.hide_render=True; m=bw.modifiers.new('b','BOOLEAN'); m.object=cc; m.operation='DIFFERENCE'; m.solver='EXACT'
    fl=[]
    with group('props'):
        for y in ribs:
            for sx in(-1,1): box((.44,.72,.12),(sx*(W-.04),y,S-.06),st,bv=.02,seg=1)
        for sx in(-1,1):
            for y in nich:
                for i,(dy,z) in enumerate(((-.42,.36),(.42,.36),(0,1.03))): barrel2((sx*(W+.45),y+dy,z+.02),.355,.9,(0,pi/2,0),cask,iron)
        c=(1.05,y1-.75,1.28); rr=1.22
        lathe([(rr*.90,-.62),(rr*.96,-.62),(rr,0),(rr*.97,.62),(rr*.92,.62),(rr*.92,-.6)],c,cask,64,(pi/2,0,0))
        for t in(-.5,-.15,.2): lathe([(rr*.985,t-.04),(rr*1.012,t-.04),(rr*1.012,t+.04),(rr*.985,t+.04)],c,iron,64,(pi/2,0,0))
        tb=brick(uv=False,c1=(.3,.13,.08),c2=(.2,.09,.06)); lathe([(rr*.9,-4.6),(rr*.9,-3),(rr*.9,-1.5),(rr*.9,.6)],c,tb,48,(pi/2,0,0)); lathe([(0,-4.6),(rr*.9,-4.6)],c,brick(),48,(pi/2,0,0)); box((2.2,4.8,.06),(c[0],c[1]+2.3,c[2]-.86),oak,bv=0)
        for i in range(3):
            q=(c[0]+(-.55 if i%2 else .6),c[1]+.75+i*1.35,c[2]+.45); point(q,20+i*9,(.18,1,.55),.07); fl.append((*q,'g')); lathe([(.03,.05),(.055,.02),(.03,.08)],q,iron,16)
        goose((c[0]+.12,c[1]+1.7,c[2]-.83),-pi/2-.3,.95,(.3,.02,.02),True)
        area((c[0],c[1]-.1,c[2]),(1.2,1.2),26,(.2,1,.58),(c[0]-.4,c[1]-3,.2))
        hx=c[0]-rr*.88; d=lathe([(0,.03),(rr*.88,.03),(rr*.88,-.03),(0,-.03)],(0,0,0),wood((.10,.045,.02),(.24,.125,.058),axis=1,rough=.6,coat=.05),64)
        d.matrix_world=Matrix.Translation((hx,c[1]-.62,c[2]))@Matrix.Rotation(-2.15,4,'Z')@Matrix.Translation((rr*.88,0,0))@Matrix.Rotation(pi/2,4,'X')
        # far tables
        grn=(.045,.095,.04); rl=leather((.09,.035,.018)); red=(.13,.03,.022)
        def rt(x,y,r,fe,h=.78):
            o=[(r*math.cos(2*pi*i/40),r*math.sin(2*pi*i/40)) for i in range(40)]
            poly(o,h-.05,h,felt(fe),loc=(x,y,0),bv=0); ring(o,pad(.11,.08,4,h+.003),rl,loc=(x,y,0)); ring(o,[(0,h-.05),(.04,h-.05),(.04,h-.16),(-.02,h-.16)],oak,loc=(x,y,0))
            lathe([(0,0),(.32,0),(.33,.03),(.12,.1),(.08,.2),(.11,.42),(.08,.58),(.2,h-.05)],(x,y,0),oak,32)
            for i in range(6): a=2*pi*i/6+.4; lowchip(R.choice(list(CH)),R.randint(4,12),(x+r*.72*math.cos(a),y+r*.72*math.sin(a),h+.001)); lowchip(R.choice(list(CH)),R.randint(2,7),(x+r*.72*math.cos(a)+.066,y+r*.72*math.sin(a),h+.001))
        rt(2.1,4.0,.72,red); rt(-.45,6.3,.8,grn)
        for i,cn in enumerate(('cAs','cKh','c7d','back','back')): card(cn,(-.63+i*.09,6.3,.781))
        # half table
        M=Matrix.Translation((-2.15,3.7,0))@Matrix.Rotation(.35,4,'Z'); b4=set(bpy.data.objects); r=.95;h=.86; o=[(r*math.cos(a),r*.86*math.sin(a)) for a in[pi+pi*i/24 for i in range(25)]]
        poly(o,h-.05,h,felt(grn),bv=0); ring(o,pad(.12,.08,4,h+.003),rl); ring([(x*.96,y*.96) for x,y in o],[(0,h-.05),(.05,h-.05),(.05,h-.2),(-.02,h-.2)],oak); lathe([(0,0),(.3,0),(.31,.03),(.12,.09),(.075,.2),(.10,.45),(.08,.6),(.2,h-.05)],(0,-.32,0),oak,32)
        for i,(a,c1,c2) in enumerate(((-2.5,'c7d','cQc'),(-1.95,'c9h','cAs'),(-1.4,'cKh','c7d'),(-.75,'cQc','c9h'))):
            x,y=.62*r*math.cos(a),.56*r*math.sin(a); card(c1,(x,y,h+.001),a+pi/2); card(c2,(x+.024,y+.03,h+.0022),a+pi/2+.06); lowchip(['red','teal','mustard','navy'][i],R.randint(3,9),(x*1.28,y*1.28,h+.001))
        for i,cc_ in enumerate(CH): lowchip(cc_,9,(-.45+i*.066,-.05,h+.002))
        for ob in set(bpy.data.objects)-b4: ob.matrix_world=M@ob.matrix_basis
        lt=leather((.12,.04,.018))
        for p in((-.35,1.22),(.45,1.22),(1.2,1.17),(1.98,.35),(1.95,-.42),(-1.95,.55),(-2.9,2.75),(-2.05,2.45),(-1.35,2.95),(1.2,3.5),(1.95,2.95),(1.5,4.8),(-1.4,5.8),(.4,5.6),(-.6,5.2)): stool2((p[0]+R.uniform(-.05,.05),p[1]+R.uniform(-.05,.05),0),.68,.18,lt,oak)
        inn=paint((.78,.7,.55),.45)
        for l,e in(((-.45,.05,2.02),248),((.75,.05,2.02),248)): lampgeo(l,3.62,.23,.2,shade,inn,e,(1,.77,.52),124); fl.append((l[0],l[1],l[2]+.085,'w'))
        for l,e in(((-2.15,3.35,2.05),143),((2.1,4.0,2.0),121),((-.45,6.3,2.0),132)): lampgeo(l,3.55,.21,.18,shade,inn,e,(1,.74,.47),112); fl.append((l[0],l[1],l[2]+.076,'w'))
        # casks with candles
        for x,y in((-2.28,-1.25),(3.05,1.15)): barrel2((x,y,.46),.33,.92,(0,0,0),cask,iron)
        def cd(x,y,z,h):
            w=N('wax'); w.P(Base_Color=(.75,.62,.4),Roughness=.5); lathe([(0,0),(.05,0),(.055,.006),(.03,.012),(.022,.016),(.021,h),(.017,h+.002),(0,h-.005)],(x,y,z),w.m,16); fl.append((x,y,z+h+.022,'c')); point((x,y,z+h+.04),2.6,(1,.52,.18),.02)
        cd(-2.33,-1.2,.905,.13); cd(-2.17,-1.32,.905,.07); cd(3.0,1.1,.905,.1)
        for y,sx in((1.1,-1),(4.4,1),(4.4,-1)): cd(sx*(W-.2),y,S+.0,.1)
        for y,sx in((1.1,-1),(4.4,1),(4.4,-1),(7.7,-1)): point((sx*(W-.75),y-.35,1.75),16,(1,.62,.28),.08)
        for sx,y in((-1,2.75),(1,6.05),(1,2.75)): spot((sx*(W-1.0),y-.5,2.5),34,(1,.7,.4),100,.9,.08,(sx*(W+.3),y,.7))
        # ranking board: frame only, the slate is live
        box((.98,.05,1.36),(2.55,2.35,1.46),oak,(-.10,0,-.5))
        for dx in(-.42,.42): box((.05,.05,1.5),(2.57+dx*.88,2.40-dx*.48,.72),oak,(-.10,0,-.5))
        spot((1.95,1.2,2.75),70,(1,.8,.56),46,.7,.05,(2.55,2.33,1.5))
        box((.5,.45,.42),(-.95,1.14,.21),oak)
    area((0,-4.6,2.6),(3,1.5),46,(1,.78,.56),(0,0,.8))
    # table body and stand-in felt: cast shadow and bounce during the bake, drawn live in the game
    W_,H_=2.86,1.5
    with group('felt'): poly(rrect(W_,H_,.30,10),T-.05,T,felt(grn),bv=0)
    with group('rail'): ring(rrect(W_-.02,H_-.02,.29,10),pad(.13,.085,8,T+.005),rl)
    with group('trim'): ring(rrect(W_-.02,H_-.02,.29,10),[(-.012,T),(-.012,T+.004),(.0,T+.006),(.004,T)],br)
    with group('body'):
        ring(rrect(W_,H_,.30,10),[(0,T-.05),(.075,T-.05),(.075,T-.075),(.05,T-.09),(.05,T-.22),(.065,T-.235),(.05,T-.26),(-.02,T-.26),(-.02,T-.05)],oak)
        for sx in(-1,1):
            for sy in(-1,1): lathe([(.0,.0),(.075,0),(.08,.03),(.055,.07),(.045,.12),(.07,.19),(.085,.27),(.07,.36),(.05,.40),(.062,.42),(.062,.44),(.05,.46),(.075,.5),(.08,.56)],(sx*1.12,sy*.48,0),oak,32)
        box((2.2,.09,.07),(0,0,.16),oak)
    return fl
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
