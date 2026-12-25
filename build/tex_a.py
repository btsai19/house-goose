"""Raw bakes -> denoised web textures. Uses the denoiser that ships inside Blender."""
import numpy as np, ctypes, glob, json, os, sys
from PIL import Image
R=(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','art')+'/raw/'); PH=(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','art')+'/ph/'); TX=(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','art')+'/tex/')
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','a')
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
META={}
def light(n,rng):
    r=np.load(R+n+'.npy').astype('f4'); m=(r[...,3]>.5).astype('f4'); a=fill(np.minimum(r[...,:3],rng*4),m); a=oidn(a); META[n]=rng; return a
which=sys.argv[1:] or ['shell','floor','props','tiles','felt','ui']
if 'shell' in which: enc(light('shell',5),5,OUT+'/shell_l.jpg',88)
if 'floor' in which: enc(light('floor',4),4,OUT+'/floor_l.jpg',90)
if 'props' in which:
    l=light('props',30); c=np.load(R+'props_c.npy').astype('f4'); m=(c[...,3]>.5).astype('f4'); c=fill(c[...,:3],m); k=c.shape[0]//l.shape[0]
    L=np.asarray([np.asarray(Image.fromarray(l[...,i]).resize((c.shape[1],c.shape[0]),Image.BICUBIC)) for i in range(3)]).transpose(1,2,0); a=np.maximum(L,0)*c
    META['props']=2.2; enc(a,2.2,OUT+'/props.jpg',88); enc(down(a,2048),2.2,OUT+'/props_m.jpg',88)
def tile(slug,out,size,val,sat,relief,k=1.0,strength=1.0,q=84):
    d=np.asarray(Image.open(f'{PH}{slug}_diff.jpg').convert('RGB').resize((size,size),Image.LANCZOS),'f4')/255; lin=d**2.2; h=np.asarray(Image.open(f'{PH}{slug}_disp.jpg').convert('L').resize((size,size),Image.LANCZOS),'f4')/255
    g=lin@np.array([.2126,.7152,.0722]); lin=g[...,None]+(lin-g[...,None])*sat
    if relief:
        dy=(np.roll(h,1,0)-np.roll(h,-1,0))*relief; dx=(np.roll(h,-1,1)-np.roll(h,1,1))*relief; n=np.stack([-dx,dy,np.ones_like(h)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True)
        s=(n@(np.array([-.25,.62,.74])/np.linalg.norm([-.25,.62,.74]))).clip(0,1); s=s/s.mean(); cav=np.clip(.45+(h-h.mean())/max(h.std(),1e-3)*.28+.55,.35,1.2); lin=lin*(s*cav)[...,None]
    Image.fromarray((np.clip(lin*val,0,1)**(1/2.2)*255).astype('u1')).save(f'{OUT}/{out}.jpg',quality=q,optimize=True); print(out,os.path.getsize(f'{OUT}/{out}.jpg')//1024,'KB',lin.mean())
def nrm(slug,out,size,st):
    h=np.asarray(Image.open(f'{PH}{slug}_disp.jpg').convert('L').resize((size,size),Image.LANCZOS),'f4')/255; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*st; dx=(np.roll(h,-1,1)-np.roll(h,1,1))*st; n=np.stack([-dx,dy,np.ones_like(h)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True); Image.fromarray(((n*.5+.5)*255).astype('u1')).save(f'{OUT}/{out}.jpg',quality=86); print(out,os.path.getsize(f'{OUT}/{out}.jpg')//1024,'KB')
if 'tiles' in which:
    tile('cellarbrick','brick',2048,.85,.85,9); tile('cellarfloor','floor',2048,.40,.8,5); nrm('cellarfloor','floor_n',1024,7); tile('oak','oak',1024,.95,1,0)
    for s,o in(('cellarfloor','floor_r'),('oak','oak_r')): Image.open(f'{PH}{s}_rough.jpg').convert('L').resize((1024,1024)).save(f'{OUT}/{o}.jpg',quality=80)
if 'felt' in which:
    W,H=3072,1611; r=np.random.default_rng(3); px=W/2.86
    def fbm(s,o=5):
        t=np.zeros((H,W),'f4'); a=1;tot=0
        for i in range(o):
            w=max(2,int(W/px*s*2**i)+2); h=max(2,int(H/px*s*2**i)+2); t+=a*np.asarray(Image.fromarray(r.random((h,w)).astype('f4')).resize((W,H),Image.BICUBIC)); tot+=a; a*=.55
        return t/tot
    big=np.clip((fbm(2.2)-.40)/.25,0,1); mid=np.clip((fbm(26,4)-.32)/.36,0,1); col=np.array([.030,.082,.034],'f4'); lite=col*1.45+.006
    c=col+(lite-col)*(big*.35)[...,None]; c*=(.90+.10*mid)[...,None]
    l=np.asarray(Image.open(TX+'layA.png').convert('RGBA').resize((int(1.76*px),int(.98*px)),Image.LANCZOS),'f4')/255; x=int((.37-.88+1.43)*px); y=int((.75-.47)*px); wr=np.clip((fbm(44,5)-.33)/.2,.3,.94)
    h,w=l.shape[:2]; a=(l[...,3]*wr[y:y+h,x:x+w])[...,None]; c[y:y+h,x:x+w]=c[y:y+h,x:x+w]*(1-a)+l[...,:3]**2.2*a
    Image.fromarray((np.clip(c,0,1)**(1/2.2)*255).astype('u1')).save(OUT+'/felt.jpg',quality=88,optimize=True)
    # fibre detail, tiles
    n=512; f=np.zeros((n,n),'f4'); yy,xx=np.mgrid[0:n,0:n]
    from PIL import ImageDraw
    im=Image.new('L',(n*3,n*3),110); d=ImageDraw.Draw(im)
    for i in range(9000):
        cx,cy=r.random(2)*n; t=r.random()*3.14159; L=r.uniform(4,13); v=int(np.clip(r.normal(128,46),20,235)); 
        for ox in(0,n,2*n):
            for oy in(0,n,2*n): b=r.uniform(-.0,.0); d.line([(cx+ox-np.cos(t)*L,cy+oy-np.sin(t)*L),(cx+ox,cy+oy),(cx+ox+np.cos(t+.35)*L,cy+oy+np.sin(t+.35)*L)],fill=v,width=1)
    im.crop((n,n,2*n,2*n)).save(OUT+'/fibre.jpg',quality=80); print('felt',os.path.getsize(OUT+'/felt.jpg')//1024,'KB fibre',os.path.getsize(OUT+'/fibre.jpg')//1024)
    Image.open(TX+'wheelA.png').convert('RGBA').resize((1536,1536),Image.LANCZOS).save(OUT+'/wheel.png',optimize=True)
if 'ui' in which:
    U=os.path.join(OUT,'..','ui'); os.makedirs(U,exist_ok=True)
    for k in('c10','c50','c100'): Image.open(R+k+'.png').convert('RGBA').save(f'{U}/{k}.webp',quality=88)
    for k in('board','rail'): Image.open(R+f'phone_{k}.png').convert('RGB').save(f'{U}/{k}.jpg',quality=86,optimize=True)
json.dump({**(json.load(open(OUT+'/range.json')) if os.path.exists(OUT+'/range.json') else {}),**META},open(OUT+'/range.json','w'))
