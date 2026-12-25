// layout for the phone: same left-to-right order as the big table, numbers upright
const {chromium}=require('playwright');const A=(require('path').join(__dirname,'..','art')+'/');
const RED=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const G={W:1170,H:760,x0:96,y0:26,cw:82,rh:150,zx:12,dz:128,ev:130};
const ink='#e8d9a8',red='#9c2b20',blk='#17140f';let s='';
const L=(x,y,w,h)=>`<rect x=${x} y=${y} width=${w} height=${h} fill=none stroke="${ink}" stroke-width=4 />`,T=(x,y,t,z)=>`<text x=${x} y=${y} font-size=${z} fill="${ink}" text-anchor=middle dominant-baseline=central font-family="'Noto Serif TC'" font-weight=900>${t}</text>`;
for(let c=0;c<12;c++)for(let r=0;r<3;r++){const n=c*3+3-r,x=G.x0+c*G.cw,y=G.y0+r*G.rh;s+=`<ellipse cx=${x+G.cw/2} cy=${y+G.rh/2} rx=33 ry=50 fill="${RED.has(n)?red:blk}"/>`+T(x+G.cw/2,y+G.rh/2+3,n,46)+L(x,y,G.cw,G.rh)}
s+=`<path d="M${G.x0} ${G.y0}h-34q-50 0 -50 ${G.rh*1.5}q0 ${G.rh*1.5} 50 ${G.rh*1.5}h34z" fill=none stroke="${ink}" stroke-width=4 />`+T(G.x0-42,G.y0+G.rh*1.5,'0',60);
for(let r=0;r<3;r++)s+=L(G.x0+12*G.cw,G.y0+r*G.rh,78,G.rh)+T(G.x0+12*G.cw+39,G.y0+(r+.5)*G.rh,'2:1',32);
const y=G.y0+3*G.rh;['第一打','第二打','第三打'].forEach((t,i)=>s+=L(G.x0+i*4*G.cw,y,4*G.cw,G.dz)+T(G.x0+(i+.5)*4*G.cw,y+G.dz/2,t,50));
['1–18','雙','R','B','單','19–36'].forEach((t,i)=>{const x=G.x0+i*2*G.cw,q=y+G.dz;s+=L(x,q,2*G.cw,G.ev);s+=t=='R'||t=='B'?`<path d="M${x+G.cw} ${q+22}l66 43l-66 43l-66 -43z" fill="${t=='R'?red:blk}" stroke="${ink}" stroke-width=4 />`:T(x+G.cw,q+G.ev/2,t,46)});
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:G.W,height:G.H}});const f=A+'fonts/_phone.html';require('fs').writeFileSync(f,`<!doctype html><link rel=stylesheet href="node_modules/@fontsource/noto-serif-tc/900.css"><body style="margin:0;background:transparent"><svg width=${G.W} height=${G.H}>${s}</svg>`);
await p.goto('file://'+f);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);await p.screenshot({path:A+'tex/phone.png',omitBackground:true});await b.close()})()
