"""Goose croupier (bendable), phone chips and phone table art."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
stage=sys.argv[1]
if stage=='goose':
    from room_a import *
    import json
    reset(); s=bpy.context.scene
    b=set(bpy.data.objects); goose((0,0,0),0,1.0,(.30,.02,.02),True); obs=[o for o in bpy.data.objects if o not in b]
    G=dict(white=[],orange=[],black=[],band=[],hat=[]); side={}
    dg=bpy.context.evaluated_depsgraph_get()
    for o in obs:
        m=o.data.materials[0]; n=m.name
        base=m.node_tree and next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED').inputs['Base Color']
        key='white' if n.startswith('feather') else None
        if not key:
            if n.startswith('paint'): key='orange' if len(o.data.vertices if o.type=='MESH' else [1]*9)!=0 and MATS.get(('paint',"((0.72, 0.24, 0.03), 0.32)","[('coat', 0.3), ('grime', 0.12)]")) is m else 'black'
            else: key='hat' if MATS.get(('cloth',"((0.12, 0.062, 0.03), 0.5)","[]")) is m else 'band'
        G[key].append(o)
        c=[o.matrix_world@Vector(v) for v in o.bound_box]; ym=sum(v.y for v in c)/8; zm=sum(v.z for v in c)/8
        o['side']= (1 if ym>0 else -1) if key=='white' and abs(ym)>.08 else 0
    print({k:len(v) for k,v in G.items()},[o['side'] for o in G['white']])
    info={}
    for k,v in G.items():
        if not v: continue
        for o in v:
            for m in o.modifiers:
                if m.type=='SUBSURF': m.levels=m.render_levels=2 if k=='white' else 1
        parts=[]
        dg=bpy.context.evaluated_depsgraph_get()
        sd=[o['side'] for o in v]
        # carry the wing side as an attribute through the join
        for o,q in zip(v,sd): o['uvkeep']=0
        new=[]
        for o,q in zip(v,sd):
            me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg); me.transform(o.matrix_world); a=me.attributes.new('side','FLOAT','POINT'); a.data.foreach_set('value',np.full(len(me.vertices),float(q),'f'))
            if not me.uv_layers: me.uv_layers.new(name='UVMap')
            if k!='white' or True: me.shade_smooth()
            if k in('band',): me.set_sharp_from_angle(angle=math.radians(50))
            x=bpy.data.objects.new(k,me); coll().objects.link(x); new.append(x)
        if len(new)>1:
            with bpy.context.temp_override(active_object=new[0],object=new[0],selected_objects=new,selected_editable_objects=new): bpy.ops.object.join()
        o=new[0]; me=o.data; ex=np.empty(len(me.vertices),'f'); me.attributes['side'].data.foreach_get('value',ex); vi=np.empty(len(me.loops),'i'); me.loops.foreach_get('vertex_index',vi)
        info[k]=export(o,f'{OUT}/goose_{k}.bin',uv0=False,uv1=False,extra=ex[vi])
    json.dump(info,open(f'{OUT}/goose.json','w'))
if stage=='chips':
    from lib import *
    import lib
    OUT=os.path.join(HERE,'raw')
    for name,(edge,inl,ink) in dict(c10=((.66,.58,.43),(.66,.58,.43),(.30,.03,.02)),c50=((.72,.42,.08),(.62,.36,.07),(.12,.05,.02)),c100=((.02,.02,.022),(.03,.03,.032),(.75,.6,.32))).items():
        reset(); seg=64; r,h=1.0,.24; col=CH[sys.argv[2] if len(sys.argv)>2 else 'red']
        prof=[(0,h),(r*.58,h),(r*.62,h*.985),(r*.66,h),(r*.93,h),(r*.975,h*.97),(r,h*.86),(r,h*.14),(r*.96,0),(0,0)]; v=[];f=[];fm=[]
        for q,z in prof:
            for i in range(seg): a=2*pi*i/seg; v.append((q*math.cos(a),q*math.sin(a),z))
        for j in range(len(prof)-1):
            for i in range(seg):
                k=(i+1)%seg; f.append((j*seg+i,j*seg+k,(j+1)*seg+k,(j+1)*seg+i)[::-1]); n=(i+2)%8 if name!='c100' else (i+1)%16
                fm.append(2 if j==0 else 3 if j==1 else 1 if j>=3 and (n<4 if name!='c100' else n<4) else 0)
        base=paint(tuple(col),.36,coat=.35,grime=.22,bump=.25); o=obj('chip',v,f,mats=[base,paint(edge,.4,coat=.3,grime=.2,bump=.2),paint(inl,.42,coat=.3,grime=.18),metal((.62,.4,.15),.25)],fm=fm,angle=30,rot=(0,0,-.35))
        area((-2.2,3.2,4.5),(1.8,1.2),420,(1,.80,.56),(0,0,0)); area((3,-3,3),(2.5,2.5),90,(1,.86,.7),(0,0,0)); area((0,-4,.6),(4,.6),26,(.7,.85,1),(0,0,.1))
        cd=bpy.data.cameras.new('c'); cd.type='ORTHO'; cd.ortho_scale=2.12; c=bpy.data.objects.new('c',cd); coll().objects.link(c); bpy.context.scene.camera=c
        el=math.radians(56); d=6; c.location=(0,-d*math.cos(el),d*math.sin(el)+h*.4); c.rotation_euler=(pi/2-el,0,0)
        render(f'{OUT}/{name}.png',320,300,96,exposure=.55,world=(.05,.045,.04),transparent=True)
if stage=='board':
    from lib import *
    OUT=os.path.join(HERE,'raw'); reset(); w=1170/300; h=float(sys.argv[2])/300; part=sys.argv[3]
    if part=='board':
        o=quad(w,h,(0,0,0),(0,0,0),None); s=N('felt'); v=s.obj(); big=s.noise(v,1.1,6,.65); fine=s.noise(v,210,3,.7); mid=s.noise(v,17,6,.72); col=(.036,.085,.034)
        c=s.mix(s.ramp(big,[(.36,0.0),(.72,.45)]),col,tuple(x*1.7+.01 for x in col)); c=s.mix(.55,c,s.ramp(fine,[(.3,.4),(.7,1.05)]),'MULTIPLY'); c=s.mix(.35,c,s.ramp(mid,[(.3,.55),(.7,1.0)]),'MULTIPLY')
        ic,ia=s.img(HERE+'/tex/phone.png',s.uv(),ext='CLIP'); wm=s.ramp(s.noise(v,30,7,.78),[(.32,.35),(.5,.95)]); c=s.mix(s.math('MULTIPLY',ia,wm),c,ic)
        s.P(Base_Color=c,Roughness=.96,Sheen_Weight=.4,Sheen_Tint=(.25,.45,.2,1),Specular_IOR_Level=.12,Normal=s.bump(s.math('ADD',fine,s.math('MULTIPLY',mid,.8)),.5,.012)); o.data.materials.append(s.m)
        spot((-.5,1.0,4.2),620,(1,.82,.58),95,.9,.25,(0,-.1,0)); area((0,0,5),(5,4),40,(1,.85,.65),(0,0,0))
    else:
        # padded rail across the top, then a dark oak tray the chips stand in
        lea=leather((.10,.036,.018),.34); oak=wood((.05,.022,.01),(.15,.068,.03),axis=0,scale=.55,rough=.38,coat=.4); brs=metal((.62,.38,.13),.22)
        n=40; v=[];f=[]; W=w*.7
        for i in range(n+1): a=pi*i/n; v+=[(-W,h/2-.30-.30*math.cos(a)*-1,.26*math.sin(a)),(W,h/2-.30+.30*math.cos(a),.26*math.sin(a))]
        obj('rail',v,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n)],lea,smooth=True)
        tube([(-W,h/2-.615,.02),(W,h/2-.615,.02)],.017,brs); box((2*W,h,.1),(0,-.62,-.05),oak,bv=0)
        for i in(-1,0,1): lathe([(.40,.0),(.43,.012),(.46,.0),(.455,-.02),(.41,-.02)],(i*1.05,-h/2+1.0,.0),brs,96)
        spot((-.8,2.0,3.6),560,(1,.80,.55),90,.9,.2,(0,-.1,0)); area((0,-1,5),(5,4),50,(1,.85,.65),(0,0,0))
    cd=bpy.data.cameras.new('c'); cd.type='ORTHO'; cd.ortho_scale=max(w,h); c=bpy.data.objects.new('c',cd); coll().objects.link(c); c.location=(0,0,6); bpy.context.scene.camera=c
    render(f'{OUT}/phone_{part}.png',1170,int(sys.argv[2]),40,exposure=.35)
