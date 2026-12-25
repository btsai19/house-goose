"""C: the back of the stir-fry shop. Green tiles, red stools, beer crates, and a fridge that is not a fridge."""
from kit import *
_m=(0,1/2400)
# the shared print sheet, 2400 x 2400 px: menu strips on top, then the sign, the calendar and the light box
PICS.update({f'menu{i}':(i*296/2400,0,(i*296+210)/2400,1150/2400) for i in range(8)}); PICS.update(nocas=(0,1160/2400,1500/2400,1720/2400),cal=(1510/2400,1160/2400,2210/2400,2160/2400),lightbox=(0,1730/2400,402/2400,2400/2400))
CRATE=[(.52,.33,.03),(.04,.13,.36),(.42,.05,.03),(.04,.26,.1)]
def crate(loc,col,rz=0,n=0,sides=(1,1,1,1)):
    b4=set(bpy.data.objects); m=paint(col,.45,grime=.45); L,D,Hh=.46,.34,.29; box((L,D,.02),(0,0,.01),m,bv=0)
    for sx in(-1,1):
        for sy in(-1,1): box((.035,.035,Hh),(sx*(L/2-.0175),sy*(D/2-.0175),Hh/2),m,bv=0)
    for z,h in((.045,.07),(.135,.045),(.255,.07)):
        for sy in(-1,1): box((L-.02,.014,h),(0,sy*(D/2-.01),z),m,bv=0)
        for sx in(-1,1): box((.014,D-.02,h),(sx*(L/2-.01),0,z),m,bv=0)
    for i in range(1,4):
        for sy in(-1,1): box((.018,.018,Hh-.02),(-L/2+i*L/4,sy*(D/2-.012),Hh/2),m,bv=0)
    cap=metal((.6,.5,.3),.3)
    for i in range(n):  # only necks show above the crate
        x,y=-L/2+.06+(i%5)*.083,-D/2+.065+(i//5)*.1; lathe([(.034,.12),(.034,.17),(.015,.23),(.0125,.295),(.015,.30),(.015,.31),(0,.313)],(x,y,0),mats=[paint((.02,.11,.035),.1,coat=1.0,grime=.05),cap],pm=[0,0,0,0,1,1],seg=10)
    M=Matrix.Translation(loc)@Matrix.Rotation(rz,4,'Z')
    for o in set(bpy.data.objects)-b4: o.matrix_world=M@o.matrix_basis
def rstool(x,y,red,h=.47,r=.17):
    lathe([(r*.9,h-.06),(r*.98,h-.06),(r,h-.03),(r*.95,h-.008),(r*.75,h),(0,h-.004)],(x,y,0),red,24)  # bottom to top, so the baked side is the one people see
    for i in range(4):
        a=pi/4+pi/2*i; w=.036; tx,ty=-math.sin(a),math.cos(a); nx,ny=math.cos(a),math.sin(a); v=[]
        for q,z,ww in((r*.84,h-.04,w*1.25),(r*1.14,0,w*.8)):
            px,py=x+q*nx,y+q*ny; v+=[(px+tx*ww,py+ty*ww,z),(px+nx*.022,py+ny*.022,z),(px-tx*ww,py-ty*ww,z)]
        obj('leg',v,[(0,1,4,3),(1,2,5,4),(2,0,3,5)],red)
    lathe([(r*.97,.24),(r*1.05,.24),(r*1.04,.265),(r*.97,.265)],(x,y,0),red,24)
def fan(loc,rz):
    b4=set(bpy.data.objects); g=paint((.16,.33,.27),.35,coat=.4,grime=.4); c=metal((.5,.5,.48),.3); f=lambda q:-.10-.06*(1-(q/.24)**2)
    lathe([(0,0),(.17,0),(.175,.02),(.15,.05),(.03,.075),(.022,.09),(.02,.95),(0,.95)],(0,0,0),g,28); lathe([(0,-.12),(.05,-.11),(.065,-.05),(.065,.08),(.03,.11),(0,.11)],(0,.02,1.05),g,24,(pi/2,0,0))
    for q in(.06,.12,.18,.235): tube([(q*math.cos(2*pi*i/36),f(q),1.05+q*math.sin(2*pi*i/36)) for i in range(36)],.0026,c,cyc=True,res=0)
    for i in range(24): a=2*pi*i/24; tube([(q*math.cos(a),f(q),1.05+q*math.sin(a)) for q in(.03,.12,.2,.24)],.002,c,res=0)
    lathe([(.238,-.012),(.246,-.012),(.246,.012),(.238,.012)],(0,-.10,1.05),g,40,(pi/2,0,0))
    for i in range(3):
        a=2*pi*i/3+.3; v=[]
        for q,w,tw in((.03,.02,.0),(.09,.065,.03),(.16,.085,.035),(.215,.055,.02)):
            for s_ in(-1,1): aa=a+s_*w/q/2 if q>.05 else a+s_*.4; v.append((q*math.cos(aa),-.10+s_*tw,1.05+q*math.sin(aa)))
        obj('blade',v,[(0,1,3,2),(2,3,5,4),(4,5,7,6)],paint((.45,.6,.52),.3,coat=.4),smooth=True)
    M=Matrix.Translation(loc)@Matrix.Rotation(rz,4,'Z')
    for o in set(bpy.data.objects)-b4: o.matrix_world=M@o.matrix_basis
def build():
    fl=[]; W=3.35; H=2.72; y0,y1=-5.2,6.9; steel=metal((.52,.53,.52),.3,var=.2,dirt=.35); gal=metal((.35,.36,.36),.45,dirt=.55); card_=paint((.40,.28,.16),.9)
    pw=ph('shopplaster',size=2.6,val=1.05,sat=.12,tint=(1,.93,.72),tf=.9,rough=1.0,bump=.8,bdist=.012,dirt=0); a,b=.76,1.58
    with group('floor'): plane('floor',-W,W,y0,y1,0,24,tile((.17,.055,.04),(.045,.04,.035),.2,.2,.0,floor=True))
    with group('wall'):
        box((2*W+.4,y1-y0+.4,.1),(0,(y0+y1)/2,H+.05),pw,bv=0)
        for sx in(-1,1): box((.2,y1-y0,H),(sx*(W+.1),(y0+y1)/2,H/2),pw,bv=0)
        box((W+a,.2,H),((a-W)/2,y1+.1,H/2),pw,bv=0); box((W-b,.2,H),((W+b)/2,y1+.1,H/2),pw,bv=0); box((b-a,.2,H-2.05),((a+b)/2,y1+.1,(H+2.05)/2),pw,bv=0)
    with group('tile'):
        tl=tile((.23,.43,.36),size=.108,grime=0)
        for sx in(-1,1): obj('dado',[(sx*(W-.012),y0,0),(sx*(W-.012),y1,0),(sx*(W-.012),y1,1.3),(sx*(W-.012),y0,1.3)],[(0,1,2,3) if sx<0 else (3,2,1,0)],tl)
        obj('dado',[(-W,y1-.012,0),(a,y1-.012,0),(a,y1-.012,1.3),(-W,y1-.012,1.3)],[(3,2,1,0)][:1],tl); bpy.context.scene.collection.objects[-1].data.flip_normals() if False else None
    fx,fy=1.55,y1-.45
    with group('pics'):
        for i in range(8): pic('menu',2.7*210/2400,1.294,(-1.32-1.35+2.7*(i*296+105)/2282,y1-.02,2.0),(pi/2,0,0),part=i)
        pic('nocas',1.55,.579,(-W+.045,3.2,1.86),(pi/2,0,pi/2)); pic('cal',.42,.6,(-W+.03,1.62,1.8),(pi/2,0,pi/2)); pic('lightbox',.62,1.033,(W-.022,3.55,1.62),(pi/2,0,-pi/2))
    with group('props'):
        rim=paint((.05,.12,.09),.25,coat=.5)
        for sx in(-1,1): box((.05,y1-y0,.035),(sx*W,(y0+y1)/2,1.31),rim,bv=0)
        box((W+a,.05,.035),((a-W)/2,y1,1.31),rim,bv=0)
        for x,r,m in((-2.9,.05,gal),(-2.72,.032,paint((.45,.09,.05),.45)),(-2.6,.02,gal)): tube([(x,y0,H-.12),(x,y1,H-.12)],r,m,res=2)
        for y in(-1,1.2,3.4,5.6): box((.5,.04,.03),(-2.75,y,H-.19),gal,bv=0); tube([(-2.95,y,H-.19),(-2.95,y,H)],.006,gal,res=1)
        lathe([(.2,-7),(.2,-4),(.2,-1),(.2,2),(.2,5),(.2,7)],(2.55,1,H-.28),gal,32,(pi/2,0,0))
        for i in range(9): lathe([(.2,-.02),(.212,-.012),(.212,.012),(.2,.02)],(2.55,-4+i*1.2,H-.28),gal,32,(pi/2,0,0))
        for y in(2.55,5.35):
            box((1.25,.12,.05),(.75,y,H-.13),paint((.6,.6,.55),.4),bv=0); fl.append((.75,y,H-.18,'t')); area((.75,y,H-.21),(1.15,.05),24,(.74,1,.84),(.75,y,0))
            for sx in(-1,1): tube([(.75+sx*.5,y,H-.1),(.75+sx*.5,y,H)],.004,gal,res=1)
        frame(1.55,.579,(-W+.03,3.2,1.86),(pi/2,0,pi/2),paint((.25,.25,.23),.5),gal,.02,.02); spot((-W+1.0,3.0,2.5),16,(1,.9,.72),70,.9,.05,(-W,3.2,1.86))
        # the fridge: right door shut, left door open onto a cold white corridor
        box((.75,.05,2.02),(fx+.375,fy+.36,1.05),steel,bv=0)
        for x in(-.75,0,.75): box((.05,.72,2.02),(fx+x,fy,1.05),steel,bv=0)
        for z in(.06,2.05): box((1.55,.74,.09),(fx,fy,z),steel,bv=0)
        box((.70,.05,1.86),(fx+.375,fy-.37,1.08),steel,bv=.012,seg=1); tube([(fx+.09,fy-.43,.85),(fx+.09,fy-.43,1.35)],.013,gal,res=2)
        d=Matrix.Translation((fx-.75,fy-.37,0))@Matrix.Rotation(-1.85,4,'Z'); o=box((.70,.05,1.86),(0,0,0),steel,bv=.012,seg=1); o.matrix_world=d@Matrix.Translation((.37,0,1.08)); o=box((.62,.012,1.76),(0,0,0),paint((.7,.72,.72),.4),bv=0); o.matrix_world=d@Matrix.Translation((.37,.03,1.08))
        ww=paint((.72,.78,.8),.45,grime=.3); cx=fx-.375
        for sx in(-1,1): box((.03,2.4,2.0),(cx+sx*.42,fy+1.3,1.05),ww,bv=0)
        box((.9,.03,2.0),(cx,fy+2.5,1.05),ww,bv=0); box((.9,2.4,.03),(cx,fy+1.3,2.04),ww,bv=0); box((.9,2.4,.03),(cx,fy+1.3,.09),steel,bv=0)
        for yy in(fy+.5,fy+1.5): fl.append((cx,yy,1.99,'k')); area((cx,yy,1.95),(.5,.1),38,(.62,.9,1),(cx,yy,0))
        for z in(.55,1.0,1.45):
            box((.32,1.9,.02),(cx+.25,fy+1.4,z),steel,bv=0)
            for k in range(7): bottle2((cx+.2,fy+.6+k*.24,z+.01),.28,.036,(.03,.17,.05),paint((.7,.66,.55),.6))
        area((cx,fy-.05,1.1),(.6,1.7),34,(.6,.88,1),(cx-.9,fy-3,.2)); box((1.3,.4,.3),(fx-.1,fy+.05,2.26),card_,bv=0)
        frame(.62,1.033,(W-.12,3.55,1.62),(pi/2,0,-pi/2),paint((.5,.5,.47),.4),gal,.03,.10); area((W-.25,3.55,1.62),(.6,1.0),26,(1,.75,.45),(0,2.6,.6))
        # crates and cartons under the folding table; the table top is live
        for x,y in((-1.12,.42),(1.12,.42),(-1.12,-.42),(1.12,-.42)): crate((x,y,0),R.choice(CRATE),R.uniform(-.08,.08)); crate((x,y,.29),R.choice(CRATE),R.uniform(-.12,.12)); box((.44,.32,.17),(x,y,.665),card_,(0,0,R.uniform(-.1,.1)),0)
        red=paint((.50,.022,.018),.32,coat=.15,grime=.3)
        for x,y in((-.35,1.22),(.45,1.2),(1.2,1.17),(1.98,.35),(1.95,-.42),(-1.95,.5)): rstool(x+R.uniform(-.05,.05),y+R.uniform(-.05,.05),red)
        def banquet(x,y,r,kind):
            cl=paint((.52,.045,.05),.22,coat=.3,grime=.15); h=.74; seg=96; v=[];f=[]
            for i in range(seg):
                a=2*pi*i/seg; w=.022*math.sin(a*14)+.012*math.sin(a*23+1)
                for q,z,k in((.001,h,0),(r*.985,h,0),(r+.002,h-.012,0),(r+.012,h-.12,.6),(r+.02,h-.27+.02*math.sin(a*5),1)): v.append((x+(q+w*k)*math.cos(a),y+(q+w*k)*math.sin(a),z))
            for i in range(seg):
                for j in range(4): k=(i+1)%seg; f.append((i*5+j,i*5+j+1,k*5+j+1,k*5+j))
            obj('cloth',v,f,cl,angle=50); lathe([(.3,0),(.3,.03),(.05,.06),(.05,h-.02)],(x,y,0),gal,24)
            poly([(x+.5*r*math.cos(2*pi*i/40),y+.5*r*math.sin(2*pi*i/40)) for i in range(40)],h+.001,h+.004,felt((.025,.15,.06)),bv=0)
            for i in range(6):
                a=2*pi*i/6+.4
                if kind=='dice': lowchip(R.choice(list(CH)),R.randint(3,12),(x+r*.72*math.cos(a),y+r*.72*math.sin(a),h+.001))
                rstool(x+(r+.32)*math.cos(a),y+(r+.32)*math.sin(a),red)
            if kind=='dice':
                lathe([(.045,0),(.05,.004),(.085,.05),(.095,.075),(.09,.075),(.08,.052),(.045,.012),(0,.01)],(x,y,h),paint((.72,.7,.64),.12,coat=1.0,grime=.05),28)
                for dx_,dy_,r_ in((-.01,0,.3),(.03,.02,1.1),(.005,-.035,.7)): box((.026,)*3,(x+dx_,y+dy_,h+.027),paint((.55,.03,.02),.12,coat=1.0,grime=0),(0,0,r_),0)
            if kind!='dice': return  # the steamers here are live
            for a in(1.0,3.3): bottle2((x+.5*r*math.cos(a),y+.5*r*math.sin(a),h+.004),.29,.034,(.03,.17,.05),paint((.7,.66,.55),.6))
            for a in(2.0,4.3): lathe([(.027,0),(.03,.004),(.032,.07),(.03,.072),(0,.07)],(x+.6*r*math.cos(a),y+.6*r*math.sin(a),h+.004),paint((.5,.27,.03),.1,coat=1.0),14)
        banquet(-1.95,3.55,.78,'dice'); banquet(1.85,4.1,.70,'card')
        en=paint((.03,.17,.10),.22,coat=.8,grime=.25); wh=paint((.85,.82,.72),.3,grime=.1)
        for x in(-.45,.75): lampof(flatshade(.27,.17),(x,.05,1.98),H,en,wh,235,(1,.76,.48),122,fl)
        lampof(flatshade(.24,.16),(-1.95,3.55,1.95),H,en,wh,125,(1,.74,.45),116,fl); lampof(flatshade(.24,.16),(1.85,4.1,1.95),H,en,wh,90,(1,.74,.45),116,fl)
        fan((2.75,1.35,0),-.75); crate((-2.35,-1.3,0),CRATE[0],.2); crate((-2.35,-1.3,.29),CRATE[1],.05,n=13); crate((2.9,.35,0),CRATE[3],.1,n=14); crate((-2.95,1.5,0),CRATE[2],.1); crate((-2.95,1.5,.29),CRATE[0],-.1,n=15); crate((-2.95,2.1,0),CRATE[1],.02,n=15)
        gas=paint((.20,.235,.21),.4,grime=.6); lathe([(.17,0),(.175,.03),(.175,.62),(.15,.72),(.06,.77),(.04,.8),(.04,.86),(0,.86)],(-2.95,.85,0),gas,32); lathe([(.10,.76),(.105,.76),(.105,.92),(.10,.92)],(-2.95,.85,0),paint((.42,.42,.40),.4,grime=.6),24)
        # white board: frame and legs, the writing is live
        frame(1.24,.876,(2.40,2.5,1.62),(pi/2-.03,0,-.42),steel,paint((.7,.7,.66),.3),.025,.02)
        for q in(-.5,.5): tube([(2.41+q*.91,2.53-q*.41,1.1),(2.41+q*.91,2.53-q*.41,0)],.014,gal,res=2)
        spot((1.7,1.3,2.5),34,(1,.9,.72),52,.7,.05,(2.4,2.5,1.6)); crate((-.95,1.14,0),CRATE[2],.1); crate((.80,4.22,0),CRATE[1],.35); crate((.80,4.22,.29),CRATE[0],.22)
    with group('felt'): poly(rrect(2.9,1.52,.03,3),T-.035,T,felt((.025,.15,.06)),bv=0)
    area((0,-4.6,2.4),(3,1.2),34,(1,.86,.66),(0,0,.8)); area((-.3,-3.6,.5),(2.6,.5),17,(1,.8,.58),(-.1,0,.35)); spot((-1.3,y1-1.3,2.5),26,(1,.9,.72),110,.9,.1,(-1.32,y1,1.95)); return fl
EXPOSURE=.4; PANO=(.1,0,1.28)
SURF=dict(wall=dict(size=1024,margin=.004,cull=lambda c,n: abs(c.x)>3.36 and abs(n.x)>.5 or c.z>2.73 or c.y>6.95 or c.y<-5.19 or n.z>.5),tile=dict(size=1024,margin=.004),floor=dict(size=1024,margin=.002),pics=dict(size=512,margin=.02,spp=128))
ATLAS=dict(props=dict(color=4096,light=2048))
