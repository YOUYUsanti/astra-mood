'use strict'
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events');
process.chdir(__dirname)
// An optional local TTF keeps Chinese captions available on other platforms.
if(fs.existsSync('local.ttf')) GlobalFonts.registerFromPath(path.resolve('local.ttf'),'Microsoft YaHei')
const W=1080,H=1920,FPS=30,span=41.4,cv=createCanvas(W,H),c=cv.getContext('2d'),tau=2*Math.PI
const K='#241a39',P='#7042e3',C='#fff9ee',Y='#ffdf4e',G='#c1ef66',B='#a4eff9',V='#dcd0ff',R='#ff645e'
const clamp=(x)=>Math.max(0,Math.min(x,1))
const out=x=>1-(1-clamp(x))**3
const ease=x=>.5-.5*Math.cos(Math.PI*clamp(x))
const pop=t=>t<0?0:t>.56?1:1-Math.cos(14*t)*Math.exp(-9*t)
function scope(fn){c.save();fn();c.restore()}
function place(x,y,ang,fn){scope(()=>{c.translate(x,y);c.rotate(ang);fn()})}
function box(x,y,w,h,r,color,stroke=K,l=0,sh=0){
  const path=()=>{c.beginPath();c.roundRect(x,y,w,h,r)}
  if(sh)scope(()=>{c.translate(sh*.65,sh);path();c.fillStyle=stroke;c.fill()})
  path();c.fillStyle=color;c.fill()
  if(l){c.strokeStyle=stroke;c.lineWidth=l;c.stroke()}
}
function disk(x,y,r,fill,l=0,col=K){if(r<=0)return;c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill();if(l){c.strokeStyle=col;c.lineWidth=l;c.stroke()}}
function stroke(x,y,b,d,col,l){c.beginPath();c.moveTo(x,y);c.lineTo(b,d);c.strokeStyle=col;c.lineWidth=l;c.lineCap='round';c.stroke()}
function label(s,x,y,size,col=K,max=935,family='Microsoft YaHei',weight=900,extra=0){
  c.font=weight+' '+size+'px "'+family+'", "Microsoft YaHei"'
  c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
  const raw=c.measureText(s).width
  if(raw>max){size=Math.floor(size*max/raw);c.font=weight+' '+size+'px "'+family+'", "Microsoft YaHei"'}
  if(extra){c.strokeStyle=col;c.lineWidth=extra;c.strokeText(s,x,y)}
  c.fillStyle=col;c.fillText(s,x,y)
}
function title(s,y,sz=124,col=K,max=945,x=540){label(s,x,y,sz,col,max,'Microsoft YaHei',900,sz*.03)}
function latin(s,x,y,sz,col=K,max=900){label(s,x,y,sz,col,max,'Arial',900)}
function star(x,y,r,col=Y,a=0,edge=K,l=5,n=4){
 if(r<=0)return
 place(x,y,a,()=>{c.beginPath();for(let i=0;i<2*n;i++){const v=i*Math.PI/n,q=i%2?r*.30:r;c.lineTo(Math.sin(v)*q,Math.cos(v)*q)}c.closePath()
 c.fillStyle=col;c.fill();if(l){c.lineWidth=l;c.lineJoin='round';c.strokeStyle=edge;c.stroke()}})
}
const sheets={}
function bg(fill,t,mode=0,horiz=990){
 const key=fill+mode+horiz
 if(!sheets[key]){
 const temp=createCanvas(W,H),b=temp.getContext('2d')
 b.fillStyle=fill;b.fillRect(0,0,W,H)
 if(mode===1){
  b.save();b.translate(540,horiz)
  for(let i=0;i<28;i++){b.rotate(tau/28);b.fillStyle='#ffffff50';b.beginPath();b.moveTo(0,0);b.lineTo(-65,1750);b.lineTo(128,1750);b.fill()}
  b.restore()
 }
 if(mode===2){
   b.strokeStyle='#33204d12';b.lineWidth=2
   for(let i=-200;i<2100;i+=64){b.beginPath();b.moveTo(0,i);b.lineTo(W,i);b.stroke();b.beginPath();b.moveTo(i,0);b.lineTo(i,H);b.stroke()}
 }
 for(let x=0;x<=W;x+=24)for(let y=0;y<=H;y+=24){
  let radius=Math.max(.4,5-4.7*Math.sin(Math.PI*y/H));b.fillStyle=fill===K?'#eee4ff22':'#27104324';b.beginPath();b.arc(x+((y/24)%2)*12,y,radius,0,tau);b.fill()
 }
 sheets[key]=temp
 }
 c.drawImage(sheets[key],0,0)
}
function imprint(no,neg=false){
 const a=neg?C:K
 star(90,117,23,Y,-.2,a,4);latin('ASTRA',218,117,45,a)
 stroke(324,117,816,117,a,3)
 latin('0'+no+' / 08',918,117,34,a)
}
const images={}
function sprite(name,x,y,w,a=0){
 if(w<1)return
 const m=images[name];if(!m)throw Error(name)
 const [art,sx,sy,sw,sh]=m
 place(x,y,a,()=>{c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(art,sx,sy,sw,sh,-w/2,-w*sh/sw/2,w,w*sh/sw)})
}
function cap(s,y=1510,w=830,fill=K,txt=C,sz=60,angle=-.026){
 place(540,y,angle,()=>{box(-w/2,-65,w,130,29,fill,K,5,fill===K?0:11);title(s,0,sz,txt,w-52,0)})
}
function flare(t,x=540,y=985,col=K){
 for(let i=0;i<18;i++){
  const a=i*tau/18+t*.14,r=435+Math.sin(i*10+t*5)*36
  stroke(x+r*Math.cos(a),y+r*Math.sin(a),x+(r+50+i%3*32)*Math.cos(a),y+(r+50+i%3*32)*Math.sin(a),col,8)
 }
}
function confetti(t){
 for(let i=0;i<58;i++){
  const x=((i*571.4+t*11)%1170)-45+30*Math.sin(i+.8*t),y=((i*191+t*(130+i%6*45))%2180)-110
  place(x,y,i+t*(1.3+i%5),()=>box(-9,-21,18,42,2,[Y,P,G,R,C][i%5],K,3))
 }
}
function banner(top,mid,y1=342,y2=497){title(top,y1,98);title(mid,y2,137)}
function tinyTag(text,y,w=394){box(540-w/2,y-40,w,80,40,C,K,4);title(text,y,43,K,w-30)}
function lineResult(icon,y=534,large=false,s=1){
 let wid=882
 box((1080-wid)/2,y-100,wid,200,48,C,K,7,14)
 title('换好了，老大！',y,74,K,545,450)
 sprite(icon,825,y,(large?160:122)*s)
}

// The round faces here are drawn with paths so that the before/after
// examples work on machines without a color emoji system font.
function oldFace(x,y,d,i=0){
 if(d<1)return
 place(x,y,i?-.12:.08,()=>{
  c.scale(d/200,d/200)
  disk(0,0,96,Y,6)
  const arc=(x,y,r,a,b)=>{c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=K;c.lineWidth=10;c.stroke()}
  if(!i){
    arc(-37,-9,18,Math.PI*1.08,Math.PI*1.92);arc(37,-9,18,Math.PI*1.08,Math.PI*1.92)
    c.beginPath();c.arc(0,14,51,0,Math.PI);c.fillStyle=K;c.fill()
    scope(()=>{c.clip();disk(0,75,34,'#fc747c')})
    for(const k of [-1,1])place(k*82,23,k*-.8,()=>{c.beginPath();c.ellipse(0,0,16,30,0,0,tau);c.fillStyle=B;c.fill();c.strokeStyle=K;c.lineWidth=4;c.stroke()})
  }else{
    for(const k of [-1,1])star(k*41,-18,34,'#ff805f',.11*k,K,5,5)
    arc(0,6,49,.13*Math.PI,.87*Math.PI)
  }
 })
}
function icon(name,x,y,w,ang=0){
 if(name==='oldLaugh'||name==='oldStar')oldFace(x,y,w,name==='oldStar')
 else sprite(name,x,y,w,ang)
}
function sticker(text,y,sz=110,col=C,width=875){
 place(540,y,-.025,()=>{box(-width/2,-84,width,168,18,col,K,7,12);title(text,0,sz,K,width-36,0)})
}
function lineMarks(t){
 for(let i=0;i<36;i++)box(94+i*25,1778,18,8,3,i<t*36/span?P:'#463c6338')
}
function intro(t){
 if(t<2.70){
  bg(G,t,2);imprint(1)
  title('Codex 聊天',327,128)
  sticker('表情替换插件',516,111,C,822)
  const y=1015+12*Math.sin(t*3)
  disk(540,y,348,C,7);sprite('green',540,y,702+28*ease(t/2.70),-.06+.04*Math.sin(3*t))
  star(157,800,59,Y,t*.25);star(916,1210,70,P,-t*.41)
  cap('老大给我派了个活儿。',1510,785,K,C,58)
 }else if(t<6){
  let a=t-2.70
  bg(a<2.02?V:Y,t,a<2.02?0:1);imprint(1)
  title('聊天里的 Emoji',323,102)
  if(a<2.02)sticker('能换成谁？',508,110,C,728)
  else sticker('换成我！',509,116,C,663)
  const orig=['oldLaugh','green','oldStar'],newArt=['laugh','fang','star']
  for(let i=0;i<3;i++){
   let x=225+315*i,y=887+16*Math.sin(4*t+i*1.4),q=a-2.02-.085*i
   const change=ease(q/.27)
   place(x,y,(i-1)*.075,()=>{
    c.scale(Math.max(.035,Math.abs(Math.cos(Math.PI*change))),1)
    box(-139,-161,278,322,40,C,K,7,12)
    icon(change<.5?orig[i]:newArt[i],0,0,[217,262,217][i]+(change>.5?8:0))
   })
  }
  if(a<2.02){
   sprite('think',535,1298,291+16*Math.sin(5*a))
   cap('这些奇奇怪怪的表情……',1555,853,K,C,58)
  }else{
   const k=pop(a-2.02)
   sprite('smug',540,1337,430*k,-.095)
   star(250,1374,53*k,C,t);star(837,1264,61*k,Y,t)
  }
 }else{
  const a=t-6
  bg(B,t,2);imprint(2)
  title('老大还补了一句',313,94)
  sticker('“省着点用。”',504,104,Y,823)
  const y=1054+13*Math.sin(3*t)
  disk(540,y,337,C,6);sprite('dead',540,y,650+38*ease(a/2.75),.033*Math.sin(5*t))
  star(171,815,44,Y,t);star(882,1221,54,V,t)
  cap('几乎不多花 token',1520,796,K,C,76)
 }
}
function localDemo(a,t){
 const second=a>=3.39
 bg(second?Y:V,t,second?1:2);imprint(6)
 title(second?'本机换图':'同一条消息',325,114)
 const k1=out((a-.68)/.45),k2=out((a-1.6)/.35)
 function card(y,tag,fill,icon,scale){
  box(98,y-132,884,264,42,C,K,7,12)
  box(139,y-91,292,72,36,fill,K,4)
  title(tag,y-55,41,K,253,285)
  title('换好了，老大！',y+50,73,K,540,437)
  sprite(icon,817,y+35,158*scale)
 }
 card(668,'原始消息',G,'green',1)
 if(k1){
   stroke(540,826,540,826+95*k1,K,13)
   stroke(500,826+58*k1,540,826+95*k1,K,13);stroke(580,826+58*k1,540,826+95*k1,K,13)
   if(a>1.04)title('本机显示',880,50,K,234,741)
 }
 if(a>1.09){
  let v=out((a-1.09)/.25)
  scope(()=>{c.globalAlpha=v;c.translate(0,65*(1-v));card(1097,'你的 Codex',V,k2>.45?'fang':'green',.10+.90*Math.abs(Math.cos(Math.PI*k2)))})
 }
 if(a>1.97){star(940,1033,43*pop(a-1.97),Y,t);star(714,1186,36*pop(a-1.97),Y,-t)}
 if(!second){
  cap(a<1.48?'我照常发个表情':'你的电脑负责换图',1480,795,K,C,74)
 }else{
  place(540,1450,-.03,()=>{let b=pop(a-3.39);c.scale(.87+.13*b,.87+.13*b);box(-434,-99,868,198,32,K);title('额外 0 token',-8,113,Y,792,0)})
  title('原消息和表情仍正常计入 token',1642,43,K,920)
 }
}
function laughChain(a,t){
 const step=a<3.12?0:a<4.86?1:2, local=a-[0,3.12,4.86][step]
 bg([V,B,Y][step],t,step===2?1:0);imprint(7)
 if(step===2)confetti(t*1.4)
 title('同一条回复里',321,106)
 box(94,459,892,187,85,C,K,6,9)
 title('我发了',551,67,K,225,261)
 for(let i=0;i<3;i++){
   const x=501+i*168
   if(i<=step)sprite('laugh',x,551,142*(i===step?pop(local+.12):1))
   else disk(x,551,40,'#eee8fa',4,'#d1c6ea')
 }
 const w=[482,636,819][step],jiggle=step===2?Math.sin(38*a)*10:0
 sprite(['laugh','laugh2','laugh3'][step],540+jiggle,1032+12*Math.sin(a*5),w*(.84+.16*pop(local)),.04*Math.sin(a*4))
 if(step===2)star(132,850,51,Y,.11*t)
 cap(['乐了','笑到漏水','我直接笑躺了！'][step],1529,[342,585,817][step],K,C,[71,78,86][step])
 title('心情条  /  第 '+(step+1)+' 档',1670,44,K)
}
function frame(t){
 c.setTransform(1,0,0,1,0,0)
 c.globalAlpha=1;c.lineCap='round'
 if(t<8.76){
  intro(t)
 }else if(t<10.61){
  let a=t-8.76
  bg(V,t,2);imprint(2)
  title('当然可以。',359,119)
  tinyTag('防御龙  /  在线',535,408)
  let y=1045+330*(1-out(a/.28))+Math.sin(a*25)*5
  sprite('code',537,y,798+35*ease(a/1.9),-.04*pop(a))
  star(139,894,56,Y,-.15+t);star(932,704,46,C,t*.3)
  const n=Math.max(0,Math.floor(13*clamp((a-.13)/1.69)))
  box(103,1500,874,76,38,C,K,6,8)
  if(n)box(117,1514,846*n/13,48,24,P)
  for(let i=1;i<13;i++)stroke(117+i*846/13,1512,117+i*846/13,1563,C,5)
  latin(n+'  /  13',540,1655,60)
 }else if(t<13.35){
  let a=t-10.61
  bg(Y,t,1);imprint(2)
  tinyTag('正文字形测试',272,403)
  latin('13 / 13',540,462,167)
  let order=['laugh','touched','smug','think','star','dead','rage','cry','eye','blush','nap','love']
  for(let i=0;i<12;i++)sprite(order[i],230+207*(i%4),720+204*Math.floor(i/4),191*pop(a-.021*i))
  sprite('fang',540,1420,294*pop(a-.32))
  if(a>1.10)place(538,1037,-.17,()=>{let v=pop(a-1.10);c.scale(v,v);box(-453,-159,906,318,21,K,K,5,12);box(-430,-136,860,272,10,G,K,4);title('测试全绿！',-8,155,K,803,0)})
 }else if(t<16.77){
  let a=t-13.35
  bg(C,t,2);imprint(3)
  title('老大一看。',308,93)
  lineResult('green',533)
  if(a>.30) {
   let v=out((a-.3)/.29),x=826-285*v,y=530+494*v
   disk(x,y,v*336,G,8*v)
   sprite('green2',x,y,(138+585*v)*(1+.035*ease(a/2.8)),.03)
   star(163,975,71*v,Y,.2*t)
  }
  if(a>1.53){place(540,1489,-.038,()=>{let s=pop(a-1.53);c.scale(s,s);title('龙也绿着呢。',0,124,K,910,0)})}
 }else if(t<20.42){
  const a=t-16.77
  bg(K,t,0);imprint(4,true)
  title('这次防御……',346,105,C)
  if(a>1.64)title('防住了我自己。',540,110,Y)
  let y=1065+30*(1-out(a/.15))
  disk(539,y,365,V,8,C)
  sprite('shock',540+Math.sin(a*70)*15*(1-clamp(a*1.1)),y,839+54*ease(a/3.2),.011*Math.sin(18*a))
  for(let n=0;n<3;n++)if(a>n*.18+.3)disk(470+n*70,1580,12,Y)
 }else if(t<22.6){
  const a=t-20.42;bg(B,t,1);imprint(5)
  title('再来一次。',309,100);lineResult(a<.68?'green':'fang',524,true)
  if(a>=.68){
    let s=pop(a-.68)
    scope(()=>{c.beginPath();c.rect(0,670,W,770);c.clip();flare(t,540,1027,'#4c3b77')})
    sprite('fang',540,1047,667*s,-.03)
    star(188,800,60*s,Y,.8*t);star(910,1260,55*s,Y,t*.8)
    cap('这回，白了。',1530,615,K,C,70)
  }else sprite('green2',540,1046,628,.05)
 }else if(t<28.72){
  localDemo(t-22.6,t)
 }else if(t<35.98){
  laughChain(t-28.72,t)
 }else{
  const a=t-35.98
  bg(V,t,0);imprint(8)
  title('老大说',266,65)
  if(a>.48)title('开源吧。',407,116)
  if(a>1.87)place(540,585,-.025,()=>{const s=out((a-1.87)/.25);c.scale(s,s);box(-474,-78,948,156,17,Y,K,6,10);title('不能只气我一个人。',0,98,K,895,0)})
  const y=1053+10*Math.sin(4*t)
  sprite('fang',540,y,635+22*ease(a/2.5),.04*Math.sin(2*t))
  if(a>1.16){
    star(206,808,66,Y,a);star(888,1190,64,C,-a)
    let yy=1480+390*(1-out((a-1.16)/.34))
    box(59,yy-111,962,258,39,K)
    title('白龙心情条',yy-29,75,C)
    title('Codex Tweaks 插件  ·  已开源',yy+223,43,K)
    latin('github.com/YOUYUsanti/astra-mood',540,yy+64,48,Y,881)
  }
  if(a>4.63){let v=pop(a-4.63);sprite('green2',852,1196,316*v,.16);star(899,1018,42*v,Y,.4)}
 }
 lineMarks(t)
}
async function main(){
 const art=await loadImage('cast.png')
 console.log('cast',art.width,art.height)
 for(const [i,n] of ['green','green2','code','shock'].entries()){
  const y=i>=2?585:0,h=i>=2?art.height-585:585
  images[n]=[art,(i%2)*627,y,627,h]
 }
 const load=async (name,file)=>{const m=await loadImage(file);images[name]=[m,0,0,m.width,m.height]}
 const order=['laugh','touched','smug','think','star','dead','rage','cry','eye','blush','nap','love']
 const list=fs.readdirSync('faces').sort()
 await Promise.all(order.map((n,i)=>load(n,'faces/'+list[i])))
 await load('fang','fang.png')
 await load('laugh2','laugh2.png')
 await load('laugh3','laugh3.png')
 let keyframes=[1.2,4.1,5.63,7.91,9.65,11.52,12.65,13.98,15.88,19.52,21.74,23.14,25.48,27.25,30.91,32.56,34.95,37.37,39.89,41.22]
 const sheet=createCanvas(270*5,480*4),s=sheet.getContext('2d')
 let n=0
 for(let t of keyframes){frame(t);s.drawImage(cv,n%5*270,Math.floor(n/5)*480,270,480);n++}
 fs.writeFileSync('check-zh.png',sheet.toBuffer('image/png'))
 if(!process.argv.includes('--render'))return
 const sound=fs.existsSync('score-zh.wav')?['-i','score-zh.wav']:['-f','lavfi','-i','anullsrc=r=48000:cl=stereo']
 const ff=spawn('ffmpeg',['-y','-v','error','-f','rawvideo','-pix_fmt','rgba','-s','1080x1920','-r','30','-i','pipe:0',...sound,'-map','0:v:0','-map','1:a:0','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','veryfast','-crf','18','-profile:v','high','-c:a','aac','-b:a','192k','-ar','48000','-map_metadata','-1','-t',String(span),'-movflags','+faststart','film-zh.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const done=once(ff,'close')
 for(let i=0;i<FPS*span;i++){frame(i/FPS);if(!ff.stdin.write(Buffer.from(cv.data())))await once(ff.stdin,'drain');if(i%150===0)console.log(i)}
 ff.stdin.end();if((await done)[0])process.exitCode=1
}
main().catch(e=>{console.error(e);process.exitCode=1})
