"""D: the alley and the iron door. The door itself moves, so it has its own mesh; the poster with the code is live."""
from kit import *
def build():
    from room_c import crate,rstool,CRATE
    PICS.update(lightbox=(0,0,1,1))  # this room's sheet holds only the sign
    fl=[]; W=2.05; H=4.2; y0,y1=-6.4,1.6; dw,dh=.52,2.12; dx=-.55  # door centre x, half width, height
    pl=ph('shopplaster',size=2.6,val=.62,sat=.10,tint=(.80,.92,.86),tf=.85,rough=1.0,bump=.8,bdist=.012,dirt=0); rust=metal((.20,.10,.06),.65,dirt=.7); gal=metal((.33,.34,.35),.42,dirt=.6); iron=paint((.035,.085,.075),.38,coat=.3,grime=.55,bump=.04); dark=paint((.03,.03,.032),.6)
    with group('floor'): plane('floor',-W-.02,W+.02,y0,y1+.02,0,20,ph('asphalt_02',size=2.4,val=.75,sat=.6,rough=.6,bump=.6,bdist=.01,dirt=0))
    with group('wall'):
        for sx in(-1,1): box((.2,y1-y0,H),(sx*(W+.1),(y0+y1)/2,H/2),pl,bv=0)
        a,b=dx-dw-.05,dx+dw+.05; box((W+a,.2,H),((a-W)/2,y1+.1,H/2),pl,bv=0); box((W-b,.2,H),((W+b)/2,y1+.1,H/2),pl,bv=0); box((b-a,.2,H-dh-.05),(dx,y1+.1,(H+dh+.05)/2),pl,bv=0)
    with group('pics'): pic('lightbox',.62,1.033,(-1.62,1.02,2.42),(pi/2,0,.0))
    with group('door'):  # hinge on the left; a slot at eye height
        sl=(.17,.055,1.47)
        for z0,z1 in((0.02,sl[2]-sl[1]),(sl[2]+sl[1],dh)): box((2*dw,.05,z1-z0),(dx,y1+.03,(z0+z1)/2),iron,bv=0)
        for sx in(-1,1): box((dw-sl[0],.05,2*sl[1]),(dx+sx*(dw+sl[0])/2,y1+.03,sl[2]),iron,bv=0)
        for z in(.16,.86,1.30,1.98): box((2*dw-.04,.016,.09),(dx,y1-.003,z),iron,bv=.004,seg=1)
        for sx in(-1,1): box((.09,.014,dh-.06),(dx+sx*(dw-.05),y1-.001,dh/2),iron,bv=.004,seg=1)
        for z in(.16,.86,1.30,1.98):
            for i in range(9): lathe([(.013,0),(.011,.006),(0,.009)],(dx-dw+.05+i*(2*dw-.1)/8,y1-.011,z),iron,8,(pi/2,0,0))
        lathe([(.035,-.004),(.035,.004),(.012,.012),(.012,.05)],(dx+dw-.10,y1-.01,1.02),rust,16,(pi/2,0,0)); tube([(dx+dw-.10,y1-.06,1.02),(dx+dw-.10,y1-.06,.90)],.011,rust,res=2); box((.30,.012,.07),(dx,y1-.006,.35),rust,bv=0)
        for dx_ in(-.02,.02): box((sl[0]*2+.1,.02,.012),(dx,y1-.002,sl[2]+math.copysign(sl[1]+.012,dx_)),rust,bv=0)
    with group('slot'): box((sl[0]*2+.02,.012,sl[1]*2+.01),(dx,y1+.012,sl[2]),rust,bv=0); box((.05,.03,.02),(dx+.11,y1-.004,sl[2]),gal,bv=.004,seg=1)
    with group('props'):
        for sx in(-1,1): box((.06,.16,dh+.08),(dx+sx*(dw+.05),y1+.02,dh/2+.04),dark,bv=0)
        box((2*dw+.16,.16,.06),(dx,y1+.02,dh+.05),dark,bv=0); box((1.5,.42,.10),(dx,y1-.18,.03),plaster((.2,.2,.18)),bv=.01,seg=1)
        # corrugated awning over the door
        n=60; v=[(dx-.95+1.9*i/n,y1-q,2.62-q*.28+.018*math.sin(i*1.05)) for q in(0,.72) for i in range(n+1)]; obj('awn',v,[(i,i+1,n+2+i,n+1+i) for i in range(n)],paint((.10,.20,.16),.5,grime=.6),smooth=True); obj('awn',[(x,y,z-.004) for x,y,z in v],[(n+1+i,n+2+i,i+1,i) for i in range(n)],rust,smooth=True)
        for sx in(-1,1): tube([(dx+sx*.85,y1,2.25),(dx+sx*.85,y1-.66,2.42)],.012,rust,res=1)
        # caged bulb over the door
        q=(dx,y1-.20,2.33); lathe([(.05,.07),(.055,.03),(.045,.02)],q,gal,20); point(q,30,(1,.66,.34),.035); fl.append((*q,'w'))
        for i in range(6): a=2*pi*i/6; tube([(q[0]+.045*math.cos(a)*k,q[1]+.045*math.sin(a)*k,q[2]+z) for k,z in((1,.03),(1.25,-.02),(.9,-.065),(.1,-.08))],.0025,gal,res=0)
        # behind the door: a short passage with a plastic curtain and warm light
        wm=paint((.30,.12,.07),.7)
        for sx in(-1,1): obj('w',[(dx+sx*.62,y1+.2,0),(dx+sx*.62,y1+2.6,0),(dx+sx*.62,y1+2.6,2.5),(dx+sx*.62,y1+.2,2.5)],[(0,1,2,3) if sx<0 else (3,2,1,0)],wm)
        obj('w',[(dx-.62,y1+2.6,0),(dx+.62,y1+2.6,0),(dx+.62,y1+2.6,2.5),(dx-.62,y1+2.6,2.5)],[(3,2,1,0)],dark); obj('w',[(dx-.62,y1+.2,2.5),(dx+.62,y1+.2,2.5),(dx+.62,y1+2.6,2.5),(dx-.62,y1+2.6,2.5)],[(0,1,2,3)],wm); obj('w',[(dx-.62,y1,.01),(dx+.62,y1,.01),(dx+.62,y1+2.6,.01),(dx-.62,y1+2.6,.01)],[(0,1,2,3)],dark)
        point((dx+.2,y1+1.5,2.1),60,(1,.52,.24),.08); fl.append((dx+.2,y1+1.5,2.2,'r')); box((.5,.45,.42),(dx,y1+.62,.21),paint(CRATE[2],.45,grime=.45),bv=0)
        # poster board to the right of the door: board only, the paper is live
        box((1.13,.03,1.47),(.80,y1-.018,1.50),wood((.10,.06,.03),(.2,.13,.07),rough=.7,coat=0),bv=0)
        g=[(.80,y1,2.62),(.80,y1-.30,2.66),(.80,y1-.42,2.58)]; tube(g,.012,gal,res=2,kind='SMOOTH'); lathe([(.02,.10),(.035,.08),(.05,.05),(.10,0),(.097,0),(.045,.045)],(.80,y1-.44,2.47),paint((.03,.17,.10),.22,coat=.8,grime=.25),24,(.45,0,0)); spot((.80,y1-.46,2.49),62,(1,.84,.62),104,.7,.05,(.80,y1,1.45)); fl.append((.80,y1-.452,2.485,'s'))
        # light box sign on a bracket
        box((.68,.16,1.10),(-1.62,1.11,2.42),paint((.45,.45,.42),.4,grime=.4),bv=0); area((-1.62,.98,2.42),(.6,1.0),34,(1,.76,.46),(-1.2,-2.2,.8)); tube([(-1.62,1.19,2.8),(-1.62,y1,2.8)],.02,gal,res=1)
        # pipes, meters, an outdoor unit, a warm kitchen window, ducts
        for x,r in((-1.98,.045),(1.62,.035),(1.74,.025)): tube([(x,y1-.06,0),(x,y1-.06,H)],r,gal if x>0 else rust,res=2)
        for z in(.6,1.9,3.2): box((.22,.03,.03),(1.68,y1-.03,z),gal,bv=0)
        for i in range(3): box((.20,.12,.28),(W-.06,.55-i*.30,1.62),paint((.42,.43,.40),.4,grime=.5),bv=.01,seg=1); lathe([(.07,0),(.07,.02),(0,.025)],(W-.12,.55-i*.30,1.66),paint((.7,.72,.7),.1,coat=1.0),20,(0,-pi/2,0))
        tube([(W-.05,.55,1.78),(W-.05,.55,H)],.018,gal,res=1); tube([(W-.05,-.05,1.78),(W-.05,-.05,2.6),(W-.05,-.6,2.9),(W-.05,-.6,H)],.014,gal,res=1)
        def unit(x,y,z,s):
            w=paint((.52,.52,.47),.45,grime=.6); box((.32,.86,.62),(x-s*.16,y,z),w,bv=.015,seg=1); X=x-s*.325
            for r in(.06,.13,.20,.25): lathe([(r-.004,0),(r,.006),(r+.004,0)],(X,y-.12,z),dark,28,(0,-s*pi/2,0))
            lathe([(.0,.002),(.255,.002)],(X,y-.12,z),paint((.05,.05,.05),.5),28,(0,-s*pi/2,0)); box((.36,.04,.03),(x-s*.18,y-.3,z-.33),rust,bv=0); box((.36,.04,.03),(x-s*.18,y+.3,z-.33),rust,bv=0)
        unit(W,-1.35,2.35,1); unit(-W,-.95,2.75,-1); unit(-W,-2.1,2.75,-1)
        wy=-.35; box((.05,1.05,.80),(-W+.01,wy,1.72),paint((.7,.42,.16),.6),bv=0); area((-W+.08,wy,1.72),(.95,.7),30,(1,.66,.32),(0,wy-.3,.4)); fl.append((-W+.045,wy,1.72,'o'))
        for i in range(7): tube([(-W+.09,wy-.48+i*.16,1.30),(-W+.09,wy-.48+i*.16,2.14)],.009,rust,res=1)
        for z in(1.32,1.72,2.12): tube([(-W+.09,wy-.52,z),(-W+.09,wy+.52,z)],.009,rust,res=1)
        lathe([(.15,-3.4),(.15,-1),(.15,1.2)],(-1.72,-1.0,3.45),gal,28,(pi/2,0,0))
        for i in range(5): lathe([(.15,-.02),(.162,-.012),(.162,.012),(.15,.02)],(-1.72,-3.6+i*1.1,3.45),gal,28,(pi/2,0,0))
        tube([(-W,-2.4,3.7),(-.2,-1.9,3.35),(W,-1.2,3.75)],.007,dark,kind='SMOOTH',res=1); tube([(-W,-1.6,3.95),(.3,-.6,3.6),(W,.2,3.9)],.006,dark,kind='SMOOTH',res=1)
        # things people leave outside
        crate((1.62,.95,0),CRATE[1],.12); crate((1.62,.95,.29),CRATE[0],-.06,n=14); crate((1.55,.42,0),CRATE[3],.3,n=11); red=paint((.50,.022,.018),.32,coat=.15,grime=.3); rstool(-1.42,.82,red); rstool(-1.42,.82,red,h=.55); rstool(-1.62,-.1,red)
        gas=paint((.20,.235,.21),.4,grime=.6)
        for x,y in((-1.80,1.32),):
            lathe([(.17,0),(.175,.03),(.175,.62),(.15,.72),(.06,.77),(.04,.8),(.04,.86),(0,.86)],(x,y,0),gas,28); lathe([(.10,.76),(.105,.76),(.105,.92),(.10,.92)],(x,y,0),paint((.42,.42,.40),.4,grime=.6),20)
        bn=paint((.04,.12,.08),.5,grime=.5); box((.52,.50,.82),(1.70,-.62,.47),bn,bv=.02,seg=1); box((.58,.56,.06),(1.70,-.62,.91),bn,(.05,0,0),.015,seg=1)
        box((.42,.30,.26),(-1.68,-1.35,.13),paint((.36,.25,.14),.9),(0,0,.2),0); box((.36,.30,.22),(-1.66,-1.33,.37),paint((.40,.28,.16),.9),(0,0,-.1),0)
    area((0,-6.0,3.6),(3,1.2),40,(.42,.55,.85),(0,0,.6)); area((0,-3.0,4.3),(2.4,3.5),22,(.35,.48,.80),(0,-1,0)); area((.4,-5.2,1.2),(2.0,.8),16,(1,.62,.36),(0,1,.9))
    return fl
EXPOSURE=.5; PANO=(.1,-1.6,1.4); SKY=(.006,.009,.018)
SURF=dict(wall=dict(size=1024,margin=.004,cull=lambda c,n: abs(c.x)>2.06 and abs(n.x)>.5 or c.y>1.75 or c.y<-6.39 or abs(n.z)>.5),floor=dict(size=1024,margin=.002),pics=dict(size=64,margin=.02,spp=64))
ATLAS=dict(props=dict(color=2048,light=1024,margin=.0012),door=dict(color=1024,light=512,margin=.004,spp=96),slot=dict(color=256,light=128,margin=.01))
