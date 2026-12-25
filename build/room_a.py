"""A: the old cellar."""
from kit import *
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
    table_shadow(grn,rl,oak,br)
    return fl
PANO=(.1,0,1.28)
SURF=dict(shell=dict(size=2048,margin=.004,cull=lambda c,n: abs(c.x)>4.98 or (n.z<-.9 and c.z<.02) or (n.z>.9 and c.z>1.94 and abs(c.x)>3.72) or (abs(n.z)>.9 and c.z>4.4) or c.y<-5.19 or c.y>9.29 or (abs(n.x)>.9 and abs(c.x)>5.1)),floor=dict(size=1024,margin=.002))
ATLAS=dict(props=dict(color=4096,light=2048))
