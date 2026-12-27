{
const $=i=>document.getElementById(i),still=matchMedia('(prefers-reduced-motion:reduce)').matches,TAU=Math.PI*2;
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=t=>t*t*(3-2*t),num=n=>Math.round(n).toLocaleString('en-US');
const S={id:'cfm56',speed:still?0:.6,explode:0,cut:true,air:false,tint:true,ab:false,sel:null,solo:null,quiz:null};
const SHAFT={lp:'#f5b72e',fan:'#ffe39a',ip:'#8fdcff',hp:'#ff4f8b',still:'#c9d2ea'};
const spoolOf={fan:'lp',gear:'fan',lpc:'lp',lpt:'lp',shaft:'lp',ipc:'ip',ipt:'ip',hpc:'hp',hpt:'hp'};

/* ---------- scene ---------- */
const stage=$('stage'),canvas=$('c'),scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(26,1,.05,200);
let gl; try{gl=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true})}catch(e){$('say').textContent='This browser could not start 3D graphics. The parts list and everything below still work.'}
if(gl){gl.toneMapping=THREE.ACESFilmicToneMapping;gl.toneMappingExposure=1.12;
  // A studio of white light panels in a blue room, baked once for the metal to reflect
  const room=new THREE.Scene();room.add(new THREE.Mesh(new THREE.SphereGeometry(20,32,16),new THREE.MeshBasicMaterial({color:'#6d7fb8',side:THREE.BackSide})));
  for(const[x,y,z,w,h,v]of[[0,14,3,22,7,9],[-13,4,9,7,9,5],[13,3,8,5,12,3.5],[0,-13,4,20,3,1.2],[-8,6,-12,14,3,3]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(v,v,v),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);room.add(m)}
  const pm=new THREE.PMREMGenerator(gl);scene.environment=pm.fromScene(room,.03).texture}
const sun=new THREE.DirectionalLight('#fff',1.6);sun.position.set(-4,8,6);scene.add(sun);

const LOOK={ // role: [colour by shaft, metalness, roughness, natural metal colour]
  lp:['#d99a1c',.85,.36,'#9aa3b3'],lpblade:['#ffc94d',.8,.27,'#c3c9d4'],fan:['#d8bd72',.85,.36,'#9aa3b3'],fanblade:['#ffe39a',.75,.27,'#c9ced8'],
  ip:['#4fb4e0',.8,.36,'#98a2b5'],ipblade:['#a5e4ff',.75,.28,'#bcc5d4'],hp:['#d62f69',.8,.36,'#8d8a93'],hpblade:['#ff6a9c',.75,.28,'#b3aca8'],
  case:['#aeb9d6',.8,.38,'#a3abba'],hotcase:['#a8a6b6',.8,.42,'#8b7f7c'],vane:['#dbe2f3',.75,.32,'#cfd5e0'],hot:['#c5c1cf',.75,.38,'#9a8574'],liner:['#c9b7a6',.7,.46,'#a5774f'],
  cowl:['#f3f5fb',.05,.35,'#f3f5fb'],nose:['#20242e',.35,.4,'#20242e'],paint:['#fff',0,.5,'#fff'],bolt:['#7c88a8',.85,.35,'#747b8a'],dark:['#1b1d28',.2,.8,'#15161d'],gearcase:['#8996bd',.6,.45,'#8c8f86'],
  star:['#e9edf8',.85,.28,'#c8ccd6'],petal:['#8f97b0',.8,.4,'#6d6a6e'],petal2:['#a9b1c9',.8,.38,'#827d7d'],cut:['#fff',0,.75,'#fff'],flame:['#ffb347',0,1,'#ffb347']};
const built={};let M;
function dress(){for(const p of M.parts)for(const m of Object.values(p.mats)){const L=LOOK[m.role];m.color.set(S.tint?L[0]:L[3]);m.metalness=L[1];m.roughness=L[2];m.envMapIntensity=m.role=='cowl'?.55:1.1;
  if(m.role=='flame'){m.transparent=true;m.depthWrite=false;m.color.set('#000');m.emissive.set('#ff8a30')}
  else{m.emissive.set(p.id===S.sel&&!S.solo?'#3b62ff':'#000');m.emissiveIntensity=p.id===S.sel?.42:0}}}
const showCut=()=>M.parts.forEach(p=>{p.whole.visible=!S.cut;p.cut.visible=S.cut;p.petals?.forEach(q=>q.arm.visible=!(S.cut&&q.a>.05&&q.a<2.15))});

/* ---------- where each part sits ---------- */
const FRONT=['cowl','duct','fan','gear','fancase','lpc','ipc','hpc','burner','hpt','ipt','lpt','exhaust','ab','nozzle'];
function plan(){
  const line=FRONT.map(i=>M.by[i]).filter(Boolean),gap=.16*M.Ro+.05; let end=-1e9;
  line.forEach(p=>{p.ex=Math.max(0,end+gap-p.x[0]);end=p.x[1]+p.ex});
  const mid=(line[0].x[0]+end)/2-(M.x0+M.x1)/2; line.forEach(p=>p.ex-=mid); M.by.shaft.ex=0;M.by.gearbox.ex=M.by.fancase.ex;
  bench(line);
}
function bench(line){ // finished parts rest in a row below the engine
  const g=.14*M.Ro+.04,w=line.reduce((s,p)=>s+p.x[1]-p.x[0]+g,-g),c=(M.x0+M.x1)/2,y=-2.35*M.Ro-.12;let x=c-w/2;
  line.forEach(p=>{p.bx=x-p.x[0];p.by=y;x+=p.x[1]-p.x[0]+g});
  const s=M.by.shaft,b=M.by.gearbox,y2=y-1.22*M.Ro;s.bx=c-s.mid-.12*(M.x1-M.x0);s.by=y2;b.bx=c+.42*(M.x1-M.x0)-b.mid;b.by=y2+b.r-b.r*.0;
  M.benchY=y;M.benchW=[c-w/2,c+w/2];
}
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function place(p){ // slide clear of the engine first, then drop to the bench
  const e=S.explode,ex=p.ex*e,ey=p.id=='gearbox'?-.55*M.Ro*e:0,t=ease(p.t),c=.05*M.Ro;
  const mx=p.id=='gearbox'?0:p.front?Math.min(0,M.x0-p.x[1]-c):Math.max(0,M.x1-p.x[0]+c),my=p.id=='gearbox'?-1.2*M.Ro:0;
  if(t<.45){const u=ease(t/.45);p.g.position.set(lerp(ex,mx,u),lerp(ey,my,u),0)}else{const u=ease((t-.45)/.55);p.g.position.set(lerp(mx,p.bx,u),lerp(my,p.by,u),0)}
}

/* ---------- camera ---------- */
const V={yaw:.62,pitch:.26,gy:null,zoom:1,t:new THREE.Vector3(),d:12,gt:new THREE.Vector3(),gd:12,ready:false};
function box(){ // extents of what should be in frame, using where parts are heading
  let a=1e9,b=-1e9,lo=1e9,hi=-1e9,z=0;const list=S.solo?[M.by[S.solo]]:M.parts;
  for(const p of list){const x=p.off?p.bx:p.ex*S.explode,y=p.off?p.by:p.id=='gearbox'?-.55*M.Ro*S.explode:0,r=p.id=='gearbox'?null:p.r;
    a=Math.min(a,p.x[0]+x);b=Math.max(b,p.x[1]+x);lo=Math.min(lo,y+(r?-r:p.box[0]));hi=Math.max(hi,y+(r||p.box[1]));z=Math.max(z,r||.2)}
  if(!S.solo&&!M.parts.some(p=>p.off)&&S.air)a-=.2*M.Ro;if(!S.solo&&S.ab&&intact())b+=1.1;
  return[a,b,lo,hi,z]}
const probe=new THREE.PerspectiveCamera(),pv=new THREE.Vector3();
const eye=(t,d,o,w=V.yaw)=>o.set(t.x-Math.sin(w)*Math.cos(V.pitch)*d,t.y+Math.sin(V.pitch)*d,t.z+Math.cos(w)*Math.cos(V.pitch)*d);
let pad={t:.2,b:.2,h:.05};
function frame(){
  if(!M)return;const[a,b,lo,hi,z]=box();V.gt.set((a+b)/2,(lo+hi)/2,0);probe.fov=cam.fov;probe.aspect=cam.aspect;probe.near=.05;probe.far=300;probe.updateProjectionMatrix();
  let n=.2,f=150;const free=1-pad.t-pad.b;
  for(let i=0;i<22;i++){const d=(n+f)/2;eye(V.gt,d,probe.position,V.gy??V.yaw);probe.lookAt(V.gt);probe.updateMatrixWorld();let m=0;
    for(const x of[a,b])for(let k=0;k<8;k++){const an=k*TAU/8,y=(lo+hi)/2+Math.cos(an)*(hi-lo)/2;pv.set(x,y,Math.sin(an)*z).project(probe);if(pv.z>1)m=9;m=Math.max(m,Math.abs(pv.x)/(1-pad.h*2),Math.abs(pv.y)/free)}
    m>1?n=d:f=d}
  V.gd=f*1.03;if(!V.ready){V.d=V.gd;V.t.copy(V.gt);V.ready=true}
}
function size(){
  const w=stage.clientWidth,h=stage.clientHeight;if(!w||!gl)return;gl.setPixelRatio(Math.min(devicePixelRatio||1,2));gl.setSize(w,h,false);cam.aspect=w/h;
  const f=stage.querySelector('.fill'),r=f.getBoundingClientRect(),s=stage.getBoundingClientRect();pad={t:Math.max(0,(r.top-s.top)/h-.06),b:(s.bottom-r.bottom)/h,h:.045};
  cam.setViewOffset(w,h,0,-(pad.t-pad.b)/2*h,w,h);cam.updateProjectionMatrix();frame();if(M&&V.ready)gl.render(scene,cam) // no blank flash after a resize
}

/* ---------- air ---------- */
const N=2600,flow={g:new THREE.BufferGeometry(),p:[],pos:new Float32Array(N*3),col:new Float32Array(N*3)};
flow.g.setAttribute('position',new THREE.BufferAttribute(flow.pos,3));flow.g.setAttribute('color',new THREE.BufferAttribute(flow.col,3));
{const d=document.createElement('canvas');d.width=d.height=32;const x=d.getContext('2d'),g=x.createRadialGradient(16,16,2,16,16,15);g.addColorStop(0,'#fff');g.addColorStop(.5,'rgba(255,255,255,.85)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,32,32);
flow.m=new THREE.Points(flow.g,new THREE.PointsMaterial({size:.02,map:new THREE.CanvasTexture(d),vertexColors:true,toneMapped:false,transparent:true,depthWrite:false}));flow.m.frustumCulled=false;flow.m.visible=false;scene.add(flow.m)}
function streams(){
  const E=M.E,R=E.R,h=E.hub,rd=Math.sqrt(h*h+(R*R-h*h)/(1+E.bpr)),a=M.x0-.55*R,c=E.core,b=E.bypass,le=b[b.length-1];
  const tail=E.end?[E.mix,E.end,[E.end[0]+.9,0,.4]]:E.mix?[E.mix,[E.mix[0]+.9,0,.45]]:null;
  M.pc=[[a,0,rd*1.04],[-.12*R,h,rd],[.12*R,h,rd*.99],...c,...(tail||[[E.plug,.02,c[c.length-1][2]*.92],[E.plug+.9*R,0,c[c.length-1][2]*.95]])];
  M.pb=[[a,rd*1.04,R*1.12],[-.12*R,rd,R*.985],[.12*R,rd*.99,R*.985],...b,...(tail||[[le[0]+1.6*R,le[1]*.82,le[2]*1.03]])];
  flow.m.material.size=.1*Math.sqrt(R/.775)*(E.R<.6?.62:1);
  flow.p=Array.from({length:N},()=>{const p={};seed(p,true);return p});
}
function seed(p,any){p.core=Math.random()<1/(1+M.E.bpr);const q=p.core?M.pc:M.pb;p.x=any?lerp(q[0][0],q[q.length-1][0],Math.random()):q[0][0];p.a=Math.random()*TAU;p.f=Math.sqrt(Math.random());p.v=.85+Math.random()*.3}
const C0=new THREE.Color('#d9ecff'),C1=new THREE.Color('#ffffff'),C2=new THREE.Color('#ffdf6b'),C3=new THREE.Color('#ff9a4d'),C4=new THREE.Color('#ff5a6e'),cc=new THREE.Color();
function blow(dt){const E=M.E,[b0,b1]=E.burn,te=E.turb[E.turb.length-1][3];
  flow.p.forEach((p,i)=>{const q=p.core?M.pc:M.pb,end=q[q.length-1][0];p.x+=dt*p.v*E.R*(p.core?(p.x<0?1.1:p.x<b0?1.2:p.x<b1?1:2.1):1.5)*(.25+S.speed*1.3);if(p.x>end)seed(p);
    const[r0,r1]=channelAt(q,p.x),r=lerp(r0,r1,.06+.88*p.f),j=i*3;flow.pos[j]=p.x;flow.pos[j+1]=Math.cos(p.a)*r;flow.pos[j+2]=Math.sin(p.a)*r;
    if(p.core){if(p.x<b0)cc.lerpColors(C0,C2,clamp((p.x-E.core[0][0])/(b0-E.core[0][0]),0,1)*.75);else if(p.x<b1)cc.lerpColors(C2,C3,(p.x-b0)/(b1-b0));else cc.lerpColors(C3,C4,clamp((p.x-b1)/(te-b1),0,1))}else cc.copy(C0);
    if(S.ab&&E.ab&&p.x>E.ab[0]+.15)cc.set(p.core?'#fff0c2':'#ffb36b');
    flow.col[j]=cc.r;flow.col[j+1]=cc.g;flow.col[j+2]=cc.b});
  flow.g.attributes.position.needsUpdate=flow.g.attributes.color.needsUpdate=true}
// Afterburner plume, drawn as one glowing sleeve
const plume=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,40,40,true).rotateZ(Math.PI/2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:2,blending:THREE.AdditiveBlending,uniforms:{t:{value:0},k:{value:0}},
  vertexShader:'varying float u;varying vec3 n,e;uniform float t;void main(){u=position.x+.5;vec3 p=position;float w=.41*(1.-.55*u)*(1.+.07*cos(u*34.));p.x=u*2.4;p.yz*=w;n=normalize(normalMatrix*vec3(0.,position.yz));vec4 m=modelViewMatrix*vec4(p,1.);e=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
  fragmentShader:'varying float u;varying vec3 n,e;uniform float t,k;void main(){float f=pow(abs(dot(n,e)),1.6),d=.6+.4*cos(u*34.-1.);float a=f*(1.-u)*(1.-u)*k*(.93+.07*sin(t*31.+u*20.));gl_FragColor=vec4(mix(vec3(.55,.35,1.),vec3(1.,.72,.4),d)*a*1.15,a);}'}));
plume.visible=false;plume.frustumCulled=false;scene.add(plume);

/* ---------- choosing and moving parts ---------- */
const say=t=>$('say').textContent=t,nameOf=id=>({...PARTS[id],...(PARTS_BY_ENGINE[S.id]?.[id]||{})}).name,low=s=>'the '+s[0].toLowerCase()+s.slice(1);
const intact=()=>!M.parts.some(p=>p.off)&&S.explode<.02;
function load(id){
  if(M)scene.remove(M.root);S.id=id;S.sel=S.solo=S.quiz=null;S.ab=false;S.explode=0;$('explode').value=0;$('explodeo').textContent='0%';
  M=built[id]??=buildEngine(ENGINES.find(e=>e.id==id));M.parts.forEach(p=>{p.off=0;p.t=0;p.g.visible=true});M.ang={lp:0,fan:0,ip:0,hp:0};M.open=0;
  scene.add(M.root);plan();streams();dress();showCut();V.zoom=1;size();ui();drawSec();
}
const blockOff=p=>p.deps.map(d=>M.by[d]).filter(d=>!d.off), blockOn=p=>M.parts.filter(q=>q.off&&q.deps.includes(p.id));
function off(p,quiet){const b=blockOff(p);if(b.length){if(!quiet)say(`${nameOf(p.id)} will not move yet. Take off ${low(nameOf(b[0].id))} first.`);return false}
  p.off=1;if(!quiet){S.explode=0;syncEx();const w=M.order.find(i=>!M.by[i].off&&!blockOff(M.by[i]).length);say(w?`${nameOf(p.id)} is on the bench.`:'That is every part. The bench is full.')}frame();return true}
function on(p,quiet){const later=M.parts.filter(q=>!q.off&&p.deps.includes(q.id)); // parts that would be in the way
  // p goes on before the parts it was hidden behind: everything that had to wait for p on the way out must already be fitted
  const need=M.parts.filter(q=>q.off&&q!==p&&q.deps.includes(p.id));
  if(need.length||later.length){if(!quiet){const w=need[0]||later[0];say(need.length?`Not yet. Fit ${low(nameOf(w.id))} before ${low(nameOf(p.id))}.`:`${nameOf(w.id)} is in the way.`)}return false}
  p.off=0;frame();return true}
let queue=[],timer=0;
function run(ids,fn,gap,done){clearTimeout(timer);queue=ids.slice();const step=()=>{const i=queue.shift();if(i===undefined){done&&done();return}fn(M.by[i]);ui();timer=setTimeout(step,gap)};step()}
function strip(){flat();S.quiz=null;S.solo=null;S.explode=0;syncEx();say('Outside parts first, then in towards the core.');run(M.order.filter(i=>!M.by[i].off),p=>off(p,true),still?0:420,()=>say('Every part is on the bench. Click one to look closer.'))}
function mend(){S.quiz=null;S.solo=null;S.explode=0;syncEx();bench(FRONT.map(i=>M.by[i]).filter(Boolean));say('Core first, then out towards the skin.');run(M.order.slice().reverse().filter(i=>M.by[i].off),p=>on(p,true),still?0:420,()=>{say('Back together.');frame()})}
function quiz(){flat();clearTimeout(timer);S.solo=S.sel=null;S.explode=0;syncEx();S.quiz={miss:0,n:0};M.parts.forEach(p=>{p.off=1});bench(shuffle(FRONT.map(i=>M.by[i]).filter(Boolean)));frame();ui();dress();
  say('Build it from the inside out. Which part goes first?')}
function pickPart(id){const p=M.by[id];
  if(S.quiz&&p.off){S.sel=id;if(on(p)){S.quiz.n++;const left=M.parts.filter(q=>q.off).length;if(!left){const m=S.quiz.miss;S.quiz=null;S.speed=Math.max(S.speed,.6);syncSp();say(m?`Built, with ${m} wrong ${m==1?'turn':'turns'}. Run it up.`:'Built without a mistake. Run it up.')}else say(`${nameOf(id)} is in. ${left} to go.`)}else S.quiz.miss++}
  else S.sel=S.sel===id&&!S.solo?null:id;
  if(S.solo&&S.solo!==id)S.solo=id;frame();dress();ui()}
function solo(id){S.solo=id;S.sel=id||S.sel;V.zoom=1;frame();dress();ui()}

/* ---------- interface ---------- */
$('pick').innerHTML=ENGINES.map(e=>`<button data-e="${e.id}"><b>${e.name}</b><span>${e.type}</span></button>`).join('');
$('swap').innerHTML=ENGINES.map(e=>`<button data-e="${e.id}">${e.name}</button>`).join('');
const go=id=>{if(location.hash.slice(1)!==id)history.replaceState(null,'','#'+id);clearTimeout(timer);V.gy=null;V.yaw=.62;V.pitch=.26;load(id);say(M.E.full)};
for(const k of['pick','swap'])$(k).onclick=e=>{const b=e.target.closest('button');if(b)go(b.dataset.e)};
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(ENGINES.some(e=>e.id==h)&&h!==S.id)go(h)});
const syncEx=()=>{$('explode').value=S.explode*100;$('explodeo').textContent=Math.round(S.explode*100)+'%'},syncSp=()=>{$('speed').value=S.speed*100;$('speedo').textContent=Math.round(S.speed*100)+'%';rpm()};
$('speed').oninput=e=>{S.speed=e.target.value/100;syncSp()};
$('explode').oninput=e=>{if(S.explode<.3&&e.target.value>=30)flat();S.explode=e.target.value/100;if(M.parts.some(p=>p.off)&&!S.quiz){M.parts.forEach(p=>p.off=0);clearTimeout(timer)}S.solo=null;$('explodeo').textContent=e.target.value+'%';frame();ui()};
$('cut').onclick=()=>{S.cut=!S.cut;showCut();ui()};
$('air').onclick=()=>{S.air=!S.air;if(S.air){if(!intact()||S.solo){S.quiz=S.solo=null;clearTimeout(timer);M.parts.forEach(p=>p.off=0);S.explode=0;syncEx()}S.cut=true;showCut();if(!S.speed){S.speed=.4;syncSp()}
  say(`For each part through the core, ${M.E.bpr<1?M.E.bpr:M.E.bpr} go${M.E.bpr<1?'es':''} round it.`)}frame();ui()};
$('tint').onclick=()=>{S.tint=!S.tint;dress();ui()};
$('burn').onclick=()=>{S.ab=!S.ab;say(S.ab?'Afterburner lit. The petals open to let the hotter gas out.':'Afterburner off. The petals close.');frame();ui()};
$('strip').onclick=strip;$('mend').onclick=mend;$('quiz').onclick=quiz;
const flat=()=>{V.gy=.3};const zoom=k=>V.zoom=clamp(V.zoom*k,.25,1.8);$('zin').onclick=()=>zoom(.8);$('zout').onclick=()=>zoom(1.25);$('zfit').onclick=()=>{V.zoom=1;V.yaw=.62;V.pitch=.26;frame()};
function rpm(){const E=M.E,L={fan:'Fan',lp:E.gear?'Low-pressure shaft':'Fan and low-pressure shaft',ip:'Intermediate shaft',hp:'High-pressure shaft'};
  $('rpm').innerHTML=['fan','lp','ip','hp'].filter(k=>E.rpm[k]).map(k=>`<span><i style="background:${S.tint?SHAFT[k]:'#c9d2ea'}"></i>${L[k]} ${E.rpmGuess?'about ':''}${num(E.rpm[k]*S.speed)} rpm</span>`).join('')}
function ui(){
  const E=M.E;for(const k of['pick','swap'])$(k).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.e==S.id));
  for(const[k,v]of[['cut',S.cut],['air',S.air&&intact()&&!S.solo],['tint',S.tint],['burn',S.ab]])$(k).setAttribute('aria-pressed',!!v);$('burn').hidden=!E.ab;rpm();
  const p=S.sel&&M.by[S.sel];
  if(p){const T={...PARTS[p.id],...(PARTS_BY_ENGINE[S.id]?.[p.id]||{})},sp=E.gear&&p.id=='fan'?'fan':spoolOf[p.id],f=[];
    if(['fan','lpc','ipc','hpc','hpt','ipt','lpt'].includes(p.id))f.push(['Stages',p.stages.length]);
    if(p.id=='fan')f.push(['Diameter',(E.R*2).toFixed(2)+' m']); if(p.id=='fan'&&E.R>.7)f.push(['Blades',p.stages[0]]);
    if(p.id=='burner'&&E.cans)f.push(['Cans',9]);if(p.id=='gear')f.push(['Ratio','3.0625 to 1']);
    if(sp&&p.id!='gear')f.push(['Top shaft speed',(E.rpmGuess?'about ':'')+num(E.rpm[sp])+' rpm']);
    if(p.id=='shaft')f.push(['Drives',E.gear?'Fan (through the gear) and booster':E.comp.length>1&&E.comp[0][1]=='lp'?'Fan and booster':'Fan']);
    const can=p.off?!M.parts.some(q=>q.off&&q!==p&&q.deps.includes(p.id)):!blockOff(p).length;
    $('info').innerHTML=`<h3>${T.name}</h3><p>${T.is}</p><p class="k">${T.see}</p>${f.length?`<dl>${f.map(x=>`<dt>${x[0]}</dt><dd>${x[1]}</dd>`).join('')}</dl>`:''}<div class="act">${S.quiz?'':`<button id="mv">${p.off?'Put it back':'Take it off'}</button>`}<button id="so">${S.solo?'Show the whole engine':'Look closer'}</button></div>${can||S.quiz?'':`<p class="k">${p.off?'Waiting for ':'Held in place by '}${low(nameOf((p.off?M.parts.filter(q=>q.off&&q!==p&&q.deps.includes(p.id)):blockOff(p))[0].id))}.</p>`}`;
    if($('mv'))$('mv').onclick=()=>{S.solo=null;p.off?(on(p)&&say(`${T.name} is back on.`)):off(p);frame();dress();ui()};$('so').onclick=()=>solo(S.solo?null:p.id);
  }else $('info').innerHTML=`<h3>${E.full}</h3><p>${E.blurb}</p><p class="k">${E.odd}</p><dl>${[['Flies on',E.flies],['Dates',E.year],['Thrust',E.thrustAB?`${num(E.thrust)} lbf, or ${num(E.thrustAB)} with afterburner`:num(E.thrust)+' lbf'],['Bypass ratio',E.bpr+' to 1'],['Pressure ratio',(E.oprGuess?'about ':'')+E.opr+' to 1'],['Fan diameter',(E.R*2).toFixed(2)+' m']].map(x=>`<dt>${x[0]}</dt><dd>${x[1]}</dd>`).join('')}</dl>`;
  const ord=['cowl','duct','fan','gear','fancase','gearbox','lpc','ipc','hpc','burner','hpt','ipt','lpt','shaft','exhaust','ab','nozzle'].filter(i=>M.by[i]);
  $('list').innerHTML=ord.map(i=>`<li><button data-p="${i}" class="${i==S.sel?'on':''}"><i style="background:${SHAFT[E.gear&&i=='fan'?'fan':spoolOf[i]||'still']}"></i>${nameOf(i)}<small>${M.by[i].off?'On the bench':''}</small></button></li>`).join('');
  $('tags').innerHTML=ord.map(i=>`<button data-p="${i}" tabindex="-1" class="${i==S.sel?'on':''}" hidden>${nameOf(i).replace('Low-pressure','LP').replace('High-pressure','HP')}</button>`).join('');
  tagEls=Object.fromEntries([...$('tags').children].map(b=>[b.dataset.p,b]));
}
let tagEls={};for(const k of['list','tags'])$(k).onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=b.dataset.p;pickPart(i);if(k=='list')$('list').querySelector(`[data-p=${i}]`)?.focus({preventScroll:true})};
function tags(){
  const w=stage.clientWidth,h=stage.clientHeight,any=M.parts.some(p=>p.t>.5),wide=w>700,used=[];
  const L=Object.entries(tagEls).map(([i,el])=>{const p=M.by[i],show=!S.solo&&(p.t>.97||(!any&&S.explode>.45)||i==S.sel&&(any||S.explode>.45))&&(wide||i==S.sel);el.hidden=!show;if(!show)return null;
    const up=p.t<.5&&i!='gearbox',r=i=='gearbox'?0:p.r;pv.set(p.mid+p.g.position.x,p.g.position.y+(up?r:i=='gearbox'?p.box[0]:-r),0).project(cam);
    return{el,x:(pv.x+1)/2*w,y:(1-pv.y)/2*h,up,lw:el.offsetWidth}}).filter(Boolean).sort((a,b)=>a.x-b.x);
  for(const o of L){let x=clamp(o.x-o.lw/2,6,w-o.lw-6),y=o.y+(o.up?-40:14),n=0;while(n++<7&&used.some(u=>x<u.x+u.w+4&&x+o.lw+4>u.x&&Math.abs(y-u.y)<28))y+=o.up?-29:29;used.push({x,y,w:o.lw});o.el.style.setProperty('--l',Math.max(0,o.up?o.y-y-26:y-o.y)+'px');o.el.style.setProperty('--x',clamp(o.x-x,4,o.lw-4)+'px');o.el.classList.toggle('dn',!o.up);o.el.style.transform=`translate(${x|0}px,${y|0}px)`}
}

/* ---------- pointer: drag turns, pinch zooms, click selects ---------- */
const ptr=new Map(),ray=new THREE.Raycaster();let moved=0,pinch=0;
const hit=(x,y)=>{const r=canvas.getBoundingClientRect(),q=new THREE.Vector2((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2);cam.updateMatrixWorld();ray.setFromCamera(q,cam);const m=[];
  M.root.traverseVisible(o=>{if(o.isMesh&&o.userData.part&&o.material.role!='flame')m.push(o)});return ray.intersectObjects(m,false)[0]?.object.userData.part.id};
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);if(ptr.size==1)moved=0;pinch=0};
canvas.onpointermove=e=>{const o=ptr.get(e.pointerId);if(!o)return;const dx=e.clientX-o[0],dy=e.clientY-o[1];ptr.set(e.pointerId,[e.clientX,e.clientY]);moved+=Math.abs(dx)+Math.abs(dy);
  if(ptr.size==2){const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom(pinch/d);pinch=d;return}
  if(moved>4){V.gy=null;V.yaw+=dx*-.0075*-1;V.pitch=clamp(V.pitch+dy*.006,-1.2,1.35)}};
canvas.onpointerup=e=>{if(ptr.has(e.pointerId)&&ptr.size==1&&moved<=6){const i=hit(e.clientX,e.clientY);if(i)pickPart(i);else if(S.sel){S.sel=null;S.solo=null;frame();dress();ui()}}ptr.delete(e.pointerId)};
canvas.onpointercancel=e=>ptr.delete(e.pointerId);
canvas.ondblclick=e=>{if(S.quiz)return;const i=hit(e.clientX,e.clientY);if(i)solo(S.solo?null:i)};
canvas.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();zoom(Math.exp(e.deltaY*.008))}},{passive:false});

/* ---------- each frame ---------- */
let last=0,vis=true,T=0;
function tick(dt){
  T+=dt;const E=M.E,k=1-Math.exp(-dt*5);
  // life speed in radians a second, divided by 200
  const om=s=>(E.rpm[s]||0)*TAU/60/200*S.speed*E.dir[s]*dt;
  M.ang.lp+=om('lp');M.ang.hp+=om('hp');M.ang.ip+=E.dir.ip?om('ip'):0;M.ang.fan=-M.ang.lp*32/98;
  for(const p of M.parts){
    const d=p.off?1:0;if(p.t!==d)p.t=still?d:clamp(p.t+Math.sign(d-p.t)*dt/1.15,0,1);
    place(p);p.g.visible=!S.solo||S.solo===p.id;
    for(const s in p.rotors)p.rotors[s].rotation.x=s=='fan'?M.ang.fan+Math.PI/98:M.ang[s];
    // star gears: angle solved so each tooth meets a gap on the sun
    p.stars?.forEach(m=>{const a=m.userData.a;m.rotation.x=a+Math.PI-Math.PI/33+(a-M.ang.lp)*32/33});
    if(p.stars){const m=p.stars[0],b=(0-m.rotation.x)*33/TAU;p.rotors.fan.rotation.x=-(TAU/98)*(b+.5);M.ringOff=p.rotors.fan.rotation.x}
    if(p.flame){const f=S.speed>.02&&!p.off;p.flame.visible=f;p.flame.material.opacity=(.6+.35*S.speed)*(.92+.08*Math.sin(T*23));p.flame.material.emissiveIntensity=1.2}
    if(p.petals){M.open=lerp(M.open,S.ab?1:0,k*.7);p.petals.forEach(q=>{q.h1.rotation.z=-lerp(.55,.24,M.open);q.h2.rotation.z=lerp(.42,.3,M.open)})}
  }
  const f=S.air&&!S.solo&&intact()&&M.parts.every(p=>p.t<.01);flow.m.visible=f;if(f)blow(dt);
  const pl=S.ab&&E.ab&&!S.solo&&intact();plume.visible=!!pl;if(pl){plume.position.x=M.x1-.02;plume.material.uniforms.t.value=T;plume.material.uniforms.k.value=clamp(M.open*1.2,0,1)}
  if(V.gy!==null){V.yaw=still?V.gy:lerp(V.yaw,V.gy,k*.6);if(Math.abs(V.yaw-V.gy)<.002)V.gy=null}V.t.lerp(V.gt,still?1:k*.8);V.d=lerp(V.d,V.gd*V.zoom,still?1:k*.8);eye(V.t,V.d,cam.position);cam.lookAt(V.t);
  if(gl){gl.render(scene,cam);tags()}
}
new IntersectionObserver(e=>vis=e[0].isIntersecting).observe(stage);const ro=new ResizeObserver(()=>{size();drawSec()});ro.observe(stage);
const loop=t=>{const dt=Math.min(.05,(t-last)/1000||0);last=t;if(vis&&!window.LAB.hold)tick(dt);requestAnimationFrame(loop)};

/* ---------- cross-section with temperature and pressure ---------- */
function cycle(E){const e=.2857/.9,t2=288,t3=t2*Math.pow(E.opr,e),tf=t2*Math.pow(E.fpr,e),t4=E.t4,t5=t4-1005/1150*((t3-t2)+E.bpr*(tf-t2)),p4=E.opr*.96,p5=p4*Math.pow(t5/t4,4.48);
  return{t2,t3,tf,t4,t5,p3:E.opr,p4,p5}}
function drawSec(){
  const E=M.E,s=$('sec'),W=Math.max(680,s.parentNode.clientWidth),c=cycle(E),xe=E.mix?(E.end||E.mix)[0]:E.plug,xa=(E.cowl?E.cowl[0]:E.fan.noseX)-.02,sc=(W-24)/(xe-xa+.02),X=x=>12+(x-xa)*sc;
  const top=(E.cowl?E.cowl[1]:M.Ro)*1.04,k=Math.min(sc,250/top),H0=top*k+10,Y=r=>H0-r*k,h=130,Tt=H0+58,Pt=Tt+h+56,H=Pt+h+34;
  const path=(l,i)=>l.map(q=>`${X(q[0]).toFixed(1)},${Y(q[i]).toFixed(1)}`),chan=(l)=>{const n=[];for(let i=0;i<=70;i++){const x=lerp(l[0][0],l[l.length-1][0],i/70);n.push([x,...channelAt(l,x)])}return`M${path(n,1).join('L')}L${path(n,2).reverse().join('L')}Z`};
  let o='';const el=(x,r0,r1,w,col)=>o+=`<rect x="${(X(x)-w*sc/2).toFixed(1)}" y="${Y(r1).toFixed(1)}" width="${Math.max(1.4,w*sc).toFixed(1)}" height="${((r1-r0)*k).toFixed(1)}" fill="${col}"/>`;
  const col={lp:'#e09a00',fan:'#e09a00',ip:'#2f9fd4',hp:'#e8306f'};
  if(E.cowl){const[l,rm,e]=E.cowl;o+=`<path d="M${X(l)},${Y(E.R*1.03)}C${X(l)},${Y(rm*.97)} ${X(l+.2*(e-l))},${Y(rm)} ${X(l+.42*(e-l))},${Y(rm)}S${X(e-.1)},${Y(channelAt(E.bypass,e)[1]*1.04)} ${X(e)},${Y(channelAt(E.bypass,e)[1])}L${X(.5*E.R)},${Y(E.R*1.04)}L${X(l+.1)},${Y(E.R*.99)}Z" fill="var(--line)"/>`}
  o+=`<path d="${chan(E.bypass)}" fill="var(--fill)"/><path d="${chan(E.core)}" fill="var(--line)" opacity=".6"/>`;
  o+=`<path d="M${X(E.fan.noseX)},${Y(0)}Q${X(-.1*E.R)},${Y(E.hub*.9)} ${X(0)},${Y(E.hub)}V${Y(0)}Z" fill="var(--soft)"/>`;
  E.fan.stages.forEach(([x,a,b,,w])=>el(x,a,b,w*1.1,col.lp));
  for(const[,sp,a,b,n]of E.comp)for(let i=0;i<n;i++){const p=(b-a)/n,x=a+p*(i+.27),[r0,r1]=channelAt(E.core,x);el(x,r0,r1,p*.4,col[sp])}
  for(const[,sp,a,b,n]of E.turb)for(let i=0;i<n;i++){const p=(b-a)/n,x=a+p*(i+.74),[r0,r1]=channelAt(E.core,x);el(x,r0,r1,p*.4,col[sp])}
  {const[a,b]=E.burn,[r0,r1]=channelAt(E.core,a+(b-a)*.4);o+=`<rect x="${X(a+.1*(b-a))}" y="${Y(r1-.1*(r1-r0))}" width="${(b-a)*.75*sc}" height="${(r1-r0)*.8*k}" rx="${(r1-r0)*.3*k}" fill="#ff8a3c"/>`}
  o+=`<line x1="12" x2="${W-12}" y1="${H0}" y2="${H0}" stroke="var(--soft)" stroke-dasharray="14 4 3 4"/>`;
  const lf=E.fan.stages[E.fan.stages.length-1],xf=lf[0]+lf[4],[b0,b1]=E.burn,te=E.turb[E.turb.length-1][3],K=v=>num(v-273)+'°C',P=v=>(v<10?v.toFixed(1):Math.round(v))+' atm';
  const st=[[xa,c.t2,1],[-lf[4],c.t2,1],[xf,c.tf,E.fpr],[E.comp[0][2],c.tf,E.fpr],[b0,c.t3,c.p3],[b1,c.t4,c.p4],[E.turb[0][2],c.t4,c.p4],[te,c.t5,c.p5],[xe,c.t5*Math.pow(1/c.p5,.23),1]];
  const chart=(y,i,max,cl,title,f,lab)=>{const yy=v=>y+h-(v-(i==1?273:0))/max*(h-22);o+=`<text x="12" y="${y-8}">${title}</text><line x1="12" x2="${W-12}" y1="${y+h}" y2="${y+h}" stroke="var(--line)"/><path d="M${st.map(q=>X(q[0]).toFixed(1)+','+yy(q[i]).toFixed(1)).join('L')}" fill="none" stroke="${cl}" stroke-width="3" stroke-linejoin="round"/>`;
    for(const[j,dx,dy,an]of lab){const q=st[j];o+=`<circle cx="${X(q[0])}" cy="${yy(q[i])}" r="4.5" fill="${cl}"/><text x="${X(q[0])+dx}" y="${yy(q[i])+dy}" text-anchor="${an}">${f(q[i])}</text>`}};
  chart(Tt,1,c.t4-273,'#f07a1f','Temperature of the core air',K,[[4,-9,-7,'end'],[5,-2,-9,'middle'],[7,9,-7,'start']]);
  chart(Pt,2,c.p3,'var(--key)','Pressure of the core air',P,[[4,-9,2,'end'],[7,9,-9,'start']]);
  const mark=(a,b,t)=>{o+=`<text class="s" x="${X((a+b)/2)}" y="${H-10}" text-anchor="middle">${t}</text>`};mark(E.comp[0][2],E.comp[E.comp.length-1][3],'Compressors');mark(b0,b1,'Burn');mark(E.turb[0][2]+(te-b1)*.45,te+(te-b1)*.35,'Turbines');
  s.setAttribute('viewBox',`0 0 ${W} ${H}`);s.style.height=H+'px';s.innerHTML=o;
  $('secnote').textContent=`${E.full} at take-off, sea level, 15°C. Estimated with a textbook gas-turbine cycle from the engine’s ${E.oprGuess?'estimated':'published'} pressure ratio and its bypass ratio. Makers do not publish turbine inlet temperature, so ${K(c.t4)} is an assumption typical of the engine’s generation.`;
}

/* ---------- comparison ---------- */
{const k=118,base=364;let x=0,o='';const w=ENGINES.map(e=>e.R*2*k),tot=w.reduce((a,b)=>a+b,0)+60,g=(1200-tot)/5.4;x=0;
  o+=`<g fill="#8fdcff" transform="translate(28 ${base-1.75*k})"><circle cx="0" cy="${.12*k}" r="${.115*k}"/><path d="M${-.2*k} ${.42*k}q0-${.13*k} ${.13*k}-${.13*k}h${.14*k}q${.13*k} 0 ${.13*k} ${.13*k}v${.5*k}h-${.08*k}v${.83*k}h-${.1*k}v-${.75*k}h-${.04*k}v${.75*k}h-${.1*k}v-${.83*k}h-${.08*k}z"/></g><text x="28" y="${base+20}" text-anchor="middle">1.75 m</text>`;x=60+g;
  ENGINES.forEach((e,i)=>{const R=e.R*k,cx=x+R,cy=base-R,n=e.fan.stages[0][3],rc=Math.sqrt(e.hub*e.hub+(e.R*e.R-e.hub*e.hub)/(1+e.bpr))*k,h=e.hub*k;
    o+=`<circle cx="${cx}" cy="${cy}" r="${R}" fill="#001f73"/><circle cx="${cx}" cy="${cy}" r="${rc}" fill="#f5b72e"/>`;
    let d='';for(let j=0;j<n;j++){const a=j*TAU/n,q=(r,b)=>`${(cx+Math.cos(a+b)*r).toFixed(1)} ${(cy+Math.sin(a+b)*r).toFixed(1)}`;d+=`M${q(h,0)}Q${q((h+R)/2,.12)} ${q(R,.02)}`}
    o+=`<path d="${d}" fill="none" stroke="#fff" stroke-width="${R>100?1.5:1}" opacity=".8"/><circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#fff" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${h}" fill="#fff"/><text x="${cx}" y="${base+20}" text-anchor="middle">${e.name}</text>`;x+=2*R+g});
  $('sizes').innerHTML=o;
  const tip=e=>e.rpmGuess?null:(e.rpm.fan||e.rpm.lp)*TAU/60*e.R;
  const B=[['Bypass ratio','Parts of air going round the core for each part going through it. More is quieter and cheaper to run, but needs a bigger, heavier pod.',e=>e.bpr,e=>e.bpr+' to 1'],
    ['Take-off thrust','In pounds-force. The gold bar is the F100 with its afterburner lit: a great deal of push from a very narrow engine.',e=>e.thrustAB||e.thrust,e=>num(e.thrustAB||e.thrust)],
    ['Fan tip speed at the shaft limit','Sound travels at about 340 m/s on a mild day at sea level. All four of these tips can pass it, but the geared fan passes it by the least.',tip,e=>tip(e)?num(tip(e))+' m/s':'no figure']];
  $('bars').innerHTML=B.map(([t,d,f,l],i)=>{const m=Math.max(...ENGINES.map(e=>f(e)||0));return`<div><h3>${t}</h3><p>${d}</p>${ENGINES.map(e=>`<div class="bar${i==1&&e.thrustAB?' hot':''}"><span>${e.name}</span><i style="width:${(f(e)||0)/m*100}%"></i><span>${l(e)}</span></div>`).join('')}</div>`}).join('')}

/* ---------- guided experiments ---------- */
const set=(id,o)=>{go(id);Object.assign(S,{cut:true,air:false,tint:true},o.s);V.yaw=o.yaw??.62;V.pitch=o.pitch??.26;syncSp();showCut();S.sel=S.solo=o.solo||null;frame();dress();ui();o.then?.();say(o.say)};
const TRY=[
  ['Watch the air divide','Colour follows temperature. Count how few specks go through the middle, then run the same test on the F100.','Run air through the Trent XWB',()=>set('trent',{s:{air:true,speed:.6},say:'9.6 parts go round for each part through the core.'})],
  ['See the gears mesh','The small sun gear is on the turbine shaft. The outer ring is on the fan. Follow one tooth of each.','Open the PW1100G gearbox',()=>set('gtf',{s:{speed:.25},solo:'gear',yaw:1.25,pitch:.12,say:'Sun in, ring out, a third of the speed and the other way round.'})],
  ['Spot the shaft that turns backwards','On the Trent, the rose core spins against the gold and blue shafts. Slow it down and look at the blade angles: they are mirrored.','Slow the Trent XWB',()=>set('trent',{s:{speed:.2},yaw:.35,say:'Gold and blue one way, rose the other.'})],
  ['Light the afterburner','Look at the back of the F100 and switch it on. The petals open before the plume settles.','Go to the F100 nozzle',()=>set('f100',{s:{speed:1,ab:true},yaw:-.85,pitch:.2,say:'29,100 pounds of thrust, up from 17,800.'})],
  ['Cans against a ring','Early jets burned fuel in separate cans. Look at the nine in the JT8D, then find the single ring in any later engine.','Look at the JT8D cans',()=>set('jt8d',{s:{speed:.5},solo:'burner',yaw:.75,pitch:.3,say:'Nine flame tubes, linked so that one can light the next.'})],
  ['Rebuild one from the bench','All the parts are shuffled. Fit them from the inside out. If you choose too early, it tells you what has to go on first.','Scatter the CFM56',()=>set('cfm56',{s:{},then:()=>quiz(),say:'Build it from the inside out. Which part goes first?'})]];
$('tries').innerHTML=TRY.map((t,i)=>`<div><h3>${t[0]}</h3><p>${t[1]}</p><button data-i="${i}">${t[2]}</button></div>`).join('');
$('tries').onclick=e=>{const b=e.target.closest('button');if(b){TRY[b.dataset.i][3]();stage.scrollIntoView({behavior:still?'auto':'smooth'})}};

window.LAB={S,V,tick,go,strip,mend,quiz,pickPart,solo,off,on,frame,get M(){return M},hold:false,TRY,hit};
const h0=location.hash.slice(1);load(ENGINES.some(e=>e.id==h0)?h0:'cfm56');syncSp();requestAnimationFrame(loop);
}
