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
