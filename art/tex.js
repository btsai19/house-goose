const {chromium}=require('playwright');const path=require('path');
const F=p=>`<link rel=stylesheet href="node_modules/@fontsource/${p}">`;
const head=['iansui/index.css','lxgw-marker-gothic/index.css','wdxl-lubrifont-tc/index.css','cactus-classical-serif/index.css','lxgw-wenkai-tc/700.css','noto-serif-tc/600.css','noto-serif-tc/900.css'].map(F).join('');
const RED=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const ORDER=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
function layout({ink,red,black,font,wt=600,wob=0}){ // 3400x1900, transparent
  const W=3400,H=1900,x0=330,y0=130,cw=220,rh=330;let s='';
  const L=(d,w=9)=>`<path d="${d}" fill="none" stroke="${ink}" stroke-width="${w}" stroke-linejoin="round"/>`;
  const T=(x,y,t,sz,r=0,f=ink)=>`<text x="${x}" y="${y}" font-size="${sz}" fill="${f}" font-family="${font}" font-weight="${wt}" text-anchor="middle" dominant-baseline="central" ${r?`transform="rotate(${r} ${x} ${y})"`:''}>${t}</text>`;
  for(let c=0;c<12;c++)for(let r=0;r<3;r++){const n=c*3+(3-r),x=x0+c*cw,y=y0+r*rh;
    s+=`<ellipse cx="${x+cw/2}" cy="${y+rh/2}" rx="82" ry="118" fill="${RED.has(n)?red:black}"/>`+T(x+cw/2,y+rh/2+6,n,128,-90)+L(`M${x} ${y}h${cw}v${rh}h${-cw}z`);}
  s+=L(`M${x0} ${y0}h-120q-130 0 -130 ${rh*1.5}q0 ${rh*1.5} 130 ${rh*1.5}h120z`)+T(x0-115,y0+rh*1.5,'0',170,-90);
  for(let r=0;r<3;r++){const x=x0+12*cw;s+=L(`M${x} ${y0+r*rh}h210v${rh}h-210z`)+T(x+105,y0+(r+.5)*rh,'2:1',88,-90);}
  const y=y0+3*rh;['第一打','第二打','第三打'].forEach((t,i)=>{s+=L(`M${x0+i*4*cw} ${y}h${4*cw}v250h${-4*cw}z`)+T(x0+(i+.5)*4*cw,y+128,t,130)});
  const o=['1–18','雙','R','B','單','19–36'];o.forEach((t,i)=>{const x=x0+i*2*cw,yy=y+250;s+=L(`M${x} ${yy}h${2*cw}v270h${-2*cw}z`);
    if(t=='R'||t=='B')s+=`<path d="M${x+cw} ${yy+40}l170 95l-170 95l-170 -95z" fill="${t=='R'?red:black}" stroke="${ink}" stroke-width="8"/>`;else s+=T(x+cw,yy+140,t,120)});
  return {W,H,b:`<svg width=${W} height=${H} viewBox="0 0 ${W} ${H}">${s}</svg>`};
}
function wheel({red,black,green,ink,font}){const S=2048,C=1024,n=37;let s='';
  ORDER.forEach((v,i)=>{const a0=(i-.5)/n*2*Math.PI,a1=(i+.5)/n*2*Math.PI,p=(r,a)=>`${C+r*Math.sin(a)} ${C-r*Math.cos(a)}`;
    const col=v==0?green:RED.has(v)?red:black;
    s+=`<path d="M${p(1024,a0)}A1024 1024 0 0 1 ${p(1024,a1)}L${p(500,a1)}A500 500 0 0 0 ${p(500,a0)}z" fill="${col}"/>`;
    const a=i/n*360;s+=`<text x="${C}" y="${C-905}" font-size="104" font-family="${font}" font-weight="700" fill="${ink}" text-anchor="middle" dominant-baseline="central" transform="rotate(${a} ${C} ${C})">${v}</text>`});
  return {W:S,H:S,b:`<svg width=${S} height=${S}>${s}</svg>`};}
const names=[['阿寶','2,450'],['大頭','1,980'],['小魚','1,720'],['Kevin','1,300'],['阿嬤','1,150'],['雞排','640'],['胖虎','310'],['建宏','欠 500']];
const chalk={W:1300,H:1800,b:`<svg width=0 height=0><filter id=c x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type=fractalNoise baseFrequency=".9" numOctaves=2 seed=4 /><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.6 2.05"/><feComposite in=SourceGraphic operator=in /></filter></svg>
<div style="width:1300px;height:1800px;padding:80px 95px;color:#e9e4d6;font-family:Iansui;filter:url(#c)"><div style="font-size:170px;line-height:1;text-align:center">今晚排行</div><svg width=1110 height=40><path d="M20 22C300 8 700 34 1090 16" stroke="#e9e4d6" stroke-width=9 fill=none /></svg>
${names.map(([a,b],i)=>`<div style="display:flex;justify-content:space-between;font-size:${i?122:150}px;line-height:1.36;${i==0?'color:#f0c75e':''}${i==7?'color:#e88a72':''}"><span>${a}</span><span>${b}</span></div>`).join('')}
</div>`};
const honour={W:1300,H:1800,b:`<div style="width:1300px;height:1800px;padding:90px 110px;color:#d9b36a;font-family:'Noto Serif TC';font-weight:600"><div style="font-size:150px;line-height:1.1;text-align:center;font-weight:900;letter-spacing:.12em;margin-right:-.12em">今夜貴賓</div><div style="height:6px;background:#d9b36a;margin:36px 0 26px"></div>
${names.map(([a,b],i)=>`<div style="display:flex;justify-content:space-between;font-size:112px;line-height:1.46"><span>${a}</span><span>${b}</span></div>`).join('')}</div>`};
const strip=(t,p,bg,fg)=>`<div style="width:210px;height:1150px;background:${bg};color:${fg};font-family:'LXGW Marker Gothic';display:flex;flex-direction:column;align-items:center;padding:34px 0"><div style="writing-mode:vertical-rl;font-size:134px;letter-spacing:.04em;line-height:1;flex:1">${t}</div><div style="font-size:74px;line-height:1">${p}</div></div>`;
const menu={W:2400,H:1150,b:`<div style="display:flex;gap:86px;width:2400px">${[['三杯輪盤','35倍'],['宮保骰寶','150倍'],['蔥爆梭哈','時價'],['鹽酥二一點','1.5倍'],['清蒸老千','不賣'],['欠條','免費'],['蛤蜊絲瓜','120'],['白飯','10']].map(([a,b],i)=>strip(a,b,i%3==1?'#f2cf3a':i==6?'#f4ead2':'#cf2f23',i%3==1?'#a81c14':i==6?'#a81c14':'#ffe9a8')).join('')}</div>`};
const nocas={W:1500,H:560,b:`<div style="width:1500px;height:560px;background:#f1ebdc;color:#b3211a;font-family:'LXGW Marker Gothic';text-align:center;padding-top:60px"><div style="font-size:236px;line-height:1">這裡不是賭場</div><div style="font-size:104px;line-height:1.9;color:#2b2a2a">警察先生好，請裡面坐</div></div>`};
const lightbox={W:900,H:1500,b:`<div style="width:900px;height:1500px;background:#fff3cf;color:#c4261b;font-family:'WDXL Lubrifont TC';text-align:center;display:flex;flex-direction:column;justify-content:center"><div style="font-size:430px;line-height:1.02">熱<br>炒</div><div style="font-size:150px;line-height:1.5;background:#c4261b;color:#fff3cf;margin:40px 0 0">後面請進</div></div>`};
const white={W:1700,H:1200,b:`<div style="width:1700px;height:1200px;background:#eef0ec;color:#1d3f8f;font-family:'LXGW Marker Gothic';padding:60px 80px"><div style="font-size:150px;line-height:1.1;color:#c4261b">今晚排行</div><div style="columns:2;column-gap:100px;margin-top:30px">${names.map(([a,b],i)=>`<div style="display:flex;justify-content:space-between;font-size:116px;line-height:1.75;${i==7?'color:#c4261b':''}"><span>${a}</span><span>${b}</span></div>`).join('')}</div></div>`};
const cal={W:700,H:1000,b:`<div style="width:700px;height:1000px;background:#f6f1e4;font-family:'Noto Serif TC';text-align:center;color:#1f7a3f"><div style="background:#c4261b;color:#fff;font-size:90px;line-height:1.7">十二月</div><div style="font-weight:900;font-size:560px;line-height:1">25</div><div style="font-size:84px;line-height:1.2">宜　下注</div><div style="font-size:84px;line-height:1.2;color:#c4261b">忌　還錢</div></div>`};
const suit={'♠':'#1a1a1c','♥':'#b3211a','♦':'#b3211a','♣':'#1a1a1c'};
const card=(r,s)=>({W:500,H:700,b:`<div style="width:500px;height:700px;background:#f3ecdc;color:${suit[s]};font-family:'Noto Serif TC';font-weight:900;position:relative"><div style="position:absolute;left:34px;top:14px;font-size:130px;line-height:1;text-align:center">${r}<br><span style="font-size:110px">${s}</span></div><div style="position:absolute;inset:0;display:grid;place-items:center;font-size:330px">${s}</div><div style="position:absolute;right:34px;bottom:14px;font-size:130px;line-height:1;transform:rotate(180deg);text-align:center">${r}<br><span style="font-size:110px">${s}</span></div></div>`});
const back={W:500,H:700,b:`<svg width=500 height=700><rect width=500 height=700 fill="#f3ecdc"/><defs><pattern id=p width=50 height=50 patternUnits=userSpaceOnUse patternTransform="rotate(45)"><rect width=50 height=50 fill="#8c2a22"/><circle cx=25 cy=25 r=11 fill="none" stroke="#f3ecdc" stroke-width=5 /></pattern></defs><rect x=34 y=34 width=432 height=632 rx=18 fill="url(#p)"/></svg>`};
const plaque={W:1200,H:300,b:`<div style="width:1200px;height:300px;color:#2a1a0c;font-family:'Noto Serif TC';font-weight:900;font-size:170px;letter-spacing:.3em;text-align:center;line-height:290px;padding-left:.3em">密室勿入</div>`};
const rug=(()=>{const W=2350,H=1600,C=['#7d1f22','#1d2c3d','#c9a56a','#5c1518','#2f4a45'];let s=`<rect width=${W} height=${H} fill="${C[1]}"/>`;
 const fl=(x,y,r,a,b,rot=0)=>`<g transform="translate(${x} ${y}) rotate(${rot})">${[0,45,90,135,180,225,270,315].map(t=>`<ellipse cx=0 cy="${-r*.62}" rx="${r*.24}" ry="${r*.42}" fill="${t%90?b:a}" transform="rotate(${t})"/>`).join('')}<circle r="${r*.24}" fill="${C[2]}"/></g>`;
 const band=(m,w,f)=>`<rect x=${m} y=${m} width=${W-2*m} height=${H-2*m} fill="${f}"/>`;
 s+=band(26,0,C[2])+band(34,0,C[0])+band(84,0,C[2])+band(92,0,C[1]);
 for(let x=150;x<W-100;x+=(W-300)/26)for(const y of[152,H-152])s+=fl(x,y,46,C[0],C[2]);for(let y=152+(H-304)/16;y<H-160;y+=(H-304)/16)for(const x of[150,W-150])s+=fl(x,y,46,C[0],C[2]);
 s+=band(212,0,C[2])+band(220,0,C[4])+band(250,0,C[2])+band(258,0,C[3]);
 for(let j=0;j<11;j++)for(let i=0;i<19;i++){const x=320+i*95+(j%2?47:0),y=320+j*96;if(x>W-300||y>H-300)continue;s+=`<path d="M${x} ${y-44}l40 44l-40 44l-40 -44z" fill="none" stroke="${C[2]}" stroke-width=3 opacity=.45 />`+fl(x,y,24,j%2?C[2]:C[4],C[1])}
 s+=`<g transform="translate(${W/2} ${H/2})">`+[[640,360,C[2]],[628,349,C[1]],[520,280,C[2]],[510,271,C[0]]].map(([a,b,c])=>`<ellipse rx=${a} ry=${b} fill="${c}"/>`).join('')+'</g>'+[...Array(20)].map((_,i)=>fl(W/2+572*Math.cos(i*Math.PI/10),H/2+312*Math.sin(i*Math.PI/10),36,C[2],C[0],i*18)).join('')+fl(W/2,H/2,210,C[2],C[1]);
 return {W,H,b:`<svg width=${W} height=${H}>${s}</svg>`}})();
const jobs={rug,
 layA:layout({ink:'#e8d9a8',red:'#9c2b20',black:'#17140f',font:"'Noto Serif TC'",wt:900}),
 layB:layout({ink:'#e2c078',red:'#8e2430',black:'#14100e',font:"'Cactus Classical Serif'",wt:600}),
 layC:layout({ink:'#f5f0df',red:'#cc3224',black:'#1b1b1b',font:"'LXGW Marker Gothic'",wt:400}),
 wheelA:wheel({red:'#9c2b20',black:'#17130f',green:'#2f6a3c',ink:'#f0e4c0',font:"'Noto Serif TC'"}),
 wheelC:wheel({red:'#cc3224',black:'#1b1b1b',green:'#2c8a4c',ink:'#fff7e0',font:"'LXGW Marker Gothic'"}),
 chalk,honour,menu,nocas,lightbox,white,cal,back,plaque,cAs:card('A','♠'),cKh:card('K','♥'),c7d:card('7','♦'),cQc:card('Q','♣'),c9h:card('9','♥')};
(async()=>{const b=await chromium.launch();const only=process.argv.slice(2);
 for(const [k,j] of Object.entries(jobs)){if(only.length&&!only.includes(k))continue;const p=await b.newPage({viewport:{width:j.W,height:j.H}});
  const fs=require('fs');const f=path.join(__dirname,'fonts','_'+k+'.html');fs.writeFileSync(f,`<!doctype html><meta charset=utf8>${head}<style>*{box-sizing:border-box}body{margin:0;background:transparent}</style>${j.b}`);
  await p.goto('file://'+f);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
  await p.screenshot({path:path.join(__dirname,'tex',k+'.png'),omitBackground:true,clip:{x:0,y:0,width:j.W,height:j.H}});await p.close();}
 await b.close();})();
