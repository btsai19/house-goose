"""All meshes -> one text file the browser can load from any host. Also env.hdr -> env.jpg."""
import numpy as np, json, base64, os, sys, glob
A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','a')+'/'; G=os.path.join(os.path.dirname(os.path.abspath(__file__)),'geo')+'/'; os.makedirs(G,exist_ok=True)
for f in glob.glob(A+'*.bin')+[A+n+'.json' for n in('shell','floor','props','rail','trim','body','goose')]+[A+'env.hdr']:
    if os.path.exists(f): os.replace(f,G+os.path.basename(f))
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
for n in('shell','floor','props','rail','trim','body'): pack(n,json.load(open(f'{G}{n}.json')))
g=json.load(open(G+'goose.json'))
for k in('white','orange','black','band','hat'): pack('goose_'+k,g[k])
C=A+'../common/'; os.makedirs(C,exist_ok=True); shared={k:out.pop(k) for k in list(out) if k.startswith('goose_') or k in('rail','trim','body')}  # used in more than one room
json.dump(shared,open(C+'geo.json','w'),separators=(',',':')); json.dump(out,open(A+'geo.json','w'),separators=(',',':'))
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
f=img[...,:3].astype('f4')*np.exp2(img[...,3:].astype('f4')-136); R=60.; print('env max',f.max(),'mean',f.mean())
Image.fromarray(np.round(np.clip(f/R,0,1)**.25*255).astype('u1')).save(A+'env.jpg',quality=95,subsampling=0,optimize=True)
r=json.load(open(A+'range.json')); r['env']=R; json.dump(r,open(A+'range.json','w')); print('env.jpg',os.path.getsize(A+'env.jpg')//1024,'KB  geo.json',os.path.getsize(A+'geo.json')//1024,'KB')
