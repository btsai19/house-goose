import bpy, math, random, os
from mathutils import Vector, Matrix
R=random.Random(7)
HERE=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','art')
PH=HERE+'/ph'   # downloaded texture sets, used when present
pi=math.pi
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()
def coll(): return bpy.context.scene.collection
MATS={}
# ---------- node helper ----------
class N:
    def __init__(s,name):
        s.m=bpy.data.materials.new(name); s.m.use_nodes=True; s.t=s.m.node_tree
        s.p=next(n for n in s.t.nodes if n.type=='BSDF_PRINCIPLED'); s.out=next(n for n in s.t.nodes if n.type=='OUTPUT_MATERIAL')
    def n(s,typ,_in=None,**kw):
        nd=s.t.nodes.new(typ)
        for k,v in kw.items(): setattr(nd,k,v)
        for k,v in (_in or {}).items(): s.set(nd,k,v)
        return nd
    def set(s,nd,k,v):
        sock=nd.inputs[k]
        if isinstance(v,bpy.types.NodeSocket): s.t.links.new(v,sock)
        else:
            if isinstance(v,tuple) and len(v)==3 and sock.type=='RGBA': v=(*v,1)
            sock.default_value=v
    def P(s,**kw):
        for k,v in kw.items(): s.set(s.p,k.replace('_',' '),v)
        return s
    def obj(s): return s.n('ShaderNodeTexCoord').outputs['Object']
    def uv(s): return s.n('ShaderNodeTexCoord').outputs['UV']
    def mapv(s,v,scale=(1,1,1),loc=(0,0,0),rot=(0,0,0)): return s.n('ShaderNodeMapping',{'Vector':v,'Scale':scale,'Location':loc,'Rotation':rot}).outputs[0]
    def noise(s,v,scale,detail=6,rough=.55,dist=0): return s.n('ShaderNodeTexNoise',{'Vector':v,'Scale':scale,'Detail':detail,'Roughness':rough,'Distortion':dist}).outputs[0]
    def ramp(s,f,stops,interp='LINEAR'):
        r=s.n('ShaderNodeValToRGB',{'Fac':f}); e=r.color_ramp.elements; r.color_ramp.interpolation=interp
        while len(e)<len(stops): e.new(.5)
        for el,(p,c) in zip(e,stops): el.position=p; el.color=(*c,1) if isinstance(c,tuple) else (c,c,c,1)
        return r.outputs[0]
    def mix(s,f,a,b,mode='MIX'):
        m=s.n('ShaderNodeMix',data_type='RGBA',blend_type=mode)
        s.set(m,0,f); s.set(m,6,a); s.set(m,7,b); return m.outputs[2]
    def math(s,op,a,b=0): return s.n('ShaderNodeMath',{0:a,1:b},operation=op).outputs[0]
    def bump(s,h,st=.3,dist=.01,normal=None):
        i={'Height':h,'Strength':st,'Distance':dist}
        if normal: i['Normal']=normal
        return s.n('ShaderNodeBump',i).outputs[0]
    def img(s,path,v=None,proj='FLAT',noncolor=False,ext='REPEAT'):
        im=bpy.data.images.load(path,check_existing=True)
        if noncolor: im.colorspace_settings.name='Non-Color'
        t=s.n('ShaderNodeTexImage',image=im,projection=proj,extension=ext)
        if proj=='BOX': t.projection_blend=.15
        if v: s.set(t,'Vector',v)
        return t.outputs[0],t.outputs[1]
    def wallv(s,scale=1):
        """object coords projected to the dominant wall plane, so brick/tile run true on every wall"""
        g=s.n('ShaderNodeNewGeometry'); sn=s.n('ShaderNodeSeparateXYZ',{0:g.outputs['True Normal']}); so=s.n('ShaderNodeSeparateXYZ',{0:g.outputs['Position']})
        ax=s.math('ABSOLUTE',sn.outputs[0]); ay=s.math('ABSOLUTE',sn.outputs[1]); f=s.math('GREATER_THAN',ax,ay)
        u=s.math('ADD',s.math('MULTIPLY',so.outputs[1],f),s.math('MULTIPLY',so.outputs[0],s.math('SUBTRACT',1,f)))
        c=s.n('ShaderNodeCombineXYZ',{0:s.math('MULTIPLY',u,scale),1:s.math('MULTIPLY',so.outputs[2],scale)})
        return c.outputs[0]
def cached(f):
    def g(*a,**k):
        key=(f.__name__,str(a),str(sorted(k.items())))
        if key not in MATS: MATS[key]=f(*a,**k)
        return MATS[key]
    return g
def has(slug): return os.path.exists(f'{PH}/{slug}_diff.jpg')
@cached
def ph(slug,size=1.0,tint=(1,1,1),tf=0.0,rough=1.0,bump=.6,bdist=.02,val=1.0,sat=1.0,coat=0.0,proj='BOX',rot=(0,0,0),dirt=.35):
    """texture set (diffuse / roughness / displacement) box-projected in metres"""
    s=N('ph_'+slug); v=s.obj() if proj=='BOX' else s.uv(); v=s.mapv(v,(1/size,)*3,rot=rot)
    c,_=s.img(f'{PH}/{slug}_diff.jpg',v,proj); r,_=s.img(f'{PH}/{slug}_rough.jpg',v,proj,True); d,_=s.img(f'{PH}/{slug}_disp.jpg',v,proj,True)
    c=s.n('ShaderNodeHueSaturation',{'Color':c,'Saturation':sat,'Value':val}).outputs[0]
    if tf: c=s.mix(tf,c,tint,'MULTIPLY')
    if dirt:
        g=s.noise(s.obj(),1.1,5,.6); c=s.mix(1.0,c,s.ramp(g,[(.3,1-dirt),(.62,1.0)]),'MULTIPLY')
    rr=s.math('MULTIPLY',r,rough)
    s.P(Base_Color=c,Roughness=rr,Normal=s.bump(d,bump,bdist))
    if coat: s.P(Coat_Weight=coat,Coat_Roughness=.18)
    return s.m
# ---------- procedural materials ----------
@cached
def wood(a=(.07,.03,.014),b=(.19,.088,.04),axis=0,scale=1.0,rough=.42,coat=.25,wear=.0,uv=False):
    s=N('wood'); sc=[14*scale]*3; sc[axis]=1.1*scale; v=s.mapv(s.uv() if uv else s.obj(),tuple(sc))
    n1=s.noise(v,1.6,8,.62,.8); n2=s.noise(s.mapv(v,(5,5,5)),3.0,4,.6)
    c=s.ramp(n1,[(.3,a),(.5,tuple((x+y)/2 for x,y in zip(a,b))),(.68,b)])
    c=s.mix(.35,c,s.ramp(n2,[(.35,.45),(.6,1.0)]),'MULTIPLY')
    if wear:
        w=s.noise(s.obj(),2.2,8,.7); c=s.mix(s.ramp(w,[(.56,0.0),(.66,wear)]),c,tuple(min(1,x*2.1+.03) for x in b))
    r=s.ramp(s.noise(s.obj(),5,6,.6),[(.3,rough-.12),(.7,rough+.16)])
    s.P(Base_Color=c,Roughness=r,Coat_Weight=coat,Coat_Roughness=.16,Normal=s.bump(n1,.18,.004)); return s.m
@cached
def metal(col=(.62,.4,.15),rough=.26,var=.16,dirt=.35):
    s=N('metal'); n=s.noise(s.obj(),9,8,.65); d=s.noise(s.obj(),2.6,6,.6)
    c=s.mix(1.0,col,s.ramp(d,[(.32,1-dirt),(.62,1.0)]),'MULTIPLY')
    s.P(Base_Color=c,Metallic=1.0,Roughness=s.ramp(n,[(.3,max(.05,rough-var*.5)),(.72,rough+var)]),Normal=s.bump(n,.05,.002)); return s.m
@cached
def felt(col=(.05,.11,.055),img=None,uvm=False,worn=.35,w=1,h=1):
    s=N('felt'); o=s.obj(); big=s.noise(o,1.7,5,.6); fine=s.noise(o,520,3,.7); mid=s.noise(o,38,5,.7)
    lite=tuple(min(1,c*1.75+.012) for c in col)
    c=s.mix(s.ramp(big,[(.36,0.0),(.72,worn)]),col,lite); c=s.mix(.5,c,s.ramp(fine,[(.3,.45),(.7,1.0)]),'MULTIPLY'); c=s.mix(.3,c,s.ramp(mid,[(.3,.6),(.7,1.0)]),'MULTIPLY')
    if img:
        ic,ia=s.img(f'{HERE}/tex/{img}.png',s.uv(),ext='CLIP')
        wornm=s.ramp(s.noise(o,60,6,.75),[(.33,.25),(.5,.93)]); c=s.mix(s.math('MULTIPLY',ia,wornm),c,ic)
    s.P(Base_Color=c,Roughness=.96,Sheen_Weight=.45,Sheen_Roughness=.45,Sheen_Tint=(*[min(1,x*4+.12) for x in col],1),Specular_IOR_Level=.15,Normal=s.bump(s.math('ADD',fine,s.math('MULTIPLY',mid,.7)),.35,.002)); return s.m
@cached
def brick(c1=(.21,.075,.042),c2=(.12,.05,.034),mortar=(.10,.082,.066),uv=False,bw=.24,bh=.075,dark=1.0):
    s=N('brick'); v=s.uv() if uv else s.wallv()
    wob=s.noise(v,7,4,.6); v2=s.n('ShaderNodeVectorMath',{0:v,1:s.n('ShaderNodeVectorMath',{0:s.n('ShaderNodeTexNoise',{'Vector':v,'Scale':6}).outputs[1],1:(.012,.012,.012)},operation='MULTIPLY').outputs[0]},operation='ADD').outputs[0]
    b=s.n('ShaderNodeTexBrick',{'Vector':v2,'Color1':c1,'Color2':c2,'Mortar':mortar,'Scale':1.0,'Mortar Size':.007,'Mortar Smooth':.35,'Bias':-.1,'Brick Width':bw,'Row Height':bh}); b.offset=.5
    big=s.noise(s.obj(),1.2,6,.65); mid=s.noise(s.obj(),17,7,.7); soot=s.ramp(big,[(.3,.38*dark),(.66,1.0*dark)])
    c=s.mix(1.0,b.outputs[0],soot,'MULTIPLY'); c=s.mix(.55,c,s.ramp(mid,[(.28,.4),(.7,1.0)]),'MULTIPLY')
    eff=s.noise(s.obj(),2.6,8,.72); c=s.mix(s.ramp(eff,[(.58,0.0),(.74,.4)]),c,(.33,.29,.24))
    h=s.math('SUBTRACT',s.math('MULTIPLY',mid,.45),b.outputs[1])
    s.P(Base_Color=c,Roughness=s.ramp(mid,[(.3,.66),(.7,.95)]),Normal=s.bump(h,.85,.016)); return s.m
@cached
def flag(c1=(.105,.09,.075),c2=(.055,.049,.043),bw=.85,bh=.55,wet=.5):
    s=N('flag'); v=s.obj(); v2=s.n('ShaderNodeVectorMath',{0:v,1:s.n('ShaderNodeVectorMath',{0:s.n('ShaderNodeTexNoise',{'Vector':v,'Scale':1.7}).outputs[1],1:(.09,.09,.0)},operation='MULTIPLY').outputs[0]},operation='ADD').outputs[0]
    b=s.n('ShaderNodeTexBrick',{'Vector':v2,'Color1':c1,'Color2':c2,'Mortar':(.02,.017,.014),'Scale':1.0,'Mortar Size':.012,'Mortar Smooth':.6,'Brick Width':bw,'Row Height':bh}); b.offset=.37; b.squash=.7; b.squash_frequency=3
    mid=s.noise(v,9,8,.7); big=s.noise(v,.9,5,.6)
    c=s.mix(.7,b.outputs[0],s.ramp(mid,[(.28,.35),(.72,1.25)]),'MULTIPLY')
    h=s.math('SUBTRACT',s.math('MULTIPLY',mid,.5),b.outputs[1])
    r=s.math('ADD',s.ramp(big,[(.38,.16 if wet else .5),(.6,.6)]),s.math('MULTIPLY',mid,.2))
    s.P(Base_Color=c,Roughness=r,Normal=s.bump(h,.55,.014)); return s.m
@cached
def checker(a=(.5,.45,.37),b=(.022,.024,.026),size=.42,rot=pi/4):
    s=N('marble'); v=s.mapv(s.obj(),(1/size,1/size,0),rot=(0,0,rot)); ck=s.n('ShaderNodeTexChecker',{'Vector':v,'Scale':1.0,'Color1':(1,1,1),'Color2':(0,0,0)}).outputs[1]
    vn=s.noise(s.obj(),2.4,10,.62,2.2); vein=s.ramp(vn,[(.46,1.0),(.5,.55),(.54,1.0)])
    ca=s.mix(1.0,a,vein,'MULTIPLY'); cb=s.mix(s.ramp(vn,[(.485,0.0),(.5,.35),(.515,0.0)]),b,(.35,.33,.3))
    c=s.mix(ck,cb,ca); wear=s.noise(s.obj(),1.4,8,.65)
    s.P(Base_Color=c,Roughness=s.ramp(wear,[(.32,.09),(.7,.38)]),Normal=s.bump(s.noise(s.obj(),3,3),.02,.01)); return s.m
@cached
def tile(col=(.36,.5,.43),grout=(.13,.13,.115),size=.11,rough=.14,grime=.6,floor=False,bw=1.0,off=0.0):
    s=N('tile'); v=s.obj() if floor else s.wallv(); b=s.n('ShaderNodeTexBrick',{'Vector':v,'Color1':col,'Color2':tuple(c*.86 for c in col),'Mortar':grout,'Scale':1.0,'Mortar Size':.0035,'Mortar Smooth':.2,'Brick Width':size*bw,'Row Height':size}); b.offset=off
    g=s.noise(s.obj(),1.5,8,.68); g2=s.noise(s.obj(),14,6,.7)
    c=s.mix(1.0,b.outputs[0],s.ramp(g,[(.3,1-grime),(.6,1.0)]),'MULTIPLY'); c=s.mix(s.ramp(g2,[(.6,0.0),(.8,.35)]),c,(.12,.085,.045))
    r=s.math('ADD',s.ramp(g,[(.3,rough+.34),(.62,rough)]),s.math('MULTIPLY',b.outputs[1],.5))
    s.P(Base_Color=c,Roughness=r,Normal=s.bump(s.math('MULTIPLY',b.outputs[1],-1),.5,.004)); return s.m
@cached
def plaster(col=(.5,.46,.38),low=None,split=1.35,grime=.65,rough=.85):
    s=N('plaster'); g=s.noise(s.obj(),1.3,9,.68); f=s.noise(s.obj(),22,8,.7)
    pos=s.n('ShaderNodeNewGeometry').outputs['Position']; z=s.n('ShaderNodeSeparateXYZ',{0:pos}).outputs[2]
    c=col
    if low: c=s.mix(s.math('GREATER_THAN',s.math('ADD',z,s.math('MULTIPLY',f,.012)),split),low,col)
    c=s.mix(1.0,c,s.ramp(g,[(.28,1-grime),(.62,1.0)]),'MULTIPLY')
    st=s.noise(s.mapv(s.obj(),(6,6,.5)),1.6,6,.6); c=s.mix(s.ramp(st,[(.56,0.0),(.78,.6)]),c,(.14,.095,.05))
    s.P(Base_Color=c,Roughness=rough,Normal=s.bump(s.math('ADD',s.math('MULTIPLY',g,1.3),s.math('MULTIPLY',f,.35)),.4,.018)); return s.m
@cached
def paint(col,rough=.4,metalic=0.0,coat=0.0,bump=.0,grime=.25,emit=0):
    s=N('paint'); g=s.noise(s.obj(),4,8,.68)
    c=s.mix(1.0,col,s.ramp(g,[(.3,1-grime),(.62,1.0)]),'MULTIPLY')
    s.P(Base_Color=c,Roughness=s.ramp(g,[(.3,rough+.12),(.7,max(.04,rough-.06))]),Metallic=metalic,Coat_Weight=coat,Coat_Roughness=.12)
    if bump: s.P(Normal=s.bump(s.noise(s.obj(),90,4),bump,.002))
    return s.m
@cached
def leather(col=(.13,.03,.022),rough=.36):
    s=N('leather'); v=s.n('ShaderNodeTexVoronoi',{'Vector':s.obj(),'Scale':170}).outputs[0]; g=s.noise(s.obj(),3,6,.6)
    c=s.mix(1.0,col,s.ramp(g,[(.3,.6),(.7,1.25)]),'MULTIPLY')
    s.P(Base_Color=c,Roughness=s.ramp(g,[(.3,rough-.08),(.7,rough+.14)]),Normal=s.bump(v,.22,.002),Coat_Weight=.12); return s.m
@cached
def cloth(col=(.12,.02,.025),sheen=.7):
    s=N('cloth'); f=s.noise(s.obj(),260,3,.7); g=s.noise(s.obj(),2.2,5)
    c=s.mix(.6,col,s.ramp(g,[(.3,.55),(.7,1.2)]),'MULTIPLY')
    s.P(Base_Color=c,Roughness=.88,Sheen_Weight=sheen,Sheen_Roughness=.35,Sheen_Tint=(*[min(1,x*5+.1) for x in col],1),Normal=s.bump(f,.25,.002)); return s.m
@cached
def glass(col=(.2,.4,.2),rough=.06,ior=1.45,tr=1.0):
    s=N('glass'); s.P(Base_Color=col,Roughness=rough,IOR=ior,Transmission_Weight=tr); return s.m
@cached
def emis(col=(1,.7,.35),st=10.0,img=None):
    s=N('emis'); s.P(Base_Color=(0,0,0),Emission_Color=col,Emission_Strength=st)
    if img: c,_=s.img(f'{HERE}/tex/{img}.png' if '/' not in img else img,s.uv()); s.P(Emission_Color=c)
    return s.m
@cached
def picture(img,rough=.5,under=None,coat=0.0,alpha=True,grime=.2,metallic=0.0):
    s=N('pic'); c,a=s.img(f'{HERE}/tex/{img}.png' if '/' not in img else img,s.uv(),ext='EXTEND')
    if under is not None: c=s.mix(a,under,c)
    g=s.noise(s.obj(),5,7,.65); c=s.mix(1.0,c,s.ramp(g,[(.3,1-grime),(.6,1.0)]),'MULTIPLY')
    s.P(Base_Color=c,Roughness=rough,Coat_Weight=coat,Coat_Roughness=.1)
    if metallic: s.P(Metallic=s.math('MULTIPLY',a,metallic))
    return s.m
@cached
def slate(img):
    s=N('slate'); c,a=s.img(f'{HERE}/tex/{img}.png',s.uv(),ext='CLIP'); g=s.noise(s.mapv(s.obj(),(3,3,.8)),2.2,8,.7)
    b=s.mix(s.ramp(g,[(.42,0.0),(.75,.55)]),(.018,.021,.02),(.075,.08,.076)); s.P(Base_Color=s.mix(a,b,c),Roughness=.8); return s.m
# ---------- mesh helpers ----------
def obj(name,verts,faces,mat=None,smooth=False,uvs=None,loc=(0,0,0),rot=(0,0,0),mats=None,fm=None,angle=None):
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.update()
    if uvs:
        l=me.uv_layers.new(name='UVMap')
        for i,lp in enumerate(me.loops): l.data[i].uv=uvs[i] if len(uvs)==len(me.loops) else uvs[lp.vertex_index]
    for m in (mats or [mat]):
        if m: me.materials.append(m)
    if fm: 
        for p,i in zip(me.polygons,fm): p.material_index=i
    if smooth or angle:
        me.shade_smooth()
        if angle: me.set_sharp_from_angle(angle=math.radians(angle))
    o=bpy.data.objects.new(name,me); o.location=loc; o.rotation_euler=rot; coll().objects.link(o); return o
def inst(o,loc,rot=(0,0,0),scale=(1,1,1)):
    n=bpy.data.objects.new(o.name,o.data); n.location=loc; n.rotation_euler=rot; n.scale=scale if isinstance(scale,tuple) else (scale,)*3
    for m in o.modifiers:
        k=n.modifiers.new(m.name,m.type)
        for p in m.bl_rna.properties:
            if not p.is_readonly and p.identifier not in('name','type'): 
                try:setattr(k,p.identifier,getattr(m,p.identifier))
                except Exception: pass
    coll().objects.link(n); return n
def bevel(o,w=.01,seg=3,angle=35):
    m=o.modifiers.new('b','BEVEL'); m.width=w; m.segments=seg; m.limit_method='ANGLE'; m.angle_limit=math.radians(angle); m.harden_normals=False; o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=math.radians(50)); return o
def box(size,loc=(0,0,0),mat=None,rot=(0,0,0),bv=.008,name='box',seg=2):
    x,y,z=[s/2 for s in size]; v=[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
    f=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    o=obj(name,v,f,mat,loc=loc,rot=rot)
    if bv: bevel(o,min(bv,min(size)*.45),seg)
    return o
def lathe(prof,loc=(0,0,0),mat=None,seg=64,rot=(0,0,0),angle=40,name='lathe',mats=None,pm=None,planar=None,scale=None):
    """prof: [(r,z)...] ; pm: material index per profile segment ; planar: uv radius"""
    v=[];f=[];fm=[]
    for r,z in prof:
        for i in range(seg): a=2*pi*i/seg; v.append((r*math.cos(a),r*math.sin(a),z))
    for j in range(len(prof)-1):
        for i in range(seg):
            k=(i+1)%seg; f.append((j*seg+i,j*seg+k,(j+1)*seg+k,(j+1)*seg+i)); fm.append(pm[j] if pm else 0)
    uv=[(.5+x/(2*planar),.5+y/(2*planar)) for x,y,z in v] if planar else None
    o=obj(name,v,f,mat,uvs=uv,loc=loc,rot=rot,mats=mats,fm=fm if pm else None,angle=angle)
    if scale: o.scale=scale
    return o
def quad(w,h,loc,rot=(0,0,0),mat=None,name='quad',thick=0):
    o=obj(name,[(-w/2,-h/2,0),(w/2,-h/2,0),(w/2,h/2,0),(-w/2,h/2,0)],[(0,1,2,3)],mat,uvs=[(0,0),(1,0),(1,1),(0,1)],loc=loc,rot=rot)
    if thick: m=o.modifiers.new('s','SOLIDIFY'); m.thickness=thick
    return o
def tube(pts,r=.01,mat=None,name='tube',cyc=False,res=6,kind='POLY'):
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=res; c.use_fill_caps=True
    if kind=='SMOOTH':
        s=c.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1)
        for b,p in zip(s.bezier_points,pts): b.co=p; b.handle_left_type=b.handle_right_type='AUTO'
    else:
        s=c.splines.new('POLY'); s.points.add(len(pts)-1)
        for b,p in zip(s.points,pts): b.co=(*p,1)
    s.use_cyclic_u=cyc; o=bpy.data.objects.new(name,c); 
    if mat: c.materials.append(mat)
    coll().objects.link(o); return o
def poly(outline,z0,z1,mat,loc=(0,0,0),rot=(0,0,0),uvbox=None,bv=.006,name='poly',top=None):
    """extruded 2D outline (ccw); uvbox=(x0,y0,x1,y1) maps the top to a texture"""
    n=len(outline); v=[(x,y,z0) for x,y in outline]+[(x,y,z1) for x,y in outline]
    f=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    uv=[((x-uvbox[0])/(uvbox[2]-uvbox[0]),(y-uvbox[1])/(uvbox[3]-uvbox[1])) for x,y,z in v] if uvbox else None
    o=obj(name,v,f,None,uvs=uv,loc=loc,rot=rot,mats=[mat,top or mat],fm=[0,1]+[0]*n)
    if bv: bevel(o,bv,2)
    return o
def rrect(w,h,r,n=10,r2=None):
    p=[]
    for cx,cy,a0 in((w/2-r,h/2-r,0),(-w/2+r,h/2-r,pi/2),(-w/2+r,-h/2+r,pi),(w/2-r,-h/2+r,1.5*pi)):
        for i in range(n+1): a=a0+pi/2*i/n; p.append((cx+r*math.cos(a),cy+r*math.sin(a)))
    return p
def ring(outer,prof,mat,loc=(0,0,0),rot=(0,0,0),name='rail',angle=50):
    """sweep profile [(offset outward, z)] around an outline: padded rails, trims"""
    n=len(outer); v=[];f=[]
    nr=[]
    for i in range(n):
        a=Vector(outer[i-1]);b=Vector(outer[(i+1)%n]); t=(b-a).normalized(); nr.append((t.y,-t.x))
    for off,z in prof:
        for (x,y),(nx,ny) in zip(outer,nr): v.append((x+nx*off,y+ny*off,z))
    m=len(prof)
    for j in range(m):
        jj=(j+1)%m
        for i in range(n): k=(i+1)%n; f.append((j*n+i,j*n+k,jj*n+k,jj*n+i))
    return obj(name,v,f,mat,loc=loc,rot=rot,angle=angle)
def pad(w,h,n=10,z=0): # padded half-round profile
    return [(w/2-w/2*math.cos(2*pi*i/ (2*n)),z+h/2*math.sin(2*pi*i/(2*n))) for i in range(2*n)]
# ---------- chips, cards ----------
CH=dict(red=(.42,.04,.03),mustard=(.62,.34,.05),teal=(.03,.21,.21),cream=(.62,.54,.4),navy=(.03,.055,.17),olive=(.14,.17,.05),pink=(.6,.2,.2),black=(.02,.02,.022))
def chip(colname,r=.031,h=.0062):
    key=('chip',colname,r)
    if key in MATS: return MATS[key]
    seg=48; prof=[(0,h),(r*.62,h),(r*.66,h*1.0),(r*.70,h),(r*.93,h),(r,h*.82),(r,h*.18),(r*.93,0),(0,0)]
    v=[];f=[];fm=[]
    for q,z in prof:
        for i in range(seg): a=2*pi*i/seg; v.append((q*math.cos(a),q*math.sin(a),z))
    for j in range(len(prof)-1):
        for i in range(seg):
            k=(i+1)%seg; f.append((j*seg+i,j*seg+k,(j+1)*seg+k,(j+1)*seg+i)[::-1])
            fm.append((2 if j==0 else 1 if j in(1,2) else 1 if j>=3 and (i%8) in(0,1,2) else 0))
    base=paint(CH[colname],.42,grime=.35); ins=paint((.66,.58,.43) if colname!='cream' else (.3,.05,.04),.5,grime=.35); mid=paint(tuple(min(1,c*1.5+.02) for c in CH[colname]),.4,grime=.4)
    o=obj('chip_'+colname,v,f,mats=[base,ins,mid],fm=fm,angle=35,loc=(0,0,-50)); MATS[key]=o; return o
def stack(col,n,loc,j=.0016,r=.031,lean=0):
    c=chip(col,r); h=.0062; x,y,z=loc; dx=R.uniform(-1,1)*lean; dy=R.uniform(-1,1)*lean
    for i in range(n): inst(c,(x+R.gauss(0,j)+dx*i,y+R.gauss(0,j)+dy*i,z+i*h),(0,0,R.random()*6.28))
def scatter(cols,n,loc,spread):
    x,y,z=loc
    for i in range(n):
        c=chip(R.choice(cols)); inst(c,(x+R.gauss(0,spread),y+R.gauss(0,spread),z+.0004*i),(R.uniform(-.03,.03),R.uniform(-.03,.03),R.random()*6))
def tiltchip(col,loc,ang): inst(chip(col),loc,(ang,0,R.random()*6))
def card(img,loc,rz=0,w=.076,h=.106,bend=0,rx=0):
    o=poly(rrect(w,h,.006,4),0,.0008,paint((.75,.7,.6),.5),loc=loc,rot=(rx,0,rz),uvbox=(-w/2,-h/2,w/2,h/2),bv=0,top=picture(img,.38,coat=.3,grime=.08)); return o
# ---------- lamps ----------
def spot(loc,energy,col=(1,.72,.42),size=110,blend=.6,rad=.06,target=None):
    l=bpy.data.lights.new('s','SPOT'); l.energy=energy; l.color=col; l.spot_size=math.radians(size); l.spot_blend=blend; l.shadow_soft_size=rad
    o=bpy.data.objects.new('s',l); o.location=loc; coll().objects.link(o)
    if target: o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    return o
def point(loc,energy,col=(1,.7,.4),rad=.05):
    l=bpy.data.lights.new('p','POINT'); l.energy=energy; l.color=col; l.shadow_soft_size=rad; o=bpy.data.objects.new('p',l); o.location=loc; coll().objects.link(o); return o
def area(loc,size,energy,col=(1,.7,.4),target=(0,0,0)):
    l=bpy.data.lights.new('a','AREA'); l.energy=energy; l.color=col; l.shape='RECTANGLE'; l.size=size[0]; l.size_y=size[1]; o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); coll().objects.link(o); o.visible_camera=False; return o
def cone_lamp(loc,ceil,r=.24,h=.2,out=None,inn=None,energy=120,col=(1,.72,.42),size=125,rad=.05,style='cone',blend=.55,cord=True):
    x,y,z=loc
    if style=='cone': p=[(.035,h+.06),(.04,h+.02),(.05,h),(r*.55,h*.55),(r*.93,h*.12),(r,0)]
    elif style=='dome': p=[(.03,h+.05),(.035,h),(.06,h*.99)]+[(r*math.sin(a),h*math.cos(a)) for a in [pi/2*i/12 for i in range(2,13)]]
    elif style=='flat': p=[(.03,h+.09),(.04,h+.02),(.075,h),(.09,h*.75),(r*.6,h*.42),(r*.96,h*.08),(r,0),(r,-.012)]
    inner=[(q-.006 if q>.05 else q-.004,w-.004) for q,w in p][::-1]
    lathe(p+[(r+.004,-.003),(r-.004,-.004)]+inner,loc,mats=[out,inn],pm=[0]*(len(p)+1)+[1]*(len(inner)),seg=72)
    lathe([(0,-.045),(.02,-.04),(.034,-.018),(.035,0),(.026,.026),(.016,.05),(.016,.075)],(x,y,z+h*.42),emis(col,38.0),seg=24)
    if cord: tube([(x,y,z+h+.04),(x,y,ceil)],.005,paint((.02,.016,.014),.6))
    spot((x,y,z+h*.3),energy,col,size,blend,rad)
# ---------- roulette ----------
def wheel(loc,R0=.43,tex='wheelA',body=None,trim=None,cone=None,ball_a=1.1,spin=.6,scale=1):
    x,y,z=loc; body=body or wood(); trim=trim or metal(); cone=cone or body; e=bpy.data.objects.new('wh',None)
    k=R0/.43
    lathe([(a*k,b*k) for a,b in[(.40,-.06),(.43,-.05),(.44,.0),(.437,.05),(.425,.066),(.405,.066),(.395,.055),(.388,.03),(.372,.018),(.30,-.004),(.285,-.008)]],loc,body,96,angle=30)
    lathe([(a*k,b*k) for a,b in[(.398,.0585),(.394,.0605),(.390,.058),(.390,.05)]],loc,trim,96)
    lathe([(a*k,b*k) for a,b in[(.300,-.003),(.296,.001),(.288,.001),(.284,-.007)]],loc,trim,96)
    for i in range(8):  # brass deflectors
        a=2*pi*i/8+.2; q=.335*k; box((.032*k,.009*k,.01*k),(x+q*math.cos(a),y+q*math.sin(a),z+.012*k),trim,(0,0,a+(pi/2 if i%2 else 0)),.004)
    rz=(0,0,spin); pic=picture(tex,.28,under=(.02,.02,.02),coat=.5,grime=.15)
    lathe([(a*k,b*k) for a,b in[(.283,-.010),(.226,-.016)]],loc,pic,148,rz,planar=.284*k)       # number ring
    lathe([(a*k,b*k) for a,b in[(.226,-.016),(.222,-.032),(.168,-.034),(.160,-.018)]],loc,pic,148,rz,planar=.284*k)  # pockets
    lathe([(a*k,b*k) for a,b in[(.229,-.0145),(.2255,-.0125),(.223,-.0165)]],loc,trim,96)
    for i in range(37):
        a=spin+pi/2+2*pi*(i+.5)/37; q=.194*k; box((.056*k,.0022*k,.017*k),(x+q*math.cos(a),y+q*math.sin(a),z-.0245*k),trim,(0,0,a),.0008,seg=1)
    lathe([(a*k,b*k) for a,b in[(.163,-.017),(.158,-.011),(.15,-.012)]],loc,trim,96)
    lathe([(a*k,b*k) for a,b in[(.152,-.012),(.10,.004),(.05,.026),(.035,.03)]],loc,cone,96)
    lathe([(a*k,b*k) for a,b in[(.046,.027),(.044,.034),(.022,.04),(.016,.06),(.024,.072),(.026,.08),(.016,.092),(.012,.11),(.02,.118),(.021,.128),(.012,.14),(0,.143)]],loc,trim,48)
    for i in range(4):
        a=spin+pi/2*i; d=(math.cos(a),math.sin(a)); q=.075*k
        tube([(x+d[0]*.01*k,y+d[1]*.01*k,z+.082*k),(x+d[0]*q,y+d[1]*q,z+.082*k)],.0055*k,trim); lathe([(0,-.011*k),(.008*k,-.008*k),(.011*k,0),(.008*k,.008*k),(0,.011*k)],(x+d[0]*q,y+d[1]*q,z+.082*k),trim,20)
    q=.196*k; b=.0125*k; a=ball_a; lathe([(b*math.sin(t),-b*math.cos(t)) for t in[pi*i/12 for i in range(13)]],(x+q*math.cos(a),y+q*math.sin(a),z-.0335*k+b),paint((.9,.87,.8),.12,coat=1.0,grime=.02),24,angle=80)
# ---------- small props ----------
def bottle(loc,h=.3,r=.037,mat=None,label=None,neck=.45):
    x,y,z=loc; p=[(0,.004),(r*.8,0),(r,.008),(r,h*.52),(r*.92,h*.6),(r*.45,h*.72),(r*.36,h*.78),(r*.34,h*.97),(r*.42,h*.975),(r*.42,h),(r*.3,h)]
    o=lathe(p,loc,mat,32)
    if label: lathe([(r+.0006,h*.16),(r+.0006,h*.44)],loc,label,32)
    return o
def tumbler(loc,liquid=(.5,.17,.03),r=.036,h=.085,fill=.5):
    g=glass((.95,.97,.96),.02); lathe([(0,.0),(r*.9,0),(r,.004),(r*1.06,h),(r*1.0,h),(r*.92,.014),(0,.013)],loc,g,40)
    if liquid: lathe([(0,.0135),(r*.91,.0145),(r*.95,h*fill),(0,h*fill)],loc,glass(liquid,.02,1.33),40)
def stool(loc,h=.66,r=.19,seat=None,leg=None,style='wood'):
    x,y,z=loc
    if style=='plastic':  # the classic red stool
        s=lathe([(0,h),(r*.8,h),(r*.95,h-.008),(r,h-.03),(r*.99,h-.06),(r*.96,h-.06),(r*.95,h-.03),(0,h-.012)],loc,seat,48)
        for i in range(4):
            a=pi/4+pi/2*i; t=(x+r*.80*math.cos(a),y+r*.80*math.sin(a),h-.03); b=(x+r*1.12*math.cos(a),y+r*1.12*math.sin(a),0)
            v=[]; w=.036
            tx,ty=-math.sin(a),math.cos(a); nx,ny=math.cos(a),math.sin(a)
            for (px,py,pz),ww in((t,w*1.25),(b,w*.8)):
                v+=[(px+tx*ww,py+ty*ww,pz),(px+nx*.022,py+ny*.022,pz),(px-tx*ww,py-ty*ww,pz)]
            o=obj('leg',v,[(0,1,4,3),(1,2,5,4)],seat); m=o.modifiers.new('s','SOLIDIFY'); m.thickness=.006
        lathe([(r*1.0,.24),(r*1.03,.24),(r*1.02,.265),(r*.99,.265)],loc,seat,48)
        return
    lathe([(0,h),(r*.7,h+.012),(r*.93,h),(r,h-.028),(r*.95,h-.055),(0,h-.055)],loc,seat,48); lathe([(r*.98,h-.055),(r*.98,h-.075),(0,h-.075)],loc,leg,48)
    for i in range(4):
        a=pi/4+pi/2*i; tube([(x+r*.72*math.cos(a),y+r*.72*math.sin(a),h-.07),(x+r*1.12*math.cos(a),y+r*1.12*math.sin(a),0)],.016,leg)
    lathe([(r*.98,.2),(r*1.02,.21),(r*.98,.22)],loc,leg,40)
def barrel(loc,r=.36,L=.95,rot=(pi/2,0,0),mat=None,hoop=None):
    p=[(0,-L/2+.03),(r*.80,-L/2+.03),(r*.82,-L/2),(r*.86,-L/2)]+[(r*(.86+.14*math.cos(pi*t/2)),L/2*t) for t in[-.8,-.55,-.3,0,.3,.55,.8]]+[(r*.86,L/2),(r*.82,L/2),(r*.80,L/2-.03),(0,L/2-.03)]
    lathe(p,loc,mat,40,rot,angle=50)
    M=Matrix.Rotation(rot[0],4,'X') if rot[0] else Matrix.Identity(4)
    for t in(-.88,-.62,-.32,.32,.62,.88):
        q=r*(.86+.14*math.cos(pi*t/2))+.004; o=lathe([(q-.004,L/2*t-.022),(q,L/2*t-.022),(q,L/2*t+.022),(q-.004,L/2*t+.022)],loc,hoop,40,rot)
def frame(w,h,loc,rot,mat,pic,b=.06,d=.04,matte=None):
    e=Matrix.Translation(Vector(loc))@__import__('mathutils').Euler(rot).to_matrix().to_4x4()
    out=[(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)]
    v=[];f=[]
    pr=[(0,0),(0,d*.7),(b*.25,d*.55),(b*.5,d),(b*.85,d*.85),(b,d*.2),(b,0)]
    for o,z in pr:
        for (x,y) in out: v.append((x+math.copysign(o,x),y+math.copysign(o,y),z))
    for j in range(len(pr)-1):
        for i in range(4): k=(i+1)%4; f.append((j*4+i,j*4+k,(j+1)*4+k,(j+1)*4+i))
    fr=obj('frame',v,f,mat,angle=30); fr.matrix_world=e; q=quad(w,h,(0,0,0),mat=pic); q.matrix_world=e@Matrix.Translation((0,0,.008)); return fr
# ---------- the goose ----------
def goose(loc,rz=0,s=1.0,bow=(.35,.03,.03),hat=True,look=0.0,neck=1.0,body=True):
    """built from lofted cross-sections; faces +X before rotation"""
    M=Matrix.Translation(loc)@Matrix.Rotation(rz,4,'Z')@Matrix.Scale(s,4)
    white=N('feather'); o=white.obj(); f=white.noise(white.mapv(o,(22,60,60)),1.4,5,.6); g=white.noise(o,3,5)
    white.P(Base_Color=white.mix(.35,(.74,.7,.62),white.ramp(g,[(.3,.6),(.7,1.0)]),'MULTIPLY'),Roughness=.78,Sheen_Weight=.35,Subsurface_Weight=.08,Subsurface_Scale=.02,Normal=white.bump(f,.45,.008))
    def loft(sec,mat,n=28,name='loft'):
        v=[];fc=[]
        P=[Vector(c) for c,_,_ in sec]
        for i,(c,rx,rz_) in enumerate(sec):
            t=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized(); side=Vector((0,1,0)); up=t.cross(side).normalized()*-1
            if up.length<.1: up=Vector((0,0,1))
            for k in range(n): a=2*pi*k/n; v.append(tuple(Vector(c)+side*rx*math.cos(a)+up*rz_*math.sin(a)))
        for j in range(len(sec)-1):
            for k in range(n): q=(k+1)%n; fc.append((j*n+k,j*n+q,(j+1)*n+q,(j+1)*n+k))
        fc+= [tuple(range(n-1,-1,-1)),tuple(range((len(sec)-1)*n,len(sec)*n))]
        ob=obj(name,v,fc,mat,smooth=True); m=ob.modifiers.new('ss','SUBSURF'); m.levels=m.render_levels=2; ob.matrix_world=M; return ob
    if body:
        loft([((-.40,0,.50),.012,.008),((-.33,0,.475),.055,.022),((-.24,0,.445),.115,.085),((-.12,0,.41),.155,.145),((.02,0,.39),.17,.165),((.14,0,.41),.15,.15),((.215,0,.47),.10,.115),((.245,0,.55),.066,.075)],white.m)
        for sd in(1,-1): # wings
            w=loft([((-.37,-sd*.115,.50),.010,.010),((-.25,-sd*.055,.475),.018,.055),((-.09,-sd*.005,.44),.03,.10),((.05,0,.43),.034,.105),((.14,-sd*.03,.445),.02,.06)],white.m); w.matrix_world=M@Matrix.Translation((0,sd*.142,.425))@Matrix.Rotation(sd*.42,4,'X')@Matrix.Translation((0,0,-.45))
    n=neck
    loft([((.17,0,.46),.09,.10),((.225,0,.53),.080,.088),((.252,0,.60),.056,.060),((.262,0,.58+.13*n),.043,.047),((.255,0,.58+.26*n),.038,.041),((.262,0,.58+.36*n),.040,.043),((.29,0,.58+.42*n),.048,.05),((.335,0,.58+.435*n),.046,.045),((.375,0,.58+.42*n),.034,.033)],white.m)
    hz=.58+.43*n; orange=paint((.72,.24,.03),.32,grime=.12,coat=.3)
    loft([((.35,0,hz+.002),.034,.034),((.385,0,hz-.008),.030,.027),((.43,0,hz-.022),.025,.015),((.468,0,hz-.03),.018,.008),((.478,0,hz-.033),.008,.004)],orange)
    loft([((.36,0,hz-.022),.025,.012),((.42,0,hz-.036),.02,.007),((.46,0,hz-.04),.013,.004)],orange)
    for sd in(1,-1):
        e=lathe([(.0085*math.sin(t),-.0085*math.cos(t)) for t in[pi*i/10 for i in range(11)]],(0,0,0),paint((.006,.006,.007),.05,coat=1.0,grime=0),20,angle=90); e.matrix_world=M@Matrix.Translation((.337,sd*.0405,hz+.014))
    if body:
        for sd in(1,-1):
            o=tube([(.02,sd*.07,.27),(.035,sd*.075,.13),(.02,sd*.075,.02)],.013,orange); o.matrix_world=M
            o=poly([(-.02,-.012),(.10,-.055),(.115,-.02),(.125,0),(.115,.02),(.10,.055),(-.02,.012)],0,.014,orange); o.matrix_world=M@Matrix.Translation((.02,sd*.075,0))
    if bow:
        c=cloth(bow,.4)
        for sd in(1,-1):
            o=obj('bow',[(0,0,-.012),(0,0,.012),(.006,sd*.062,.034),(.006,sd*.062,-.034),(.022,sd*.034,.02),(.022,sd*.034,-.02)],[(0,1,4,5),(5,4,2,3)],c); m=o.modifiers.new('s','SOLIDIFY'); m.thickness=.012; m=o.modifiers.new('ss','SUBSURF'); m.render_levels=2; o.matrix_world=M@Matrix.Translation((.30,0,.63))
        o=box((.022,.024,.028),(0,0,0),c,bv=.008); o.matrix_world=M@Matrix.Translation((.318,0,.63))
        o=lathe([(.052,-.011),(.056,0),(.052,.011),(.046,.011),(.046,-.011)],(0,0,0),c,32); o.matrix_world=M@Matrix.Translation((.258,0,.632))
    if hat:
        hm=cloth((.018,.016,.018) if hat=='top' else (.12,.062,.03),.5); o=lathe([(0,.075),(.044,.078),(.05,.07),(.047,.0),(.078,-.002),(.08,.004),(.0,.004)] if hat=='top' else [(0,.055),(.025,.052),(.043,.036),(.05,.006),(.05,0),(.072,.002),(.078,.009),(.08,.004),(.07,-.004),(0,-.004)],(0,0,0),hm,48); o.matrix_world=M@Matrix.Translation((.292,0,hz+.040))@Matrix.Rotation(-.16,4,'Y')@Matrix.Rotation(.12,4,'X')
        o=lathe([(.0505,.004),(.0515,.012),(.0495,.018)],(0,0,0),cloth((.3,.03,.03),.3),48); o.matrix_world=M@Matrix.Translation((.292,0,hz+.040))@Matrix.Rotation(-.16,4,'Y')@Matrix.Rotation(.12,4,'X')
# ---------- scene ----------
def smoke(size,loc,density=.018,col=(.9,.85,.8),aniso=.35):
    s=N('smoke'); s.t.nodes.remove(s.p); v=s.n('ShaderNodeVolumePrincipled',{'Color':col,'Density':density,'Anisotropy':aniso}); s.t.links.new(v.outputs[0],s.out.inputs['Volume'])
    o=box(size,loc,s.m,bv=0,name='smoke'); o.display_type='WIRE'; return o
def camera(loc,tgt,lens=28,fstop=None,focus=None,shift=(0,0)):
    c=bpy.data.cameras.new('c'); c.lens=lens; c.shift_x,c.shift_y=shift; o=bpy.data.objects.new('c',c); o.location=loc; o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); coll().objects.link(o); bpy.context.scene.camera=o
    if fstop: c.dof.use_dof=True; c.dof.aperture_fstop=fstop; c.dof.focus_distance=focus or (Vector(tgt)-Vector(loc)).length
    return o
def render(path,w=1600,h=900,spp=96,exposure=0,look='AgX - Medium High Contrast',world=(.004,.004,.006),transparent=False):
    s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.samples=spp; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'
    c.max_bounces=7; c.diffuse_bounces=4; c.glossy_bounces=4; c.transmission_bounces=7; c.volume_bounces=0; c.sample_clamp_indirect=6; c.caustics_reflective=False; c.caustics_refractive=False; c.blur_glossy=.6
    try: c.volume_step_rate=2
    except Exception: pass
    s.render.resolution_x=w; s.render.resolution_y=h; s.render.resolution_percentage=100; s.render.film_transparent=transparent
    s.world=bpy.data.worlds.new('w'); s.world.use_nodes=True; bg=next(n for n in s.world.node_tree.nodes if n.type=='BACKGROUND'); bg.inputs[0].default_value=(*world,1); bg.inputs[1].default_value=1
    s.view_settings.view_transform='AgX'; s.view_settings.look=look; s.view_settings.exposure=exposure
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA' if transparent else 'RGB'; s.render.image_settings.color_depth='16'; s.render.filepath=path; bpy.ops.render.render(write_still=True)
