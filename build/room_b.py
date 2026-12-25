"""B: the private club. Walnut, oxblood leather, green glass, and a bookcase that is not a bookcase."""
from kit import *
import random
_G=1.75
PICS.update({f'port{i}':(i/4,0,(i+1)/4,1) for i in range(4)})
def build():
    fl=[]; W=3.9; H=3.35; y0,y1=-5.2,8.4; dx=.85
    wn=ph('walnut_veneer',size=1.5,val=.42,sat=1.15,rough=.75,tint=(1,.62,.42),tf=.7,dirt=0); wd=wood((.085,.034,.016),(.235,.10,.047),rough=.34,coat=.4); br=metal((.66,.43,.16),.18,dirt=.25); gilt=metal((.5,.32,.12),.38,dirt=.5)
    pk=(.012,.075,.082); rl=leather((.13,.018,.018),.3); rl2=leather((.15,.02,.02),.34)
    with group('floor'): plane('floor',-W,W,y0,y1,0,24,ph('clubfloor',size=_G,val=.95,sat=.6,rough=.42,bump=0,dirt=0,rot=(0,0,pi/4)))
    with group('rug'):
        rg=N('rug'); c,_=rg.img(HERE+'/tex/rug.png',rg.uv()); rg.P(Base_Color=c,Roughness=.95)
        o=plane('rug',.05-2.35,.05+2.35,.1-1.6,.1+1.6,.017,10,rg.m); me=o.data
        if not me.uv_layers: me.uv_layers.new(name='UVMap')
        for l,u in zip(me.loops,me.uv_layers[0].data): v=me.vertices[l.vertex_index].co; u.uv=((v.x-.05)/4.7+.5,(v.y-.1)/3.2+.5)
        o['uvkeep']=1
    with group('shell'):
        def bx(s,l): box(s,l,wn,bv=0)
        bx((2*W,y1-y0,.1),(0,(y0+y1)/2,H+.05))
        for i in range(7): bx((.16,y1-y0,.2),(-W+.3+i*1.2,(y0+y1)/2,H-.1))
        y=y0+.6
        while y<y1: bx((2*W,.16,.2),(0,y,H-.102)); y+=1.2
        for sx in(-1,1):
            bx((.2,y1-y0,H),(sx*(W+.1),(y0+y1)/2,H/2)); x=sx*W
            for zc,d,h in((.10,.05,.2),(1.0,.05,.07),(2.62,.06,.08),(3.08,.16,.09),(3.0,.10,.08)): bx((d*2,y1-y0,h),(x,(y0+y1)/2,zc))
            yy=y0+.6
            while yy<y1:
                for cz,h in((.60,.62),(1.82,1.42)):
                    w=1.0; cy=yy+.02; e=sx*-1  # raised field with a sloped edge, inside a thin moulding
                    f=[(w/2-.13,h/2-.13,.0),(w/2-.17,h/2-.17,.026)]; v=[]
                    for a,b,dd in f: v+=[(x+e*dd,cy+q*a,cz+r*b) for q,r in((-1,-1),(1,-1),(1,1),(-1,1))]
                    fs=[(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)]+[(4,5,6,7)]; obj('field',v,fs if e>0 else [t[::-1] for t in fs],wn)
                    for dz in(-1,1): bx((.044,w-.06,.032),(x,cy,cz+dz*(h/2-.045)))
                    for dy in(-1,1): bx((.044,.032,h-.06),(x,cy+dy*(w/2-.045),cz))
                bx((.07,.13,2.6),(x-sx*.02,yy+.62,1.3)); yy+=1.24
        a,b=dx-.74,dx+.74
        bx((W+a,.2,H),((a-W)/2,y1+.1,H/2)); bx((W-b,.2,H),((W+b)/2,y1+.1,H/2)); bx((b-a,.2,H-2.78),(dx,y1+.1,(H+2.78)/2))
    with group('pics'):
        for i,(sx,yy) in enumerate(((-1,1.62),(-1,2.86),(-1,4.10),(-1,5.34),(1,4.10),(1,5.34))): pic(f'port{i%4}',.62,.82,(sx*(W-.045),yy,1.86),(pi/2,0,pi/2 if sx<0 else -pi/2))
        pic('port0',.5,.66,(dx,y1+3.13,1.5),(pi/2,0,0))
    with group('props'):
        cols=[(.11,.02,.018),(.03,.055,.04),(.035,.04,.08),(.13,.075,.03),(.05,.03,.02),(.17,.12,.06),(.02,.02,.025)]
        def bookcase(M,w=1.35,h=2.75,seed=1,d=.34):
            b4=set(bpy.data.objects); rr=random.Random(seed)
            for sx in(-1,1): box((.05,d,h),(sx*(w/2-.025),0,h/2),wd,bv=0)
            box((w,.03,h),(0,d/2-.015,h/2),wd,bv=0); box((w+.06,d+.05,.09),(0,-.01,h+.02),wd,bv=.02,seg=1); box((w,d,.12),(0,0,.06),wd,bv=0)
            for k in range(6):
                z=.13+k*.43; box((w-.1,d-.04,.03),(0,0,z),wd,bv=0); x=-w/2+.06
                while x<w/2-.1:
                    t=rr.uniform(.026,.062); hh=rr.uniform(.24,.35)
                    if rr.random()<.06: x+=rr.uniform(.05,.14); continue
                    yb=-.12+rr.uniform(-.012,.012); zz=z+.015; m=leather(rr.choice(cols),.5)  # spine, top and one side: all that is ever seen
                    v=[(x,yb,zz),(x+t*.96,yb,zz),(x+t*.96,yb,zz+hh),(x,yb,zz+hh),(x,yb+.2,zz+hh),(x+t*.96,yb+.2,zz+hh),(x,yb+.05,zz),(x+t*.96,yb+.05,zz)]
                    obj('book',v,[(0,1,2,3),(3,2,5,4),(6,0,3),(1,7,2)],m)
                    if rr.random()<.7:
                        for q in(.25,.72): obj('band',[(x,yb-.0012,zz+hh*q),(x+t*.96,yb-.0012,zz+hh*q),(x+t*.96,yb-.0012,zz+hh*q+.007),(x,yb-.0012,zz+hh*q+.007)],[(0,1,2,3)],gilt)
                    x+=t
            for o in set(bpy.data.objects)-b4: o.matrix_world=M@o.matrix_basis
        yb=y1-.2
        for i,(x,w_) in enumerate(((-3.0,1.35),(-1.62,1.35),(-.42,.96),(2.40,1.35))): bookcase(Matrix.Translation((x,yb,0)),w=w_,seed=i)
        bookcase(Matrix.Translation((dx+.72,yb-.12,0))@Matrix.Rotation(-1.02,4,'Z')@Matrix.Translation((-.68,0,0)),seed=9)
        dk=cloth((.30,.02,.022),.6)  # the red corridor behind it
        for sx in(-1,1): obj('w',[(dx+sx*.70,y1+.0,0),(dx+sx*.70,y1+3.2,0),(dx+sx*.70,y1+3.2,2.76),(dx+sx*.70,y1,2.76)],[(0,1,2,3) if sx>0 else (3,2,1,0)],dk)
        obj('w',[(dx-.7,y1+3.2,0),(dx+.7,y1+3.2,0),(dx+.7,y1+3.2,2.76),(dx-.7,y1+3.2,2.76)],[(0,1,2,3)],dk); obj('w',[(dx-.7,y1,2.75),(dx+.7,y1,2.75),(dx+.7,y1+3.2,2.75),(dx-.7,y1+3.2,2.75)],[(3,2,1,0)],dk); obj('w',[(dx-.7,y1,.012),(dx+.7,y1,.012),(dx+.7,y1+3.2,.012),(dx-.7,y1+3.2,.012)],[(0,1,2,3)],cloth((.12,.012,.016),.6))
        gs=N('shade'); gs.P(Base_Color=(.012,.10,.055),Roughness=.12,Coat_Weight=.8); inn=paint((.85,.8,.68),.35,grime=.05)
        for i in range(2): lampof([(.02,.19),(.03,.13),(.07,.11),(.12,.04),(.13,0)],(dx,y1+.7+i*1.4,2.2),2.72,br,paint((.8,.2,.12),.4),42,(1,.26,.13),150,fl); fl[-1]=(*fl[-1][:3],'r')
        frame(.5,.66,(dx,y1+3.15,1.5),(pi/2,0,0),gilt,dk,.07,.05); spot((dx,y1+2.4,2.4),30,(1,.6,.4),60,.8,.05,(dx,y1+3.15,1.5))
        area((dx,y1-.05,1.4),(1.0,2.2),16,(1,.25,.12),(dx-.9,y1-4,.1))
        for sx,yy in((-1,1.62),(-1,2.86),(-1,4.10),(-1,5.34),(1,4.10),(1,5.34)):
            x=sx*(W-.03); frame(.62,.82,(x,yy,1.86),(pi/2,0,pi/2 if sx<0 else -pi/2),gilt,rl,.085,.05)
            tube([(x,yy,2.41),(x-sx*.02,yy,2.48),(x-sx*.17,yy,2.48)],.007,br,res=2); lathe([(.02,-.17),(.026,-.17),(.026,.17),(.02,.17)],(x-sx*.18,yy,2.47),br,14,(pi/2,0,0)); spot((x-sx*.30,yy,2.48),24,(1,.78,.52),105,.9,.05,(x,yy,1.74))
        # honour board: frame and easel only, the board itself is live
        frame(.90,1.246,(2.6,2.4,1.58),(pi/2-.05,0,-.52),wd,wd,.07,.05); spot((1.95,1.2,2.8),70,(1,.82,.58),44,.7,.05,(2.6,2.4,1.55))
        for q in(-.45,.45): box((.05,.05,1.0),(2.62+q*.87,2.44-q*.5,.5),wd,bv=0)
        # far tables
        def rt(x,y,r,fe,h=.78):
            o=[(r*math.cos(2*pi*i/40),r*math.sin(2*pi*i/40)) for i in range(40)]
            poly(o,h-.05,h,felt(fe),loc=(x,y,0),bv=0); ring(o,pad(.11,.08,4,h+.003),rl,loc=(x,y,0)); ring(o,[(0,h-.05),(.04,h-.05),(.04,h-.16),(-.02,h-.16)],wd,loc=(x,y,0))
            lathe([(0,0),(.32,0),(.33,.03),(.12,.1),(.08,.2),(.11,.42),(.08,.58),(.2,h-.05)],(x,y,0),wd,32)
            for i in range(6): a=2*pi*i/6+.4; lowchip(R.choice(list(CH)),R.randint(4,12),(x+r*.72*math.cos(a),y+r*.72*math.sin(a),h+.001)); lowchip(R.choice(list(CH)),R.randint(2,7),(x+r*.72*math.cos(a)+.066,y+r*.72*math.sin(a),h+.001))
        rt(2.05,4.6,.72,(.12,.016,.022)); rt(-.55,6.0,.8,pk)
        for i,cn in enumerate(('cAs','cKh','c7d','back','back')): card(cn,(-.73+i*.09,6.0,.781))
        M=Matrix.Translation((-2.2,3.7,0))@Matrix.Rotation(.35,4,'Z'); b4=set(bpy.data.objects); r=.95;h=.86; o=[(r*math.cos(a),r*.86*math.sin(a)) for a in[pi+pi*i/24 for i in range(25)]]
        poly(o,h-.05,h,felt(pk),bv=0); ring(o,pad(.12,.08,4,h+.003),rl); ring([(x*.96,y*.96) for x,y in o],[(0,h-.05),(.05,h-.05),(.05,h-.2),(-.02,h-.2)],wd); lathe([(0,0),(.3,0),(.31,.03),(.12,.09),(.075,.2),(.10,.45),(.08,.6),(.2,h-.05)],(0,-.32,0),wd,32)
        for i,(a,c1,c2) in enumerate(((-2.5,'c7d','cQc'),(-1.95,'c9h','cAs'),(-1.4,'cKh','c7d'),(-.75,'cQc','c9h'))):
            x,y=.62*r*math.cos(a),.56*r*math.sin(a); card(c1,(x,y,h+.001),a+pi/2); card(c2,(x+.024,y+.03,h+.0022),a+pi/2+.06); lowchip(['red','teal','mustard','navy'][i],R.randint(3,9),(x*1.28,y*1.28,h+.001))
        for i,cc_ in enumerate(CH): lowchip(cc_,9,(-.45+i*.066,-.05,h+.002))
        for ob in set(bpy.data.objects)-b4: ob.matrix_world=M@ob.matrix_basis
        def chair(p,a):
            M=Matrix.Translation((*p,0))@Matrix.Rotation(a-pi/2,4,'Z'); b4=set(bpy.data.objects)
            poly(rrect(.46,.44,.09,4),.56,.655,rl2,bv=.03); bk=[(.26*math.cos(t),.24*math.sin(t)) for t in[pi+.12+(pi-.24)*i/14 for i in range(15)]]; v=[];f=[]; n=len(bk); m=7
            for off,z in((0,.62),(.045,.62),(.06,.85),(.055,1.0),(.03,1.03),(.0,1.0),(-.01,.85)):
                for px,py in bk: l=math.hypot(px,py); v.append((px*(1+off/l),py*(1+off/l),z))
            for j in range(m):
                for i in range(n-1): jj=(j+1)%m; f.append((j*n+i,j*n+i+1,jj*n+i+1,jj*n+i))
            for i in(0,n-1): f.append(tuple(j*n+i for j in (range(m) if i else range(m-1,-1,-1))))
            obj('back',v,f,rl2,angle=60)
            for sx in(-1,1):
                for sy in(-1,1): tube([(sx*.17,sy*.16,.57),(sx*.21,sy*.2,0)],.017,wd,res=2)
            for sy in(-1,1): tube([(-.19,sy*.18,.2),(.19,sy*.18,.2)],.01,br,res=1)
            for o in set(bpy.data.objects)-b4: o.matrix_world=M@o.matrix_basis
        for p in((-.35,1.25),(.45,1.25),(1.2,1.2),(1.98,.35),(1.95,-.42),(-1.95,.55)): chair(p,math.atan2(-p[1],-p[0]*.25) if abs(p[0])<1.5 else math.atan2(-p[1]*.2,-p[0]))
        for p,c in(((-2.95,2.75),(-2.2,3.7)),((-2.1,2.45),(-2.2,3.7)),((-1.4,3.0),(-2.2,3.7)),((1.15,4.1),(2,4.6)),((2.2,3.5),(2,4.6)),((-1.5,5.4),(-.55,6)),((.35,5.3),(-.55,6)),((-.6,4.85),(-.55,6))): chair(p,math.atan2(c[1]-p[1],c[0]-p[0]))
        # billiard lamp: brass bar, green glass shades
        tube([(-.8,.05,2.42),(1.1,.05,2.42)],.017,br,res=3)
        for x in(-.45,.75): tube([(x,.05,2.42),(x,.05,H)],.009,br,res=2)
        for x in(-.45,.75): lathe([(0,-.03),(.02,-.026),(.028,0),(.02,.026),(0,.03)],(x,.05,2.42),br,20); lampof(dome(.235,.17),(x,.05,2.10),2.4,gs.m,inn,170,(1,.77,.5),124,fl)
        for l,e in(((-2.2,3.4,2.1),130),((2.05,4.6,2.05),120),((-.55,6.0,2.05),130)): lampof(dome(.24,.17),l,H,gs.m,inn,e,(1,.73,.44),114,fl)
        n=70; cv=[(-3.55+.10*math.sin(i*.80+z*.12)+.03*math.sin(i*2.2),-1.75+i*.0212+(.05 if z<1 else 0),z+.02) for z in(0.0,1.0,2.0,3.0) for i in range(n)]
        obj('curtain',cv,[(j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i) for j in range(3) for i in range(n-1)],cloth((.17,.014,.02),.9),smooth=True)
        lathe([(0,0),(.17,0),(.17,.02),(.03,.05),(.025,.55),(.05,.6),(.24,.62),(.25,.635),(.24,.65),(0,.65)],(-2.2,-1.2,0),wd,32); bottle2((-2.28,-1.14,.65),.27,.055,(.22,.07,.015))
        for x,y in((-2.1,-1.25),(-2.18,-1.36)): lathe([(.032,0),(.036,.004),(.038,.05),(.036,.052),(0,.05)],(x,y,.65),paint((.25,.08,.02),.1,coat=1.0),16)
        box((.46,.42,.40),(-.95,1.16,.21),rl2,bv=.05,seg=2)
        obj('fringe',[(.05+sx*2.35,.1+sy*1.6,.0165) for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))]+[(.05+sx*2.35,.1+sy*1.6,.0) for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))],[(i,4+i,4+(i+1)%4,(i+1)%4) for i in range(4)],cloth((.35,.24,.11)))
    area((0,-4.6,2.6),(3,1.5),60,(1,.8,.6),(0,0,.8))
    for x in(-1.7,1.7): area((x,3.0,H-.24),(.5,8.5),46,(1,.74,.48),(x,3.0,0))
    table_shadow(pk,rl,wd,br); return fl
EXPOSURE=.65; PANO=(.1,0,1.28)
SURF=dict(shell=dict(size=2048,margin=.0025,cull=lambda c,n: abs(c.x)>4.05 or c.z>3.34 and n.z>0 or c.y>8.55 or (abs(n.y)>.9 and c.y>8.45) or c.y<-5.19 or (n.z<-.9 and c.z<.01) or (abs(n.x)>.9 and abs(c.x)>3.99)),floor=dict(size=1024,margin=.002),rug=dict(size=512,margin=.002),pics=dict(size=256,margin=.02,spp=128))
ATLAS=dict(props=dict(color=4096,light=2048))
