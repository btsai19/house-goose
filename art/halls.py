import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','build'))
from lib import *
import lib
T=.80 # felt height
def T_(slug,fallback,**k): return ph(slug,**k) if has(slug) else fallback()
def dice(loc,s=.03,faces=(1,2,3)):
    x,y,z=loc
    for i,(dx,dy,r) in enumerate(((0,0,.3),(.05,.02,1.1),(.015,-.05,.7))):
        box((s,s,s),(x+dx,y+dy,z+s/2),paint((.55,.03,.02),.12,coat=1.0,grime=0),(0,0,r),.005)
        for px,py in ((-.008,-.008),(.008,.008),(0,0)): 
            c,sn=math.cos(r),math.sin(r); lathe([(0,0),(.003,0),(.003,-.001)],(x+dx+px*c-py*sn,y+dy+px*sn+py*c,z+s+.0006),paint((.9,.87,.8),.3,grime=0),10)
def hero(style,feltm,railm,woodm,trim,lay,wtex,legs='turned',wheelw=None):
    W,H=2.86,1.5
    poly(rrect(W,H,.30,12),T-.05,T,felt(feltm,lay),uvbox=(.37-.88,-.02-.49,.37+.88,-.02+.49),bv=0)
    ring(rrect(W-.02,H-.02,.29,12),pad(.13,.085,8,T+.005),railm)
    ring(rrect(W+.0,H+.0,.30,12),[(0,T-.05),(.075,T-.05),(.075,T-.075),(.05,T-.09),(.05,T-.22),(.065,T-.235),(.05,T-.26),(-.02,T-.26),(-.02,T-.05)],woodm)
    ring(rrect(W-.02,H-.02,.29,12),[(-.012,T),(-.012,T+.004),(.0,T+.006),(.004,T)],trim)
    if legs=='turned':
        for sx in(-1,1):
            for sy in(-1,1): lathe([(.0,.0),(.075,0),(.08,.03),(.055,.07),(.045,.12),(.07,.19),(.085,.27),(.07,.36),(.05,.40),(.062,.42),(.062,.44),(.05,.46),(.075,.5),(.08,.56)],(sx*1.12,sy*.48,0),woodm,40)
        box((2.2,.09,.07),(0,0,.16),woodm); 
    wheel((-.92,.03,T+.062),.45,wtex,wheelw or woodm,trim)
def bets(seed=3,cols=None):
    lib.R.seed(seed); cols=cols or list(CH); z=T+.001
    x0=.37-.88+1.76*(330/3400); cw=1.76*220/3400; y1=-.02+.49-.98*(130/1900); rh=.98*330/1900
    def cell(n): c=(n-1)//3; r=2-(n-1)%3; return x0+(c+.5)*cw,y1-(r+.5)*rh
    for n,c,k in((17,'red',11),(17,'mustard',6),(14,'cream',3),(26,'teal',7),(35,'pink',5),(2,'mustard',4),(10,'red',5),(22,'olive',6),(8,'teal',5),(23,'cream',4),(32,'navy',6),(5,'pink',2),(36,'red',2),(11,'olive',3),(20,'teal',2),(27,'black',4),(29,'mustard',2)):
        x,y=cell(n); stack(c,k,(x+R.uniform(-.025,.025),y+R.uniform(-.04,.04),z),lean=.0004)
    yb=y1-3*rh-.98*385/1900
    for i,c,k in((2,'red',9),(2,'cream',6),(2,'navy',4),(3,'teal',8),(3,'mustard',5),(1,'pink',5),(0,'olive',6),(5,'black',7),(4,'mustard',4)):
        stack(c,k,(x0+(i+.5)*2*cw+R.uniform(-.075,.075),yb+R.uniform(-.03,.03),z),lean=.0005)
    # everyone's own bank near the rail
    for x,y,cs in((-.35,.60,('red','red','mustard')),(.25,.62,('teal','cream')),(.85,.62,('navy','navy','black')),(1.28,.35,('mustard','olive')),(1.30,-.25,('pink','cream','pink')),(.95,-.62,('red','teal')),(.1,-.62,('cream','black','mustard')),(-.42,-.60,('olive',))):
        for i,c in enumerate(cs): stack(c,R.randint(8,20),(x+i*.066 if abs(x)<1.2 else x,y+(i*.058 if abs(x)>1.2 else R.uniform(-.008,.008)),z),lean=.0006)
        scatter(list(cs),3,(x+.02,y-(.07 if y>0 else -.07),z),.02)
def halftable(loc,rz,fe,rail,wd,trim,r=.95,h=.86,cards=True):
    M=Matrix.Translation(loc)@Matrix.Rotation(rz,4,'Z'); before=set(bpy.data.objects)
    o=[(r*math.cos(a),r*.86*math.sin(a)) for a in[pi+pi*i/24 for i in range(25)]]
    poly(o,h-.05,h,felt(fe),bv=0); ring(o,pad(.12,.08,8,h+.003),rail); ring([(x*.96,y*.96) for x,y in o],[(0,h-.05),(.05,h-.05),(.05,h-.2),(-.02,h-.2)],wd)
    lathe([(0,0),(.3,0),(.31,.03),(.12,.09),(.075,.2),(.10,.45),(.08,.6),(.2,h-.05),(0,h-.05)],(0,-.32,0),wd,48)
    if cards:
        for i,(a,c1,c2) in enumerate(((-2.5,'c7d','cQc'),(-1.95,'c9h','cAs'),(-1.4,'cKh','c7d'),(-.75,'cQc','c9h'))):
            x,y=.62*r*math.cos(a),.56*r*math.sin(a); card(c1,(x,y,h+.001),a+pi/2); card(c2,(x+.024,y+.03,h+.0022),a+pi/2+.06); stack(['red','teal','mustard','navy'][i],R.randint(3,9),(x*1.28,y*1.28,h+.001))
        card('cAs',(-.05,-.14,h+.001),0); card('back',(.04,-.14,h+.001),0); box((.1,.18,.09),(.52,-.1,h+.045),paint((.02,.02,.02),.2,coat=.6))
        box((.5,.09,.025),(-.2,-.05,h+.012),trim,bv=.004)
        for i,c in enumerate(CH): stack(c,9,(-.42+i*.06,-.05,h+.022))
    for ob in set(bpy.data.objects)-before: ob.matrix_world=M@ob.matrix_basis
def roundtable(loc,r,fe,rail,wd,h=.78,kind='dice'):
    x,y,_=loc; o=[(r*math.cos(2*pi*i/64),r*math.sin(2*pi*i/64)) for i in range(64)]
    poly(o,h-.05,h,felt(fe),loc=(x,y,0),bv=0); ring(o,pad(.11,.08,8,h+.003),rail,loc=(x,y,0)); ring(o,[(0,h-.05),(.04,h-.05),(.04,h-.16),(-.02,h-.16)],wd,loc=(x,y,0))
    lathe([(0,0),(.32,0),(.33,.03),(.12,.1),(.08,.2),(.11,.42),(.08,.58),(.2,h-.05),(0,h-.05)],(x,y,0),wd,48)
    if kind=='dice':
        dice((x-.05,y-.12,h)); lathe([(0,.11),(.05,.11),(.056,.10),(.066,.01),(.07,0),(.062,0),(.05,.1),(0,.1)],(x+.22,y+.05,h),leather((.12,.04,.02)),40)
    else:
        for i,c in enumerate(('cAs','cKh','c7d','back','back')): card(c,(x-.18+i*.09,y,h+.001))
        scatter(list(CH),22,(x,y+.2,h+.002),.07)
    for i in range(6): a=2*pi*i/6+.4; stack(R.choice(list(CH)),R.randint(3,12),(x+r*.72*math.cos(a),y+r*.72*math.sin(a),h+.001)); stack(R.choice(list(CH)),R.randint(2,7),(x+r*.72*math.cos(a)+.06,y+r*.72*math.sin(a),h+.001))
def candle(loc,h=.12):
    x,y,z=loc; w=N('wax'); w.P(Base_Color=(.75,.62,.4),Roughness=.5,Subsurface_Weight=.4,Subsurface_Scale=.03); lathe([(0,0),(.05,0),(.055,.006),(.03,.012),(.022,.016),(.021,h),(.017,h+.002),(0,h-.005)],loc,w.m,24)
    lathe([(0,0),(.006,.008),(.0085,.02),(.006,.036),(0,.055)],(x,y,z+h),emis((1,.5,.13),60),16); point((x,y,z+h+.04),2.6,(1,.52,.18),.02)
CAM=((.95,-3.0,2.02),(.13,.75,.84),23.5)
def seats(st):
    for x,y in((-.35,1.22),(.28,1.2),(.95,1.17),(1.98,.35),(1.95,-.42),(-1.92,.5)): st((x+R.uniform(-.05,.05),y+R.uniform(-.05,.05),0))
# =============== A  old cellar ===============
def hallA():
    BR=T_('brick_wall',lambda:brick()); FL=T_('floor',lambda:flag())
    bk=lambda uv=False: ph('cellarbrick',size=2.6,val=.85,sat=.85,bump=1.0,bdist=.035,dirt=.5,proj='FLAT' if uv else 'BOX') if has('cellarbrick') else brick(uv=uv)
    fl=ph('cellarfloor',size=2.9,val=.36,sat=.8,rough=.5,bump=.8,bdist=.012,dirt=.55) if has('cellarfloor') else flag()
    oak=ph('oak',size=1.3,val=.95,rough=.62,coat=.25,bump=.35,bdist=.004,dirt=.4) if has('oak') else wood((.06,.027,.012),(.17,.08,.036),wear=.3)
    cask=wood((.10,.045,.02),(.24,.125,.058),axis=2,rough=.6,coat=.05); iron=metal((.12,.11,.10),.5,dirt=.6); br=metal((.62,.38,.13),.24)
    W=3.7; y0,y1=-5.2,9.0; S=1.95; RI=1.75
    box((2*W+3,y1-y0,.1),(0,(y0+y1)/2,-.05),fl,bv=0)
    # vault + ribs, uv along the arc in metres
    def arch(w,sp,ri,n=40): return [(w*math.cos(pi*i/n),sp+ri*math.sin(pi*i/n)) for i in range(n+1)]
    def shell(p,ya,yb,mat,flip=False):
        v=[];uv=[];d=0
        for i,(x,z) in enumerate(p):
            if i: d+=math.dist(p[i],p[i-1])
            v+=[(x,ya,z),(x,yb,z)]; uv+=[(ya,d),(yb,d)]
        obj('shell',v,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(p)-1)],mat,uvs=uv,smooth=True)
    shell(arch(W,S,RI),y0,y1,bk(True))
    ribs=[-2.2,1.1,4.4,7.7]
    for y in ribs:
        a=arch(W+.02,S,RI+.02); b=arch(W-.17,S,RI-.17); shell(b,y-.23,y+.23,bk(True))
        for yy in(y-.23,y+.23):
            v=[(x,yy,z) for x,z in a]+[(x,yy,z) for x,z in b]; n=len(a); obj('rib',v,[(i,i+1,n+i+1,n+i) for i in range(n-1)],bk())
        for sx in(-1,1): box((.34,.62,S-.12),(sx*(W-.02),y,(S-.12)/2),bk(),bv=.012); box((.44,.72,.12),(sx*(W-.04),y,S-.06),ph('stone',size=1.2,val=.6) if has('stone') else plaster((.23,.2,.165)),bv=.02)
    nich=[-.55,2.75,6.05]
    for sx in(-1,1):
        w=box((1.3,y1-y0,S),(sx*(W+.65),(y0+y1)/2,S/2),bk(),bv=0)
        for y in nich+[-3.8]:
            o=[(-1.05,-.1),(1.05,-.1)]+[(1.05*math.cos(pi*i/20),.85+.9*math.sin(pi*i/20)) for i in range(21)]
            c=poly(o,-.75,.75,None,loc=(sx*(W+.35),y,0),rot=(pi/2,0,pi/2),bv=0); c.hide_render=True; c.hide_viewport=False
            m=w.modifiers.new('b','BOOLEAN'); m.object=c; m.operation='DIFFERENCE'; m.solver='EXACT'
        for y in nich:  # stacked casks, faces to the room
            if sx==-1 and y==nich[0]: continue
            for i,(dy,z) in enumerate(((-.42,.36),(.42,.36),(0,1.03))): barrel((sx*(W+.45),y+dy,z+.02),.355,.9,(0,pi/2,0),cask,iron)
    bw=box((2*W+3,.4,5),(0,y1+.1,2),bk(),bv=0); cc=lathe([(0,-3),(1.12,-3),(1.12,3),(0,3)],(1.05,y1,1.28),None,48,(pi/2,0,0)); cc.hide_render=True; m=bw.modifiers.new('b','BOOLEAN'); m.object=cc; m.operation='DIFFERENCE'; m.solver='EXACT'
    # wine bottles on shelves, near-left niche
    for z in(.35,.78,1.2):
        box((.42,2.0,.035),(-(W+.42),nich[0],z),oak)
        for i in range(17):
            if R.random()<.85: bottle((-(W+.3)+R.uniform(-.05,.03),nich[0]-.88+i*.11,z+.018),R.uniform(.24,.34),.036,glass(R.choice([(.12,.3,.1),(.35,.13,.03),(.06,.16,.08),(.5,.32,.1)]),.08),paint((.55,.47,.33),.7) if R.random()<.6 else None)
    point((-(W+.75),nich[0],1.55),9,(1,.55,.22),.12)
    # secret door: a giant cask whose lid swings open
    c=(1.05,y1-.75,1.28); rr=1.22
    lathe([(rr*.90,-.62),(rr*.96,-.62),(rr,0),(rr*.97,.62),(rr*.92,.62),(rr*.92,-.6)],c,cask,72,(pi/2,0,0)); 
    for t in(-.5,-.15,.2): lathe([(rr*.985,t-.04),(rr*1.012,t-.04),(rr*1.012,t+.04),(rr*.985,t+.04)],c,iron,72,(pi/2,0,0))
    lathe([(rr*.9,-4.6),(rr*.9,.6)],(c[0],c[1],c[2]),brick(uv=False,c1=(.3,.13,.08),c2=(.2,.09,.06)),72,(pi/2,0,0)); lathe([(0,-4.6),(rr*.9,-4.6)],(c[0],c[1],c[2]),brick(),72,(pi/2,0,0))
    box((2.2,4.8,.06),(c[0],c[1]+2.3,c[2]-.86),oak,bv=0)
    for i in range(3): point((c[0]+(-.55 if i%2 else .6),c[1]+.75+i*1.35,c[2]+.45),20+i*9,(.18,1,.55),.07); lathe([(0,-.05),(.04,-.03),(.05,0),(.04,.03),(0,.05)],(c[0]+(-.55 if i%2 else .6),c[1]+.75+i*1.35,c[2]+.45),emis((.25,1,.6),5),28)
    goose((c[0]+.12,c[1]+1.7,c[2]-.83),-pi/2-.3,.95,(.3,.02,.02),True)
    area((c[0],c[1]-.1,c[2]),(1.2,1.2),26,(.2,1,.58),(c[0]-.4,c[1]-3,.2))
    hx=c[0]-rr*.88; ang=-2.15
    d=lathe([(0,.03),(rr*.88,.03),(rr*.88,-.03),(0,-.03)],(0,0,0),wood((.10,.045,.02),(.24,.125,.058),axis=1,rough=.6,coat=.05),72)
    d.matrix_world=Matrix.Translation((hx,c[1]-.62,c[2]))@Matrix.Rotation(ang,4,'Z')@Matrix.Translation((rr*.88,0,0))@Matrix.Rotation(pi/2,4,'X')
    # tables
    grn=(.045,.095,.04); rl=leather((.09,.035,.018))
    hero('A',grn,rl,oak,br,'layA','wheelA'); bets(3)
    halftable((-2.15,3.7,0),.35,grn,rl,oak,br); roundtable((2.1,4.0,0),.72,(.13,.03,.022),rl,oak); roundtable((-.45,6.3,0),.8,grn,rl,oak,kind='poker')
    st=lambda p:stool(p,.68,.18,leather((.12,.04,.018)),oak); seats(st)
    for p in((-2.9,2.75,0),(-2.05,2.45,0),(-1.35,2.95,0),(1.2,3.5,0),(1.95,2.95,0),(1.5,4.8,0),(-1.4,5.8,0),(.4,5.6,0),(-.6,5.2,0)): st(p)
    for l,e in(((-.45,.05,2.02),165),((.75,.05,2.02),165)): cone_lamp(l,3.6,.23,.2,br,paint((.78,.7,.55),.45),e*1.5,(1,.77,.52),124)
    for l,e in(((-2.15,3.35,2.05),130),((2.1,4.0,2.0),110),((-.45,6.3,2.0),120)): cone_lamp(l,3.5,.21,.18,br,paint((.78,.7,.55),.45),e*1.1,(1,.74,.47),112)
    # foreground cask with candle, board, goose
    barrel((-2.28,-1.25,.46),.33,.92,(0,0,0),cask,iron); candle((-2.33,-1.2,.905),.13); candle((-2.17,-1.32,.905),.07); bottle((-2.42,-1.36,.905),.3,.038,glass((.1,.25,.08),.06),paint((.55,.47,.33),.7)); tumbler((-2.12,-1.12,.905))
    barrel((3.05,1.15,.46),.33,.92,(0,0,0),cask,iron); candle((3.0,1.1,.905),.1)
    box((.98,.05,1.36),(2.55,2.35,1.46),oak,(-.10,0,-.5)); quad(.86,1.19,(2.533,2.318,1.465),(pi/2-.10,0,-.5),slate('chalk')); 
    for dx in(-.42,.42): box((.05,.05,1.5),(2.57+dx*.88,2.40-dx*.48,.72),oak,(-.10,0,-.42))
    spot((1.95,1.2,2.75),70,(1,.8,.56),46,.7,.05,(2.55,2.33,1.5))
    tumbler((1.22,.58,T+.002)); tumbler((-.28,-.58,T+.002),(.55,.2,.03)); tumbler((.62,.64,T+.002),(.4,.1,.02))
    box((.5,.45,.42),(-.95,1.14,.21),oak); goose((-.93,1.12,.42),-pi/2+.18,1.0,(.30,.02,.02),True)
    for y,sx in((1.1,-1),(4.4,1),(4.4,-1)): candle((sx*(W-.32),y,S-.02),.1)
    smoke((2*W+2,y1-y0-.2,4),(0,(y0+y1)/2,2.0),.0095,(1,.95,.88))
    for y,sx in((1.1,-1),(4.4,1),(4.4,-1),(7.7,-1)): point((sx*(W-.75),y-.35,1.75),16,(1,.62,.28),.08)
    for sx,y in((-1,2.75),(1,6.05),(1,2.75)): spot((sx*(W-1.0),y-.5,2.5),34,(1,.7,.4),100,.9,.08,(sx*(W+.3),y,.7))
    area((0,-4.6,2.6),(3,1.5),46,(1,.78,.56),(0,0,.8))
    camera(*CAM,fstop=5.6,focus=3.6)
# =============== B  private club ===============
def hallB():
    dx0=.95
    wn=lambda ax: ph('walnut',size=1.6,val=.5,rough=.75,coat=.35,bump=.25,bdist=.004,tint=(1,.66,.46),tf=.7,rot=(0,pi/2,0) if ax==2 else (0,0,0)) if has('walnut') else wood((.085,.034,.016),(.235,.10,.047),axis=ax,rough=.34,coat=.4)
    W0,WZ=wn(0),wn(2); br=metal((.66,.43,.16),.18,dirt=.25); W=3.9;H=3.35;y0,y1=-5.2,8.4
    box((2*W,y1-y0,.1),(0,(y0+y1)/2,-.05),ph('clubfloor',size=1.75,val=.95,sat=.6,rough=.42,coat=.3,bump=.25,bdist=.004,rot=(0,0,pi/4)) if has('clubfloor') else checker(),bv=0)
    rug=N('rug'); uvv=rug.mapv(rug.obj(),(1/4.7,1/3.2,1),loc=(.5,.5,0)); f=rug.noise(rug.obj(),300,2); g=rug.noise(rug.obj(),1.6,7,.65); c,_=rug.img(HERE+'/tex/rug.png',uvv)
    c=rug.mix(.55,c,rug.ramp(f,[(.3,.35),(.7,1.1)]),'MULTIPLY'); c=rug.mix(1.0,c,rug.ramp(g,[(.3,.55),(.65,1.0)]),'MULTIPLY'); rug.P(Base_Color=c,Roughness=.95,Sheen_Weight=.4,Normal=rug.bump(f,.5,.004))
    box((4.7,3.2,.016),(.05,.1,.008),rug.m,bv=.004); 
    for s_ in((4.76,3.26),): ring(rrect(4.7,3.2,.02,2),[(-.14,.017),(-.10,.0185),(-.10,.017)],cloth((.35,.24,.11)),loc=(.05,.1,0))
    # ceiling coffers
    box((2*W,y1-y0,.1),(0,(y0+y1)/2,H+.05),W0,bv=0)
    for i in range(7): box((.16,y1-y0,.2),(-W+.3+i*1.2,(y0+y1)/2,H-.1),wn(1) if has('walnut') else wood((.085,.034,.016),(.235,.10,.047),axis=1,rough=.34,coat=.4),bv=.02)
    y=y0+.6
    while y<y1: box((2*W,.16,.2),(0,y,H-.102),W0,bv=.02); y+=1.2
    # panelled walls
    W0Y=wn(1)
    def panel(cx,cy,cz,w,h,face):  # raised field inside a thin moulding
        sg=1 if face=='l' else -1; m=WZ
        box((.05,w-.26,h-.26),(cx+sg*.0,cy,cz),m,bv=.022,seg=3)
        for dz in(-1,1): box((.05,w-.06,.035),(cx,cy,cz+dz*(h/2-.045)),W0Y,bv=.012,seg=3)
        for dy in(-1,1): box((.05,.035,h-.06),(cx,cy+dy*(w/2-.045),cz),WZ,bv=.012,seg=3)
    for sx,fc in((-1,'l'),(1,'r')):
        box((.2,y1-y0,H),(sx*(W+.1),(y0+y1)/2,H/2),WZ,bv=0); x=sx*W
        for zc,d,h in((.10,.05,.2),(1.0,.05,.07),(2.62,.06,.08),(3.08,.16,.09),(3.0,.10,.08)): box((d*2,y1-y0,h),(x,(y0+y1)/2,zc),W0 if False else wn(1) if has('walnut') else wood((.085,.034,.016),(.235,.10,.047),axis=1,rough=.34,coat=.4),bv=.014)
        yy=y0+.6
        while yy<y1:
            panel(x-sx*.001,yy+.02,.60,1.0,.62,fc); panel(x-sx*.001,yy+.02,1.82,1.0,1.42,fc); 
            box((.07,.13,2.6),(x-sx*.02,yy+.62,1.3),WZ,bv=.01); yy+=1.24
    box((W+dx0-.75,.2,H),((-W+dx0-.75)/2,y1+.1,H/2),WZ,bv=0); box((W-dx0-.55,.2,H),((W+dx0+.55)/2,y1+.1,H/2),WZ,bv=0); box((1.4,.2,H-2.78),(dx0-.1,y1+.1,(H+2.78)/2),WZ,bv=0)
    # bookcases on the back wall, one is ajar
    def bookcase(M,w=1.35,h=2.75,seed=1):
        b4=set(bpy.data.objects); rr=random.Random(seed); d=.34
        for sx in(-1,1): box((.05,d,h),(sx*(w/2-.025),0,h/2),WZ,bv=.006)
        box((w,.03,h),(0,d/2-.015,h/2),WZ,bv=0); box((w+.06,d+.05,.09),(0,-.01,h+.02),W0,bv=.02); box((w,d,.12),(0,0,.06),W0)
        cols=[(.11,.02,.018),(.03,.055,.04),(.035,.04,.08),(.13,.075,.03),(.05,.03,.02),(.17,.12,.06),(.02,.02,.025)]
        for k in range(6):
            z=.13+k*.43; box((w-.1,d-.04,.03),(0,0,z),W0,bv=.004); x=-w/2+.06
            while x<w/2-.1:
                t=rr.uniform(.022,.055); hh=rr.uniform(.24,.35)
                if rr.random()<.06: x+=rr.uniform(.05,.14); continue
                c=rr.choice(cols); box((t*.96,.2,hh),(x+t/2,-.02+rr.uniform(-.012,.012),z+.015+hh/2),leather(c,.5),(0,rr.uniform(-.03,.03),0),.004,seg=1)
                if rr.random()<.7: 
                    for zz in(.25,.72): box((t*.98,.2,.006),(x+t/2,-.0225,z+.015+hh*zz),br,bv=0)
                x+=t
        for o in set(bpy.data.objects)-b4: o.matrix_world=M@o.matrix_basis
    yb=y1-.2
    for i,(x,w_) in enumerate(((-2.95,1.35),(-1.57,1.35),(-.36,.96),(2.45,1.35))): bookcase(Matrix.Translation((x,yb,0)),w=w_,seed=i)
    dx=.95; dk=cloth((.30,.02,.022),.6)
    for sx in(-1,1): box((.06,3.2,2.8),(dx-.1+sx*.73,y1+1.6,1.4),dk,bv=0)
    box((1.4,.06,2.8),(dx-.1,y1+3.2,1.4),dk,bv=0); box((1.5,3.2,.05),(dx-.1,y1+1.6,2.75),dk,bv=0); box((1.4,3.2,.05),(dx-.1,y1+1.6,.02),checker(),bv=0)
    for i in range(2): cone_lamp((dx-.1,y1+.7+i*1.4,2.2),2.72,.13,.13,br,paint((.8,.2,.12),.4),42,(1,.26,.13),150)
    frame(.5,.66,(dx-.1,y1+3.15,1.5),(pi/2,0,0),metal((.5,.32,.12),.38,dirt=.5),picture(f'{HERE}/tex/port0.png',.45),.07,.05); spot((dx-.1,y1+2.4,2.4),30,(1,.6,.4),60,.8,.05,(dx-.1,y1+3.15,1.5))
    area((dx-.1,y1-.05,1.4),(1.0,2.2),16,(1,.25,.12),(dx-.9,y1-4,.1))
    bookcase(Matrix.Translation((dx+.62,yb-.12,0))@Matrix.Rotation(-1.02,4,'Z')@Matrix.Translation((-.68,0,0)),seed=9)
    # portraits of the past bosses
    for i,(x,yy,z,fc) in enumerate(((-W+.03,1.62,1.86,'l'),(-W+.03,2.86,1.86,'l'),(-W+.03,4.10,1.86,'l'),(-W+.03,5.34,1.86,'l'),(W-.03,4.10,1.86,'r'),(W-.03,5.34,1.86,'r'))):
        pth=f'{HERE}/tex/port{i%4}.png'; sx=-1 if fc=='l' else 1
        frame(.62,.82,(x,yy,z),(pi/2,0,pi/2 if fc=='l' else -pi/2),metal((.5,.32,.12),.38,dirt=.5),picture(pth,.5,coat=.15) if os.path.exists(pth) else paint((.05,.05,.04)),.085,.05)
        tube([(x,yy,z+.55),(x-sx*.02,yy,z+.62),(x-sx*.17,yy,z+.62)],.007,br); lathe([(.02,-.17),(.026,-.17),(.026,.17),(.02,.17)],(x-sx*.18,yy,z+.61),br,20,(pi/2,0,0)); spot((x-sx*.30,yy,z+.62),24,(1,.78,.52),105,.9,.05,(x,yy,z-.12))
    # honour board
    frame(.90,1.246,(2.6,2.4,1.58),(pi/2-.05,0,-.52),W0,picture('honour',.22,under=(.012,.011,.011),coat=.8,grime=.1,metallic=.85),.07,.05); spot((1.95,1.2,2.8),70,(1,.82,.58),44,.7,.05,(2.6,2.4,1.55))
    for q in(-.45,.45): box((.05,.05,1.0),(2.62+q*.87,2.44-q*.5,.5),W0)
    # tables: peacock felt, oxblood leather
    pk=(.012,.075,.082); rl=leather((.13,.018,.018),.3)
    hero('B',pk,rl,W0,br,'layB','wheelA'); bets(3)
    halftable((-2.2,3.7,0),.35,pk,rl,W0,br); roundtable((2.05,4.6,0),.72,(.12,.016,.022),rl,W0); roundtable((-.55,6.0,0),.8,pk,rl,W0,kind='poker')
    def chair(p,a=None):
        x,yy,_=p; a=a if a is not None else math.atan2(-yy,-x); M=Matrix.Translation(p)@Matrix.Rotation(a-pi/2,4,'Z'); b4=set(bpy.data.objects)
        poly(rrect(.46,.44,.09,6),.56,.655,rl,bv=.03); 
        bk_=[(.26*math.cos(t),.24*math.sin(t)) for t in[pi+.12+(pi-.24)*i/18 for i in range(19)]]; v=[];f=[]; n=len(bk_)
        for off,z in((0,.62),(.045,.62),(.06,.85),(.055,1.0),(.03,1.03),(.0,1.0),(-.01,.85)):
            for (px,py) in bk_: l=math.hypot(px,py); v.append((px*(1+off/l),py*(1+off/l),z))
        m=7
        for j in range(m):
            for i in range(n-1): jj=(j+1)%m; f.append((j*n+i,j*n+i+1,jj*n+i+1,jj*n+i))
        obj('back',v,f,rl,angle=60)
        for sx in(-1,1):
            for sy in(-1,1): tube([(sx*.17,sy*.16,.57),(sx*.21,sy*.2,0)],.017,W0)
        tube([(-.19,-.18,.2),(.19,-.18,.2)],.01,br); tube([(-.19,.18,.2),(.19,.18,.2)],.01,br)
        for o in set(bpy.data.objects)-b4: o.matrix_world=M@o.matrix_basis
    seats(lambda p:chair(p,math.atan2(-p[1],-p[0]*.25) if abs(p[0])<1.5 else math.atan2(-p[1]*.2,-p[0])))
    for p,c in(((-2.95,2.75,0),(-2.2,3.7)),((-2.1,2.45,0),(-2.2,3.7)),((-1.4,3.0,0),(-2.2,3.7)),((1.15,4.1,0),(2,4.6)),((2.2,3.5,0),(2,4.6)),((-1.5,5.4,0),(-.55,6)),((.35,5.3,0),(-.55,6)),((-.6,4.85,0),(-.55,6))): chair(p,math.atan2(c[1]-p[1],c[0]-p[0]))
    # billiard lamp: brass bar, three green glass shades
    gs=N('shade'); gs.P(Base_Color=(.012,.10,.055),Roughness=.12,Coat_Weight=.8,Emission_Color=(.012,.16,.07),Emission_Strength=.16)
    tube([(-.95,.05,2.42),(1.15,.05,2.42)],.017,br)
    for x in(-.6,.8): tube([(x,.05,2.42),(x,.05,H)],.009,br)
    for x in(-.85,.1,1.05): lathe([(0,-.03),(.02,-.026),(.028,0),(.02,.026),(0,.03)],(x,.05,2.42),br,24); cone_lamp((x,.05,2.10),2.4,.235,.17,gs.m,paint((.85,.8,.68),.35,grime=.05),118,(1,.77,.5),124,style='dome')
    for l,e in(((-2.2,3.4,2.1),120),((2.05,4.6,2.05),110),((-.55,6.0,2.05),120)): cone_lamp(l,H,.24,.17,gs.m,paint((.85,.8,.68),.35,grime=.05),e,(1,.73,.44),114,style='dome')
    # curtain, left foreground
    cv=[];n=90
    for z in(0.0,1.0,2.0,3.0):
        for i in range(n): cv.append((-3.55+.10*math.sin(i*.62+z*.12)+.03*math.sin(i*1.7),-1.75+i*.0165+(.05 if z<1 else 0),z+.02))
    m=obj('curtain',cv,[(j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i) for j in range(3) for i in range(n-1)],cloth((.17,.014,.02),.9),smooth=True)
    # side table: decanter
    lathe([(0,0),(.17,0),(.17,.02),(.03,.05),(.025,.55),(.05,.6),(.24,.62),(.25,.635),(.24,.65),(0,.65)],(-2.2,-1.2,0),W0,48); bottle((-2.28,-1.14,.65),.27,.06,glass((.9,.95,.92),.02)); lathe([(0,.008),(.052,.01),(.054,.10),(0,.10)],(-2.28,-1.14,.65),glass((.55,.18,.03),.02,1.33),32); tumbler((-2.1,-1.25,.65)); tumbler((-2.18,-1.36,.65))
    tumbler((1.22,.58,T+.002)); tumbler((-.28,-.58,T+.002),(.55,.2,.03)); tumbler((.62,.64,T+.002),(.4,.1,.02))
    box((.46,.42,.40),(-.95,1.16,.21),leather((.13,.018,.018),.3),bv=.05,seg=4); goose((-.93,1.14,.42),-pi/2+.18,1.0,(.02,.02,.022),'top')
    smoke((2*W-.05,y1-y0-.05,H-.05),(0,(y0+y1)/2,H/2),.008,(1,.95,.88)); area((0,-4.6,2.6),(3,1.5),60,(1,.8,.6),(0,0,.8))
    for x in(-1.7,1.7): area((x,3.0,H-.24),(.5,8.5),46,(1,.74,.48),(x,3.0,0))
    camera(*CAM,fstop=5.6,focus=3.6)
# =============== C  behind the stir-fry shop ===============
def crate(loc,col,rz=0,n=0):
    b4=set(bpy.data.objects); m=paint(col,.45,grime=.45,bump=.05); L,D,Hh=.46,.34,.29
    box((L,D,.02),(0,0,.01),m,bv=.004)
    for sx in(-1,1):
        for sy in(-1,1): box((.035,.035,Hh),(sx*(L/2-.0175),sy*(D/2-.0175),Hh/2),m,bv=.006)
    for z,h in((.045,.07),(.135,.045),(.255,.07)):
        for sy in(-1,1): box((L-.02,.014,h),(0,sy*(D/2-.01),z),m,bv=.004)
        for sx in(-1,1): box((.014,D-.02,h),(sx*(L/2-.01),0,z),m,bv=.004)
    for i in range(1,4):
        for sy in(-1,1): box((.018,.018,Hh-.02),(-L/2+i*L/4,sy*(D/2-.012),Hh/2),m,bv=.003)
    g=glass((.05,.28,.07),.07); cap=metal((.6,.5,.3),.3)
    for i in range(n): x,y=-L/2+.06+(i%5)*.083,-D/2+.065+(i//5)*.1; bottle((x,y,.02),.29,.034,g,paint((.7,.66,.55),.6)); lathe([(0,.012),(.014,.012),(.016,0)],(x,y,.31),cap,16)
    M=Matrix.Translation(loc)@Matrix.Rotation(rz,4,'Z')
    for o in set(bpy.data.objects)-b4: o.matrix_world=M@o.matrix_basis
def fan(loc,rz):
    b4=set(bpy.data.objects); g=paint((.16,.33,.27),.35,coat=.4,grime=.4); c=metal((.5,.5,.48),.3)
    lathe([(0,0),(.17,0),(.175,.02),(.15,.05),(.03,.075),(.022,.09),(.02,.95),(0,.95)],(0,0,0),g,48); lathe([(0,-.12),(.05,-.11),(.065,-.05),(.065,.08),(.03,.11),(0,.11)],(0,.02,1.05),g,40,(pi/2,0,0))
    for sg in(0,1):
        for q in(.04,.08,.12,.16,.2,.235): yy=-.10-(.06*(1-(q/.24)**2) if sg==0 else -.06*(1-(q/.24)**2)); tube([(q*math.cos(2*pi*i/48),yy,1.05+q*math.sin(2*pi*i/48)) for i in range(48)],.0022,c,cyc=True,res=2)
        for i in range(30):
            a=2*pi*i/30; tube([(q*math.cos(a),-.10-(.06*(1-(q/.24)**2) if sg==0 else -.06*(1-(q/.24)**2)),1.05+q*math.sin(a)) for q in(.03,.1,.17,.24)],.0016,c,res=2)
    lathe([(.238,-.012),(.246,-.012),(.246,.012),(.238,.012)],(0,-.10,1.05),g,64,(pi/2,0,0))
    for i in range(3):
        a=2*pi*i/3+.3; v=[];
        for q,w,tw in((.03,.02,.0),(.09,.065,.03),(.16,.085,.035),(.215,.055,.02)): 
            for s_ in(-1,1): aa=a+s_*w/q/2 if q>.05 else a+s_*.4; v.append((q*math.cos(aa),-.10+s_*tw,1.05+q*math.sin(aa)))
        o=obj('blade',v,[(0,1,3,2),(2,3,5,4),(4,5,7,6)],paint((.45,.6,.52),.3,coat=.4),smooth=True); m=o.modifiers.new('ss','SUBSURF'); m.render_levels=2
    M=Matrix.Translation(loc)@Matrix.Rotation(rz,4,'Z')
    for o in set(bpy.data.objects)-b4: o.matrix_world=M@o.matrix_basis
def hallC():
    W=3.35;H=2.72;y0,y1=-5.2,6.9; steel=metal((.52,.53,.52),.3,var=.2,dirt=.35); gal=metal((.35,.36,.36),.45,dirt=.55)
    wall=lambda: plaster((.55,.50,.38),None,grime=.7); tl=tile((.23,.43,.36),size=.108)
    fl=ph('shopfloor',size=1.5,val=2.6,sat=1.5,tint=(1,.68,.55),tf=.8,rough=.55,bump=.7,bdist=.01,dirt=.4) if False else tile((.17,.055,.04),(.045,.04,.035),.2,.2,.65,floor=True)
    box((2*W,y1-y0,.1),(0,(y0+y1)/2,-.05),fl,bv=0); box((2*W+.4,y1-y0+.4,.1),(0,(y0+y1)/2,H+.05),plaster((.33,.32,.28),grime=.75),bv=0)
    for sx in(-1,1):
        box((.2,y1-y0,H),(sx*(W+.1),(y0+y1)/2,H/2),ph('shopplaster',size=2.6,val=1.05,sat=.12,tint=(1,.93,.72),tf=.9,rough=1.0,bump=.8,bdist=.012,dirt=.45) if has('shopplaster') else wall(),bv=0); box((.03,y1-y0,1.3),(sx*(W-.0),(y0+y1)/2,.65),tl,bv=0); box((.05,y1-y0,.035),(sx*W,(y0+y1)/2,1.31),tile((.09,.2,.16),size=.2),bv=.008)
    pw=ph('shopplaster',size=2.6,val=1.05,sat=.12,tint=(1,.93,.72),tf=.9,rough=1.0,bump=.8,bdist=.012,dirt=.45) if has('shopplaster') else wall(); a,b=.76,1.58
    box((W+a,.2,H),((a-W)/2,y1+.1,H/2),pw,bv=0); box((W-b,.2,H),((W+b)/2,y1+.1,H/2),pw,bv=0); box((b-a,.2,H-2.05),((a+b)/2,y1+.1,(H+2.05)/2),pw,bv=0)
    box((W+a,.03,1.3),((a-W)/2,y1,.65),tl,bv=0); box((W+a,.05,.035),((a-W)/2,y1,1.31),tile((.09,.2,.16),size=.2),bv=.008)
    # pipes, duct, cables
    for x,r,m in((-2.9,.05,gal),(-2.72,.032,paint((.45,.09,.05),.45)),(-2.6,.02,gal)): tube([(x,y0,H-.12),(x,y1,H-.12)],r,m)
    for y in(-1,1.2,3.4,5.6): box((.5,.04,.03),(-2.75,y,H-.19),gal); tube([(-2.95,y,H-.19),(-2.95,y,H)],.006,gal)
    lathe([(.2,-7),(.2,7)],(2.55,1,H-.28),gal,48,(pi/2,0,0)); 
    for i in range(9): lathe([(.2,-.02),(.212,-.012),(.212,.012),(.2,.02)],(2.55,-4+i*1.2,H-.28),gal,48,(pi/2,0,0))
    tube([(-.3,y0,H-.04),(-.35,1,H-.10),(-.3,3,H-.03),(-.32,y1,H-.05)],.008,paint((.02,.02,.02),.5),kind='SMOOTH')
    # fluorescent tubes, slightly sick green
    for y,on in((2.55,1),(5.35,1)):
        box((1.25,.12,.05),(.75,y,H-.13),paint((.6,.6,.55),.4)); lathe([(0,-.58),(.014,-.58),(.014,.58),(0,.58)],(.75,y,H-.18),emis((.75,1,.82),8.0),20,(0,pi/2,0)); area((.75,y,H-.21),(1.15,.05),24,(.74,1,.84),(.75,y,0))
        for sx in(-1,1): tube([(.75+sx*.5,y,H-.1),(.75+sx*.5,y,H)],.004,gal)
    # back wall: menu strips, sign, calendar
    o=quad(2.7,1.294,(-1.32,y1-.012,2.0),(pi/2,0,0),None); m=N('menu'); c,a=m.img(HERE+'/tex/menu.png',m.uv()); g=m.noise(m.obj(),4,7); m.P(Base_Color=m.mix(1.0,c,m.ramp(g,[(.3,.55),(.6,1.0)]),'MULTIPLY'),Roughness=.7,Alpha=a); o.data.materials.append(m.m)
    frame(1.55,.579,(-W+.03,3.2,1.86),(pi/2,0,pi/2),paint((.25,.25,.23),.5),picture('nocas',.45,coat=.2),.02,.02); spot((-W+1.0,3.0,2.5),16,(1,.9,.72),70,.9,.05,(-W,3.2,1.86))
    quad(.42,.6,(-W+.02,1.62,1.8),(pi/2,0,pi/2),picture('cal',.6)); 
    # fridge = the way in
    fx,fy=1.55,y1-.45; box((.75,.05,2.02),(fx+.375,fy+.36,1.05),steel); 
    for x in(-.75,0,.75): box((.05,.72,2.02),(fx+x,fy,1.05),steel)
    for z in(.06,2.05): box((1.55,.74,.09),(fx,fy,z),steel); 
    box((.70,.05,1.86),(fx+.375,fy-.37,1.08),steel,bv=.012); tube([(fx+.09,fy-.43,.85),(fx+.09,fy-.43,1.35)],.013,gal)
    d=Matrix.Translation((fx-.75,fy-.37,0))@Matrix.Rotation(-1.85,4,'Z'); o=box((.70,.05,1.86),(0,0,0),steel,bv=.012); o.matrix_world=d@Matrix.Translation((.37,0,1.08)); o=box((.62,.012,1.76),(0,0,0),paint((.7,.72,.72),.4)); o.matrix_world=d@Matrix.Translation((.37,.03,1.08))
    ww=paint((.72,.78,.8),.45,grime=.3); cx=fx-.375
    for sx in(-1,1): box((.03,2.4,2.0),(cx+sx*.42,fy+1.3,1.05),ww,bv=0)
    box((.9,.03,2.0),(cx,fy+2.5,1.05),ww,bv=0); box((.9,2.4,.03),(cx,fy+1.3,2.04),ww,bv=0); box((.9,2.4,.03),(cx,fy+1.3,.09),steel,bv=0)
    for i,yy in enumerate((fy+.5,fy+1.5)): box((.5,.06,.02),(cx,yy,1.99),emis((.62,.9,1),12),bv=0); area((cx,yy,1.95),(.5,.1),38,(.62,.9,1),(cx,yy,0))
    for z in(.55,1.0,1.45): 
        box((.32,1.9,.02),(cx+.25,fy+1.4,z),steel,bv=0)
        for k in range(7): bottle((cx+.2,fy+.6+k*.24,z+.01),.28,.036,glass((.05,.28,.07),.07),paint((.7,.66,.55),.6))
    goose((cx-.12,fy+1.5,.1),-pi/2+.25,1.0,(.5,.03,.02),'top')
    pv=N('pvcstrip'); pv.P(Base_Color=(.75,.9,.95),Roughness=.12,Alpha=.22)
    for i in range(5):
        if i in(2,): continue
        o=quad(.13,1.85,(cx-.27+i*.135,fy-.28,1.08),(pi/2,0,R.uniform(-.35,.35)),pv.m)
    area((cx,fy-.05,1.1),(.6,1.7),34,(.6,.88,1),(cx-.9,fy-3,.2)); 
    box((1.3,.4,.3),(fx-.1,fy+.05,2.26),paint((.42,.3,.17),.9),bv=.01); box((.5,.4,.26),(fx+.3,fy,2.52-.0),paint((.36,.25,.14),.9),(0,0,.1),.01) if False else None
    # light box sign leaning on the right wall
    frame(.62,1.033,(W-.12,3.55,1.62),(pi/2,0,-pi/2),paint((.5,.5,.47),.4),emis((1,1,1),2.6,'lightbox'),.03,.10); area((W-.25,3.55,1.62),(.6,1.0),26,(1,.75,.45),(0,2.6,.6))
    # hero: two folding tables, a sheet of green felt and yellow tape, on beer crates
    ylw=paint((.62,.42,.04),.45,grime=.35); wd=paint((.35,.22,.12),.5,grime=.4); fe=(.025,.15,.06)
    poly(rrect(2.9,1.52,.03,3),T-.035,T-.008,wd,bv=.004); poly(rrect(2.8,1.42,.02,3),T-.008,T,felt(fe,'layC'),uvbox=(.37-.88,-.02-.49,.37+.88,-.02+.49),bv=0)
    ring(rrect(2.9,1.52,.03,3),[(0,T-.04),(.01,T-.038),(.01,T-.004),(0,T-.002)],steel)
    tp=N('tape'); tp.P(Base_Color=tp.mix(.4,(.62,.43,.05),tp.ramp(tp.noise(tp.obj(),30,5),[(.3,.5),(.7,1.0)]),'MULTIPLY'),Roughness=.38)
    for x,y,l,r in((0,.715,2.82,0),(0,-.715,2.82,0),(1.41,0,1.44,pi/2),(-1.41,0,1.44,pi/2)): 
        n=5
        for i in range(n): L=l/n; t=-l/2+L*(i+.5); box((L*1.03,.052,.0012),(x+(t if r==0 else 0),y+(0 if r==0 else t),T+.0008+.0004*(i%2)),tp.m,(0,0,r+R.uniform(-.012,.012)),0)
    for x,y in((-1.12,.42),(1.12,.42),(-1.12,-.42),(1.12,-.42)): crate((x,y,0),R.choice([(.52,.33,.03),(.04,.13,.36),(.42,.05,.03),(.04,.26,.1)]),R.uniform(-.08,.08)); crate((x,y,.29),R.choice([(.52,.33,.03),(.04,.13,.36),(.04,.26,.1)]),R.uniform(-.12,.12)); box((.44,.32,.17),(x,y,.665),paint((.36,.25,.14),.9),(0,0,R.uniform(-.1,.1)),.006)
    # lazy-susan wheel: glass turntable, wok-metal bowl
    gl=glass((.75,.93,.86),.03); lathe([(0,.0),(.13,0),(.14,.012),(.13,.024),(0,.024)],(-.92,.03,T),steel,48); lathe([(0,0),(.52,0),(.526,.005),(.52,.011),(0,.011)],(-.92,.03,T+.024),gl,96)
    wheel((-.92,.03,T+.10),.43,'wheelC',steel,metal((.6,.44,.18),.28),paint((.55,.04,.03),.3,coat=.5)); bets(3)
    red=paint((.50,.022,.018),.32,coat=.15,grime=.3); st=lambda p:stool(p,.47,.17,red,style='plastic')
    seats(st); lathe([(0,0),(.17,.0),(.17,.0)],(0,0,-1),red,8)
    # side tables: round banquet tops with red plastic cloth
    def banquet(x,y,r,kind):
        cl=N('pvc'); n=cl.noise(cl.obj(),7,6); cl.P(Base_Color=(.52,.045,.05),Roughness=.22,Coat_Weight=.3,Normal=cl.bump(n,.35,.03)); h=.74; seg=120; v=[];f=[]
        pr=[(0,h),(r*.98,h),(r,h-.012)]; 
        for i in range(seg):
            a=2*pi*i/seg; w=.022*math.sin(a*14)+.012*math.sin(a*23+1)
            for q,z,k in((.001,h,0),(r*.985,h,0),(r+.002,h-.012,0),(r+.012,h-.12,.6),(r+.02,h-.27+.02*math.sin(a*5),1)): v.append((x+(q+w*k)*math.cos(a),y+(q+w*k)*math.sin(a),z))
        for i in range(seg):
            for j in range(4): k=(i+1)%seg; f.append((i*5+j,i*5+j+1,k*5+j+1,k*5+j))
        obj('cloth',v,f,cl.m,angle=50); lathe([(0,0),(.3,0),(.3,.03),(.05,.06),(.05,h-.02)],(x,y,0),gal,40)
        poly([(x+.5*r*math.cos(2*pi*i/40),y+.5*r*math.sin(2*pi*i/40)) for i in range(40)],h+.001,h+.004,felt(fe),bv=0)
        for i in range(6): a=2*pi*i/6+.4; stack(R.choice(list(CH)),R.randint(3,12),(x+r*.72*math.cos(a),y+r*.72*math.sin(a),h+.001)); stool((x+(r+.32)*math.cos(a),y+(r+.32)*math.sin(a),0),.47,.17,red,style='plastic')
        if kind=='dice':  # bowl of dice, rice bowls
            lathe([(0,.004),(.04,.004),(.045,0),(.05,.004),(.085,.05),(.095,.075),(.09,.075),(.08,.052),(.045,.012),(0,.01)],(x,y,h),paint((.72,.7,.64),.12,coat=1.0,grime=.05),48); dice((x-.015,y+.005,h+.014),.026)
        else:
            for i,c in enumerate(('cAs','cKh','c7d','back','back')): card(c,(x-.18+i*.09,y,h+.005))
        for a in(1.0,3.3): bottle((x+.5*r*math.cos(a),y+.5*r*math.sin(a),h+.004),.29,.034,glass((.05,.28,.07),.07),paint((.7,.66,.55),.6))
        for a in(2.0,4.3): tumbler((x+.6*r*math.cos(a),y+.6*r*math.sin(a),h+.004),(.75,.45,.08),.03,.1,.7)
    banquet(-1.95,3.55,.78,'dice'); banquet(1.85,4.1,.70,'card')
    en=paint((.03,.17,.10),.22,coat=.8,grime=.25); wh=paint((.85,.82,.72),.3,grime=.1)
    for x in(-.55,.7): cone_lamp((x,.05,1.98),H,.27,.17,en,wh,205,(1,.76,.48),122,style='flat')
    cone_lamp((-1.95,3.55,1.95),H,.24,.16,en,wh,125,(1,.74,.45),116,style='flat')
    fan((2.75,1.35,0),-.75); crate((-2.35,-1.3,0),(.52,.33,.03),.2); crate((-2.35,-1.3,.29),(.04,.13,.36),.05,n=13); crate((2.9,.35,0),(.04,.26,.1),.1,n=14); crate((-2.95,1.5,0),(.42,.05,.03),.1); crate((-2.95,1.5,.29),(.52,.33,.03),-.1,n=15); crate((-2.95,2.1,0),(.04,.13,.36),.02,n=15)
    # gas cylinder
    lathe([(0,0),(.17,0),(.175,.03),(.175,.62),(.15,.72),(.06,.77),(.04,.8),(.04,.86),(0,.86)],(-2.95,.85,0),paint((.20,.235,.21),.4,grime=.6),48); lathe([(.10,.76),(.105,.76),(.105,.92),(.10,.92)],(-2.95,.85,0),paint((.42,.42,.40),.4,grime=.6),32)
    # white board with the ranking
    frame(1.24,.876,(2.40,2.5,1.62),(pi/2-.03,0,-.42),steel,picture('white',.18,coat=.5,grime=.15),.025,.02); 
    for q in(-.5,.5): tube([(2.41+q*.91,2.53-q*.41,1.1),(2.41+q*.91,2.53-q*.41,0)],.014,gal)
    spot((1.7,1.3,2.5),34,(1,.9,.72),52,.7,.05,(2.4,2.5,1.6))
    # snacks on the rail
    def plate(x,y,kind):
        lathe([(0,.004),(.05,.004),(.055,0),(.06,.004),(.09,.016),(.092,.019),(.088,.019),(.058,.009),(0,.008)],(x,y,T),paint((.72,.7,.64),.12,coat=1.0,grime=.05),48)
        for i in range(34): a=R.random()*6.28; q=.045*math.sqrt(R.random()); lathe([(0,-.006),(.005,-.004),(.0065,0),(.005,.004),(0,.006)],(x+q*math.cos(a),y+q*math.sin(a),T+.014+R.random()*.012),paint((.42,.2,.06),.5),10,(R.random()*3,R.random()*3,0),scale=(1,1,1.5))
    plate(1.2,.56,'nut'); plate(-.25,-.56,'nut')
    for p in((1.3,.42),(-.12,-.62),(.62,.62)): tumbler((p[0],p[1],T+.002),(.75,.45,.08),.03,.1,.7)
    bottle((1.32,.62,T),.29,.034,glass((.05,.28,.07),.07),paint((.7,.66,.55),.6)); bottle((-.36,.66,T),.29,.034,glass((.05,.28,.07),.07),paint((.7,.66,.55),.6))
    crate((-.95,1.14,0),(.42,.05,.03),.1); goose((-.93,1.12,.31),-pi/2+.18,1.12,(.5,.03,.02),True)
    smoke((2*W-.06,y1-y0-.06,H-.04),(0,(y0+y1)/2,H/2),.014,(.95,1,.93)); area((0,-4.6,2.4),(3,1.2),34,(1,.86,.66),(0,0,.8)); area((-.3,-3.6,.5),(2.6,.5),17,(1,.8,.58),(-.1,0,.35)); spot((-1.3,y1-1.3,2.5),26,(1,.9,.72),110,.9,.1,(-1.32,y1,1.95))
    camera(*CAM,fstop=5.6,focus=3.6)
if __name__=='__main__':
    k,w,h,sp,out=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),sys.argv[5]
    reset(); dict(A=hallA,B=hallB,C=hallC)[k](); bpy.context.view_layer.update()
    if len(sys.argv)>6: bpy.context.scene.render.threads_mode='FIXED'; bpy.context.scene.render.threads=int(sys.argv[6])
    render(out,w,h,sp,exposure=dict(A=.55,B=.65,C=.35)[k])
