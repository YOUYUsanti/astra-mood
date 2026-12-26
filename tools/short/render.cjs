'use strict'
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events');
process.chdir(__dirname)
// An optional local TTF keeps Chinese captions available on other platforms.
if(fs.existsSync('local.ttf')) GlobalFonts.registerFromPath(path.resolve('local.ttf'),'Microsoft YaHei')
const W=1080,H=1920,FPS=30,span=28,cv=createCanvas(W,H),c=cv.getContext('2d'),tau=2*Math.PI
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
 latin('0'+no+' / 07',918,117,34,a)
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
function lineMarks(t){for(let i=0;i<28;i++)box(93+i*32.7,1778,24,8,3,i<t?P:'#463c6338')}
function frame(t){
 c.setTransform(1,0,0,1,0,0)
 c.globalAlpha=1;c.lineCap='round'
 if(t<3.25){
  bg(G,t,2);imprint(1)
  title('能把这条龙',330,114)
  place(540,506,-.025,()=>{box(-383,-86,766,179,14,C,K,7,12);title('换成白的吗？',0,118,K,725,0)})
  const y=1027+14*Math.sin(t*3.1)
  disk(540,y,356,C,7);sprite('green',540,y,714+26*ease(t/3.2),-.052+.036*Math.sin(3*t))
  star(159,790,60,Y,.12+t*.25);star(912,1238,72,P,-t*.41)
  if(t>.56)cap('老大只提了一个需求。',1510+230*(1-out((t-.56)/.2)),792,K,C,53)
 }else if(t<6.18){
  let a=t-3.25
  bg(V,t,2);imprint(2)
  title('包在我身上。',359,119)
  tinyTag('防御龙  /  在线',535,408)
  let y=1045+330*(1-out(a/.28))+Math.sin(a*25)*5
  sprite('code',537,y,798+35*ease(a/2.8),-.04*pop(a))
  star(139,894,56,Y,-.15+t);star(932,704,46,C,t*.3)
  const n=Math.max(0,Math.floor(13*clamp((a-.13)/2.44)))
  box(103,1500,874,76,38,C,K,6,8)
  if(n)box(117,1514,846*n/13,48,24,P)
  for(let i=1;i<13;i++)stroke(117+i*846/13,1512,117+i*846/13,1563,C,5)
  latin(n+'  /  13',540,1655,60)
 }else if(t<7.92){
  let a=t-6.18
  bg(Y,t,1);imprint(2)
  latin('13 / 13',540,462,167)
  let order=['laugh','touched','smug','think','star','dead','rage','cry','eye','blush','nap','love']
  for(let i=0;i<12;i++)sprite(order[i],230+207*(i%4),720+204*Math.floor(i/4),191*pop(a-.021*i))
  sprite('fang',540,1420,294*pop(a-.32))
  if(a>.49)place(538,1037,-.17,()=>{let v=pop(a-.48);c.scale(v,v);box(-453,-159,906,318,21,K,K,5,12);box(-430,-136,860,272,10,G,K,4);title('测试全绿！',-8,155,K,803,0)})
 }else if(t<11.12){
  let a=t-7.92
  bg(C,t,2);imprint(3)
  title('我一看。',308,93)
  lineResult('green',533)
  if(a>.30) {
   let v=out((a-.3)/.29),x=826-285*v,y=530+494*v
   disk(x,y,v*336,G,8*v)
   sprite('green2',x,y,(138+585*v)*(1+.035*ease(a/2.8)),.03)
   star(163,975,71*v,Y,.2*t)
  }
  if(a>1.04){place(540,1489,-.038,()=>{let s=pop(a-1.04);c.scale(s,s);title('龙也绿着呢。',0,124,K,910,0)})}
 }else if(t<14.9){
  const a=t-11.12
  bg(K,t,0);imprint(4,true)
  title('这次防御……',346,105,C)
  if(a>1.02)title('防住了我自己。',540,110,Y)
  let y=1065+30*(1-out(a/.15))
  disk(539,y,365,V,8,C)
  sprite('shock',540+Math.sin(a*70)*15*(1-clamp(a*1.1)),y,839+54*ease(a/3.2),.011*Math.sin(18*a))
  for(let n=0;n<3;n++)if(a>n*.18+.3)disk(470+n*70,1580,12,Y)
 }else if(t<17.3){
  const a=t-14.9;bg(B,t,1);imprint(5)
  title('再来一次。',309,100);lineResult(a<.61?'green':'fang',524,true)
  if(a>=.61){
    let s=pop(a-.61)
    scope(()=>{c.beginPath();c.rect(0,670,W,770);c.clip();flare(t,540,1027,'#4c3b77')})
    sprite('fang',540,1047,667*s,-.03)
    star(188,800,60*s,Y,.8*t);star(910,1260,55*s,Y,t*.8)
    cap('这回，白了。',1530,615,K,C,70)
  }else sprite('green2',540,1046,628,.05)
 }else if(t<22.42){
  const a=t-17.3,step=a<1.28?0:a<2.57?1:2, local=a-[0,1.28,2.57][step]
  bg([V,B,Y][step],t,step===2?1:0);imprint(6)
  if(step===2)confetti(t*1.4)
  title(['老大笑了一下。','又笑了一下。','第三下。'][step],333,103)
  box(186,464,708,167,84,C,K,6,9)
  for(let i=0;i<3;i++){
    const x=332+i*208
    if(i<=step)sprite('laugh',x,548,142*(i===step?pop(local):1))
    else disk(x,548,38,'#eee8fa',4,'#d1c6ea')
  }
  let w=[480,636,841][step],jiggle=step===2?Math.sin(38*a)*10:0
  sprite(['laugh','laugh2','laugh3'][step],540+jiggle,1043+12*Math.sin(a*5),w*(.84+.16*pop(local)),.04*Math.sin(a*4))
  if(step===2)star(132,841,51,Y,.11*t)
  cap(['乐了','笑到漏水','彻底笑爆'][step],1558,[326,580,734][step],K,C,[64,77,92][step])
 }else{
  let a=t-22.42
  bg(V,t,0);imprint(7)
  title('开源吧。',345,124)
  if(a>.61)place(540,521,-.025,()=>{const s=out((a-.61)/.25);c.scale(s,s);box(-474,-78,948,156,17,Y,K,6,10);title('不能只气我一个人。',0,98,K,895,0)})
  const y=1016+10*Math.sin(4*t)
  sprite('fang',540,y,680+22*ease(a/2.5),.04*Math.sin(2*t))
  if(a>1){
    star(206,808,66,Y,a);star(888,1190,64,C,-a)
    let yy=1480+390*(1-out((a-1)/.34))
    box(59,yy-111,962,258,39,K)
    title('白龙心情条',yy-29,75,C)
    latin('github.com/YOUYUsanti/astra-mood',540,yy+64,48,Y,881)
  }
  if(a>4.74){let v=pop(a-4.74);sprite('green2',852,1196,316*v,.16);star(899,1018,42*v,Y,.4)}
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
 let keyframes=[1.2,4.8,7.5,10.1,13.1,16.6,17.94,19.1,21.12,26.97]
 const sheet=createCanvas(270*5,480*2),s=sheet.getContext('2d')
 let n=0
 for(let t of keyframes){frame(t);s.drawImage(cv,n%5*270,Math.floor(n/5)*480,270,480);n++}
 fs.writeFileSync('check.png',sheet.toBuffer('image/png'))
 if(!process.argv.includes('--render'))return
 const sound=fs.existsSync('score.wav')?['-i','score.wav']:['-f','lavfi','-i','anullsrc=r=48000:cl=stereo']
 const ff=spawn('ffmpeg',['-y','-v','error','-f','rawvideo','-pix_fmt','rgba','-s','1080x1920','-r','30','-i','pipe:0',...sound,'-map','0:v:0','-map','1:a:0','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','fast','-crf','18','-profile:v','high','-af','loudnorm=I=-16:TP=-1.6:LRA=8,aresample=48000','-c:a','aac','-b:a','192k','-ar','48000','-map_metadata','-1','-t','28','-movflags','+faststart','final.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const done=once(ff,'close')
 for(let i=0;i<FPS*span;i++){frame(i/FPS);if(!ff.stdin.write(Buffer.from(cv.data())))await once(ff.stdin,'drain');if(i%150===0)console.log(i)}
 ff.stdin.end();if((await done)[0])process.exitCode=1
}
main().catch(e=>{console.error(e);process.exitCode=1})
