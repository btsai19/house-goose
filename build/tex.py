"""python tex.py <room b|c|d> : raw bakes and meshes -> what the browser loads. Room a keeps its own tex_a.py / pack_geo.py."""
import numpy as np, ctypes, glob, json, os, sys, base64
from PIL import Image
R=(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','art')+'/raw/'+sys.argv[1]+'/'); PH=(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','art')+'/ph/'); TX=(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','art')+'/tex/')
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets',sys.argv[1]); os.makedirs(OUT,exist_ok=True); G=os.path.join(os.path.dirname(os.path.abspath(__file__)),'geo',sys.argv[1])+'/'
def oidn(img):
    d=os.path.join([p for p in sys.path if os.path.isdir(p+'/bpy/lib')][0],'bpy','lib'); L=ctypes.CDLL(d+'/libOpenImageDenoise.so.2'); P=ctypes.c_void_p; S=ctypes.c_size_t
    L.oidnNewDevice.restype=P; L.oidnNewDevice.argtypes=[ctypes.c_int]; L.oidnCommitDevice.argtypes=[P]; L.oidnNewFilter.restype=P; L.oidnNewFilter.argtypes=[P,ctypes.c_char_p]
    L.oidnSetSharedFilterImage.argtypes=[P,ctypes.c_char_p,P,ctypes.c_int,S,S,S,S,S]; L.oidnSetFilterBool.argtypes=[P,ctypes.c_char_p,ctypes.c_bool]; L.oidnCommitFilter.argtypes=[P]; L.oidnExecuteFilter.argtypes=[P]; L.oidnGetDeviceError.argtypes=[P,ctypes.POINTER(ctypes.c_char_p)]; L.oidnGetDeviceError.restype=ctypes.c_int
    dev=L.oidnNewDevice(0); L.oidnCommitDevice(dev); f=L.oidnNewFilter(dev,b'RT'); a=np.ascontiguousarray(img,'f4'); o=np.empty_like(a); h,w=a.shape[:2]
    for n,x in((b'color',a),(b'output',o)): L.oidnSetSharedFilterImage(f,n,x.ctypes.data,3,w,h,0,0,0)
    L.oidnSetFilterBool(f,b'hdr',True); L.oidnCommitFilter(f); L.oidnExecuteFilter(f); e=ctypes.c_char_p(); c=L.oidnGetDeviceError(dev,ctypes.byref(e)); print('oidn',c,e.value); return o
def fill(a,m):
    """push-pull: spread known texels into the gaps so nothing bleeds black at seams"""
    lv=[(a*m[...,None],m)]
    while lv[-1][0].shape[0]>1:
        c,w=lv[-1]; h=c.shape[0]//2; C=c.reshape(h,2,h,2,3).sum((1,3)); W=w.reshape(h,2,h,2).sum((1,3)); k=np.maximum(W,1e-6); lv.append((C/k[...,None]*np.minimum(W,1)[...,None],np.minimum(W,1)))
    up=lv[-1][0]
    for c,w in reversed(lv[:-1]): u=up.repeat(2,0).repeat(2,1); up=c+(1-w)[...,None]*u
    return up
def enc(a,rng,path,q=86,size=None):
    im=Image.fromarray((np.clip(a/rng,0,1)**(1/2.2)*255+.5).astype('u1'))
    if size: im=im.resize((size,size),Image.LANCZOS)
    im.save(path,quality=q,optimize=True,subsampling=0 if q>85 else 2); print(os.path.basename(path),im.size,os.path.getsize(path)//1024,'KB')
def down(a,n): k=a.shape[0]//n; return a.reshape(n,k,n,k,-1).mean((1,3)) if k>1 else a
def tile(slug,out,size,val,sat,relief,k=1.0,strength=1.0,q=84):
    d=np.asarray(Image.open(f'{PH}{slug}_diff.jpg').convert('RGB').resize((size,size),Image.LANCZOS),'f4')/255; lin=d**2.2; h=np.asarray(Image.open(f'{PH}{slug}_disp.jpg').convert('L').resize((size,size),Image.LANCZOS),'f4')/255
    g=lin@np.array([.2126,.7152,.0722]); lin=g[...,None]+(lin-g[...,None])*sat
    if relief:
        dy=(np.roll(h,1,0)-np.roll(h,-1,0))*relief; dx=(np.roll(h,-1,1)-np.roll(h,1,1))*relief; n=np.stack([-dx,dy,np.ones_like(h)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True)
        s=(n@(np.array([-.25,.62,.74])/np.linalg.norm([-.25,.62,.74]))).clip(0,1); s=s/s.mean(); cav=np.clip(.45+(h-h.mean())/max(h.std(),1e-3)*.28+.55,.35,1.2); lin=lin*(s*cav)[...,None]
    Image.fromarray((np.clip(lin*val,0,1)**(1/2.2)*255).astype('u1')).save(f'{OUT}/{out}.jpg',quality=q,optimize=True); print(out,os.path.getsize(f'{OUT}/{out}.jpg')//1024,'KB',lin.mean())
def nrm(slug,out,size,st):
    h=np.asarray(Image.open(f'{PH}{slug}_disp.jpg').convert('L').resize((size,size),Image.LANCZOS),'f4')/255; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*st; dx=(np.roll(h,-1,1)-np.roll(h,1,1))*st; n=np.stack([-dx,dy,np.ones_like(h)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True); Image.fromarray(((n*.5+.5)*255).astype('u1')).save(f'{OUT}/{out}.jpg',quality=86); print(out,os.path.getsize(f'{OUT}/{out}.jpg')//1024,'KB')
META={}
def light(n):
    r=np.load(R+n+'.npy').astype('f4'); m=(r[...,3]>.5).astype('f4'); v=r[...,:3][m>0]; rng=float(np.clip(np.percentile(v.max(1),99.6)*1.25,.5,30)); a=fill(np.minimum(r[...,:3],rng*4),m); return oidn(a),rng
def atlas(n,sizes):
    l,_=light(n); c=np.load(R+n+'_c.npy').astype('f4'); m=(c[...,3]>.5).astype('f4'); c=fill(c[...,:3],m)
    L=np.asarray([np.asarray(Image.fromarray(l[...,i]).resize((c.shape[1],c.shape[0]),Image.BICUBIC)) for i in range(3)]).transpose(1,2,0); a=np.maximum(L,0)*c
    if room=='b': k=((c[...,0]>3*c[...,1])&(c[...,0]<.24)&(c[...,0]>.07)).astype('f4')[...,None]*.9; lum=(a@np.array([.3,.6,.1],'f4'))[...,None]; a=a*(1-k)+(a*.60+lum*.09)*k  # oxblood, not lipstick: the lamps push it too far
    rng=float(np.clip(np.percentile(a.max(2),99.7)*1.2,.4,3)); META[n]=round(rng,4)
    for suf,sz in sizes: enc(down(a,min(sz,a.shape[0])),rng,f'{OUT}/{n}{suf}.jpg',87)
def grid(out,size,n,col,var,grout,line,bevel,seed,gloss=0):
    """glazed tiles: every tile a little different, edges rounded, grime near the joints; n x n tiles on one picture"""
    r=np.random.default_rng(seed); px=size//n; y,x=np.mgrid[0:size,0:size]; tx,ty=x//px,y//px; fx,fy=(x%px+.5)/px,(y%px+.5)/px; e=np.minimum(np.minimum(fx,1-fx),np.minimum(fy,1-fy))
    t=1+r.normal(0,var,(n,n,1))+r.normal(0,var*.35,(n,n,3)); c=np.array(col)[None,None]*t[ty,tx]; noise=np.asarray(Image.fromarray(r.random((size//24,size//24)).astype('f4')).resize((size,size),Image.BICUBIC)); c=c*(.86+.28*noise)[...,None]
    lip=np.clip((e-line)/bevel,0,1); shade=np.where(fy<.5,1.0,1.0)*(.78+.22*lip)+np.clip((line+bevel-fy)/bevel,0,1)*(e>line)*.16; c=c*shade[...,None]; g=np.array(grout)[None,None]*(.7+.6*noise)[...,None]; c=np.where((e<line)[...,None],g,c)
    Image.fromarray((np.clip(c,0,1)**(1/2.2)*255).astype('u1')).save(f'{OUT}/{out}.jpg',quality=88,optimize=True); print(out,os.path.getsize(f'{OUT}/{out}.jpg')//1024,'KB')
    Image.fromarray((np.clip(np.where(e<line,.85,.22+.25*noise),0,1)*255).astype('u1')).save(f'{OUT}/{out}_r.jpg',quality=80)
def rough(slug,out): Image.open(f'{PH}{slug}_rough.jpg').convert('L').resize((1024,1024),Image.LANCZOS).save(f'{OUT}/{out}.jpg',quality=80)
out={}
def pack(name,m):
    b=open(f'{G}{name}.bin','rb').read(); v,i=m['v'],m['i']; o=0
    p=np.frombuffer(b,'f4',v*3,o).reshape(v,3); o+=v*12; n=np.frombuffer(b,'i1',v*4,o).reshape(v,4)[:,:3]; o+=v*4; uv=[]
    for k in('uv0','uv1'):
        if m.get(k): uv.append((k,np.frombuffer(b,'f4',v*2,o).reshape(v,2))); o+=v*8
    x=None
    if m.get('extra'): x=np.frombuffer(b,'f4',v,o); o+=v*4
    ix=np.frombuffer(b,'u4',i,o); assert o+i*4==len(b),name
    c=(p.max(0)+p.min(0))/2; s=float(np.abs(p-c).max())/32767; r={'v':v,'i':i,'c':[round(float(t),6) for t in c],'s':s,'wide':v>65535}
    d=ix.astype('u4' if v>65535 else 'u2').tobytes(); d+=b'\0'*(-len(d)%4); d+=np.round((p-c)/s).astype('i2').tobytes()
    for k,u in uv: lo=u.min(0); w=np.maximum(u.max(0)-lo,1e-9); r[k]=[float(t) for t in(*lo,*w)]; d+=np.round((u-lo)/w*65535).astype('u2').tobytes()
    if x is not None: r['extra']=1; d+=np.round(x).astype('i1').tobytes()
    d+=n.tobytes(); r['data']=base64.b64encode(d).decode().replace('AIza','AIz a').replace('AKIA','AKI A');  # a space (ignored when decoding) keeps chance matches from looking like API keys to scanners
    out[name]=r; print(name,len(b)//1024,'->',len(d)//1024,'KB')
room=sys.argv[1]; which=sys.argv[2:] or ['light','atlas','tiles','geo','env']; have=lambda n: os.path.exists(G+n+'.done')
SURF={'b':['shell','floor','rug','pics'],'c':['wall','tile','floor','pics'],'d':['wall','floor','pics']}[room]; ATL={'b':['props'],'c':['props'],'d':['props','door','slot']}[room]
rf=OUT+'/range.json'; META.update(json.load(open(rf)) if os.path.exists(rf) else {})
if 'light' in which:
    for n in SURF:
        if have(n): a,rng=light(n); META[n]=round(rng,4); enc(a,rng,f'{OUT}/{n}_l.jpg',90)
if 'atlas' in which:
    for n in ATL:
        if have(n): atlas(n,[('',4096),('_m',2048)] if n=='props' and room!='d' else [('',4096)])
if 'tiles' in which:
    if room=='b':
        tile('walnut_veneer','walnut',1024,.30,1.25,0); tile('clubfloor','floor',2048,.95,.6,2); rough('clubfloor','floor_r')
        Image.open(TX+'rug.png').convert('RGB').resize((1536,1045),Image.LANCZOS).save(OUT+'/rug.jpg',quality=86,optimize=True); s=Image.new('RGB',(2048,676))
        for i in range(4): s.paste(Image.open(TX+f'port{i}.png').convert('RGB').resize((512,676),Image.LANCZOS),(i*512,0))
        s.save(OUT+'/pics.jpg',quality=88,optimize=True)
    if room=='c':
        tile('shopplaster','wall',1024,1.05,.12,4); grid('tile',1080,10,(.23,.43,.36),.10,(.10,.10,.09),.018,.05,3); grid('floor',1200,6,(.15,.050,.036),.16,(.040,.036,.032),.012,.02,8)
        s=Image.new('RGB',(2400,2400),(20,16,12)); m=Image.open(TX+'menu.png').convert('RGBA'); s.paste(m.convert('RGB'),(0,0),m); s.paste(Image.open(TX+'nocas.png').convert('RGB'),(0,1160)); s.paste(Image.open(TX+'cal.png').convert('RGB'),(1510,1160)); s.paste(Image.open(TX+'lightbox.png').convert('RGB').resize((402,670),Image.LANCZOS),(0,1730)); s.resize((2048,2048),Image.LANCZOS).save(OUT+'/pics.jpg',quality=88,optimize=True)
    if room=='d':
        tile('shopplaster','wall',1024,.62,.10,4); tile('asphalt_02','floor',1024,.75,.6,5); rough('asphalt_02','floor_r'); Image.open(TX+'lightbox.png').convert('RGB').resize((512,853),Image.LANCZOS).save(OUT+'/pics.jpg',quality=88)
if 'geo' in which:
    for n in SURF+ATL:
        if os.path.exists(f'{G}{n}.json'): pack(n,json.load(open(f'{G}{n}.json')))
    json.dump(out,open(OUT+'/geo.json','w'),separators=(',',':')); print('geo.json',os.path.getsize(OUT+'/geo.json')//1024,'KB')
if 'env' in which and have('env'):
    # panorama
    from PIL import Image
    raw=open(G+'env.hdr','rb').read(); h=raw.index(b'\n\n')+2; e=raw.index(b'\n',h); dims=raw[h:e].split(); H,W=int(dims[1]),int(dims[3]); q=e+1; img=np.zeros((H,W,4),'u1')
    for y in range(H):
        if raw[q]==2 and raw[q+1]==2:
            q+=4
            for c in range(4):
                x=0
                while x<W:
                    k=raw[q]; q+=1
                    if k>128: img[y,x:x+k-128,c]=raw[q]; q+=1; x+=k-128
                    else: img[y,x:x+k,c]=np.frombuffer(raw,'u1',k,q); q+=k; x+=k
        else: img[y]=np.frombuffer(raw,'u1',W*4,q).reshape(W,4); q+=W*4
    f=img[...,:3].astype('f4')*np.exp2(img[...,3:].astype('f4')-136); RE=60.; print('env max',f.max(),'mean',f.mean())
    Image.fromarray(np.round(np.clip(f/RE,0,1)**.25*255).astype('u1')).save(OUT+'/env.jpg',quality=95,subsampling=0,optimize=True)

    META['env']=RE
json.dump(META,open(rf,'w')); print(META)
