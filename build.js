// Turns one entry of ENGINES into Three.js groups, one per removable part.
// Every solid is a revolved outline or an instanced blade, so an engine is described by numbers, not by a model file.
{
const TAU=Math.PI*2, W0=.05, W1=2.15;                 // the wedge that the cutaway removes, as angles from straight up
const V=THREE.Vector3, lerp=(a,b,t)=>a+(b-a)*t;
const inCut=a=>{a=((a%TAU)+TAU)%TAU;return a>W0&&a<W1};
const at=(path,x)=>{                                    // inner and outer radius of a channel at x, eased between key points
  if(x<=path[0][0])return path[0].slice(1); const e=path[path.length-1]; if(x>=e[0])return e.slice(1);
  let i=0; while(path[i+1][0]<x)i++; const p=path[i],q=path[i+1],t=(x-p[0])/(q[0]-p[0]),s=t*t*(3-2*t);
  return [lerp(p[1],q[1],s),lerp(p[2],q[2],s)];
};

// Revolve a closed outline [[x,r],…] around the engine axis from angle a0 to a1
function rev(poly,a0=0,a1=TAU,seg=96){
  let A=0; poly.forEach((p,i)=>{const q=poly[(i+1)%poly.length];A+=p[0]*q[1]-q[0]*p[1]}); if(A<0)poly=poly.slice().reverse();
  poly=poly.filter((p,i)=>{const q=poly[(i+1)%poly.length];return Math.hypot(p[0]-q[0],p[1]-q[1])>1e-6});
  const n=poly.length, N=poly.map((p,i)=>{const q=poly[(i+1)%n],dx=q[0]-p[0],dr=q[1]-p[1],l=Math.hypot(dx,dr);return[dr/l,-dx/l]});
  const pos=[],nor=[],idx=[], m=Math.max(6,Math.round(seg*(a1-a0)/TAU));
  const mixN=(i,j)=>{const a=N[(i+n)%n],b=N[(j+n)%n]; if(a[0]*b[0]+a[1]*b[1]<.75)return a; const x=a[0]+b[0],y=a[1]+b[1],l=Math.hypot(x,y);return[x/l,y/l]};
  for(let i=0;i<n;i++){
    const p=poly[i],q=poly[(i+1)%n],np=mixN(i,i-1),nq=mixN(i,i+1),b=pos.length/3;
    for(let k=0;k<=m;k++){const a=lerp(a0,a1,k/m),c=Math.cos(a),s=Math.sin(a);
      pos.push(p[0],p[1]*c,p[1]*s,q[0],q[1]*c,q[1]*s); nor.push(np[0],np[1]*c,np[1]*s,nq[0],nq[1]*c,nq[1]*s);
      if(k<m){const o=b+k*2; idx.push(o,o+1,o+2,o+2,o+1,o+3)}}
  }
  return geo(pos,nor,idx);
}
function caps(poly,a0,a1){                              // the flat painted faces where the cutaway slices the metal
  const pts=poly.map(p=>new THREE.Vector2(p[0],p[1])), T=THREE.ShapeUtils.triangulateShape(pts,[]), pos=[],nor=[],idx=[];
  for(const [a,sg] of [[a0,-1],[a1,1]]){
    const b=pos.length/3,c=Math.cos(a),s=Math.sin(a);
    pts.forEach(p=>{pos.push(p.x,p.y*c,p.y*s);nor.push(0,-s*sg,c*sg)});
    T.forEach(([i,j,k])=>{const cr=(pts[j].x-pts[i].x)*(pts[k].y-pts[i].y)-(pts[j].y-pts[i].y)*(pts[k].x-pts[i].x);
      (cr>0)===(sg>0)?idx.push(b+i,b+j,b+k):idx.push(b+i,b+k,b+j)});
  }
  return geo(pos,nor,idx);
}
function geo(pos,nor,idx){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  if(nor)g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setIndex(idx);if(!nor)g.computeVertexNormals();return g}

// One aerofoil. w = half its width along the axis; lean = stagger angles at root and tip; sign = which way it leans
function blade({r0,r1,w,lean=[.4,.9],sign=1,bow=.18,th=.09,ns=3,nc=5,wide=()=>1,sweep=()=>0}){
  const pos=[],idx=[],row=2*(nc+1);
  for(let j=0;j<=ns;j++){const t=j/ns,r=lerp(r0,r1,t),k=Math.tan(lerp(lean[0],lean[1],t)),a=w*wide(t);
    for(const side of[1,-1])for(let i=0;i<=nc;i++){
      const u=(1-Math.cos(Math.PI*i/nc))/2,s=2*u-1, slope=-sign*k-2*bow*sign*s, l=Math.hypot(1,slope);
      const h=side*th*a*(1.25-.6*t)*2.6*Math.sqrt(u)*(1-u)/1;
      const x=s*a-h*slope/l+sweep(t)*w, z=-sign*k*s*a+bow*sign*a*(1-s*s)+h/l, ph=z/r;
      pos.push(x,r*Math.cos(ph),r*Math.sin(ph));
    }}
  for(let j=0;j<ns;j++)for(let i=0;i<nc;i++)for(const s of[0,1]){
    const a=j*row+s*(nc+1)+i,b=a+row; s?idx.push(a,b,a+1,a+1,b,b+1):idx.push(a,a+1,b,a+1,b+1,b)}
  const e=ns*row; for(let i=0;i<nc;i++)idx.push(e+i,e+i+1,e+nc+1+i,e+i+1,e+nc+2+i,e+nc+1+i);
  return geo(pos,null,idx);
}

class Part{
  constructor(id,front){this.id=id;this.front=front;this.g=new THREE.Group();this.whole=new THREE.Group();this.cut=new THREE.Group();
    this.g.add(this.whole,this.cut);this.rotors={};this.mats={};this.x=[1e9,-1e9];this.r=0;this.stages=[]}
  mat(role){return this.mats[role]??=Object.assign(new THREE.MeshStandardMaterial({side:THREE.DoubleSide}),{role})}
  see(x0,x1,r){this.x[0]=Math.min(this.x[0],x0);this.x[1]=Math.max(this.x[1],x1);this.r=Math.max(this.r,r)}
  spin(k){if(!this.rotors[k]){this.rotors[k]=new THREE.Group();this.g.add(this.rotors[k])}return this.rotors[k]}
  mesh(geom,role,to){const m=new THREE.Mesh(geom,this.mat(role));m.userData.part=this;to.add(m);return m}
  solid(poly,role,spool){                                // spool given = it turns, so it is never sliced
    poly.forEach(p=>this.see(p[0],p[0],p[1]));
    if(spool)return this.mesh(rev(poly),role,this.spin(spool));
    this.mesh(rev(poly),role,this.whole); this.mesh(rev(poly,W1,W0+TAU),role,this.cut); this.mesh(caps(poly,W1,W0+TAU),'cut',this.cut);
  }
  many(geom,role,list,spool){                            // list of matrices, each with .a = its angle
    const put=(l,to)=>{if(!l.length)return;const m=new THREE.InstancedMesh(geom,this.mat(role),l.length);l.forEach((x,i)=>m.setMatrixAt(i,x));
      m.frustumCulled=false;m.userData.part=this;to.add(m)};
    if(spool)put(list,this.spin(spool)); else{put(list,this.whole);put(list.filter(m=>!inCut(m.a)),this.cut)}
  }
  ring(n,x=0,r=0,off=0){return Array.from({length:n},(_,i)=>{const a=off+i*TAU/n,m=new THREE.Matrix4().makeRotationX(a).multiply(new THREE.Matrix4().makeTranslation(x,r,0));m.a=a;return m})}
  row(o){const w=o.w; this.see(o.x-w,o.x+w,o.r1);
    const g=blade(o); this.many(g,o.role,this.ring(o.n,o.x),o.spool)}
  bolts(n,x,r,s){this.many(new THREE.CylinderGeometry(s,s,s*2.4,6).rotateZ(Math.PI/2),'bolt',this.ring(n,x,r))}
}
const shell=(path,x0,x1,which,off,th,n=14)=>{            // a skin that follows a channel wall
  const a=[],b=[];for(let i=0;i<=n;i++){const x=lerp(x0,x1,i/n),r=at(path,x)[which]+off;a.push([x,r]);b.unshift([x,r+th])}return a.concat(b)};
const smooth=(p,n)=>new THREE.CatmullRomCurve3(p.map(q=>new V(q[0],q[1],0)),false,'centripetal').getPoints(n).map(q=>[q.x,q.y]);
const tube=(x0,x1,r0,r1)=>[[x0,r0],[x1,r0],[x1,r1],[x0,r1]];
const count=(r,w,lean,sol=1.15)=>Math.max(22,Math.min(104,Math.round(TAU*r*sol*Math.cos(lean)/(2*w))));
const disc=(x,w,bore,rim)=>[[x-w*.8,bore],[x+w*.8,bore],[x+w*.7,bore+(rim-bore)*.16],[x+w*.22,bore+(rim-bore)*.36],[x+w*.22,rim-(rim-bore)*.17],[x+w,rim-(rim-bore)*.09],[x+w,rim],[x-w,rim],[x-w,rim-(rim-bore)*.09],[x-w*.22,rim-(rim-bore)*.17],[x-w*.22,bore+(rim-bore)*.36],[x-w*.7,bore+(rim-bore)*.16]];

window.buildEngine=function(E){
  const R=E.R,k=R/.775,ks=Math.sqrt(k),C=E.core,B=E.bypass,sh=E.shaft,parts=[],P=(id,front)=>{const p=new Part(id,front);parts.push(p);return p};
  const long=!E.cowl, fs=E.fan.stages, fanSpool=E.gear?'fan':'lp', fd=E.dir[fanSpool], splitX=C[0][0], lastFan=fs[fs.length-1][0];

  // Outer pod, or full-length bypass duct on the two older layouts
  if(!long){
    const p=P('cowl',1),[lip,rm,end]=E.cowl,q=(end-lip),bi=x=>at(B,x)[1];
    const outer=[[lip,R*1.03],[lip+.012*q,R*1.09],[lip+.05*q,lerp(R*1.09,rm,.5)],[lip+.13*q,lerp(R*1.09,rm,.8)],[lip+.27*q,rm*.995],[lip+.42*q,rm],[lip+.62*q,rm*.975],[lip+.82*q,lerp(rm,bi(end),.5)],[end,bi(end)+.012*k]];
    const inner=[[end,bi(end)]]; for(let i=1;i<=9;i++){const x=lerp(end,.52*k+splitX*.4,i/9);inner.push([x,Math.max(bi(x),R*1.02)+.0*k])}
    inner.push([.5*k+splitX*.4,R*1.13],[-.27*k,R*1.13],[-.28*k,R*1.012],[lip+.16*q*.8,R*.985],[lip+.04*q,R*.99],[lip+.01*q,R*1.0]);
    p.solid([[lip+.01*q,R*1.0]].concat(smooth(outer,44),inner.slice(0,-1)),'cowl');
    p.solid(shell(B,splitX+.32*k,end,0,-.025*k,.022*k).slice(0,30),'vane');
    const e=C[C.length-1],bx=end; p.solid([[bx,B[B.length-1][1]-.003],[e[0]-.15*k,e[2]+.05*k],[e[0]-.15*k,e[2]+.035*k],[bx,B[B.length-1][1]-.025*k]],'vane');
  }else{
    const p=P('duct',1),x1=B[B.length-1][0];
    p.solid(shell(B,splitX+.02,x1,1,.004,.012),'case');
    for(const x of [splitX+.04,lerp(splitX,x1,.33),lerp(splitX,x1,.66),x1-.02]){const r=at(B,x)[1]+.014;p.solid(tube(x-.008,x+.008,r,r+.022),'case');p.bolts(48,x+.012,r+.013,.005)}
  }

  { // Fan
    const p=P('fan',1);
    fs.forEach(([x,r0,r1,n,w],i)=>{
      const big=!long;
      p.row({x,r0:r0-.01*k,r1:r1*.995,n,w,lean:[.22,1.02],sign:fd,bow:.16,th:big?.05:.06,ns:12,nc:8,spool:fanSpool,role:fanSpool+'blade',wide:t=>big?.82+.5*Math.sin(t*2.5)-.12*t:1-.1*t,sweep:t=>big?.55*t*t*t-.28*Math.sin(t*3.14):0});
      p.stages.push(n);
      p.solid(disc(x,w*.72,sh.lp*1.25,r0),fanSpool,fanSpool);
      if(E.fan.snub&&i<2){const rs=lerp(r0,r1,.66);p.solid(tube(x-w*.16,x+w*.16,rs-.004,rs+.004),fanSpool+'blade',fanSpool)}
      if(i)p.solid(tube(fs[i-1][0]+w*.6,x-w*.6,lerp(fs[i-1][1],r0,.5)-.02,lerp(fs[i-1][1],r0,.5)-.005),fanSpool,fanSpool);
    });
    const [x0,h,,,w]=fs[0],nx=E.fan.noseX,prof=[],m=14;
    for(let i=0;i<=m;i++){const t=i/m;prof.push([lerp(nx,x0-w*.72,t),h*Math.pow(t,.72)])}
    p.solid(prof.concat([[x0-w*.72,h-.015*k],[nx+.03*k,.001]]),'nose',fanSpool);
    const pts=[];for(let i=0;i<=60;i++){const t=.1+.62*i/60,a=t*7.5*fd;const r=h*Math.pow(t,.72)+.001*k;pts.push(new V(lerp(nx,x0-w*.72,t)-.001,r*Math.cos(a),r*Math.sin(a)))}
    p.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),90,.011*ks*(long?.6:1),6),'paint',p.spin(fanSpool));
  }

  if(E.gear){ // Star gear: teeth 32 / 33 / 98, so ring ÷ sun = 3.0625
    const p=P('gear',1),x0=.27,d=.17,Rr=.215,Rs=Rr*32/98,Rp=Rr*33/98;
    const teeth=(N,r,inn)=>{const s=[],h=Math.PI*r/N*.62;for(let i=0;i<N;i++)for(const[u,q]of[[-.34,-h],[-.17,h],[.17,h],[.34,-h]]){const a=(i+(inn?0:0)+u)*TAU/N,rr=r+(inn?-q:q);s.push(new THREE.Vector2(-Math.sin(a)*rr,Math.cos(a)*rr))}return s};
    const ext=(shape,x)=>new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false,curveSegments:60}).rotateY(Math.PI/2).translate(x,0,0);
    const hole=(s,r)=>{s.holes.push(new THREE.Path().absarc(0,0,r,0,TAU,true));return s};
    p.mesh(ext(hole(new THREE.Shape(teeth(32,Rs)),.047),x0),'lp',p.spin('lp'));
    const ring=new THREE.Shape().absarc(0,0,Rr+.035,0,TAU);ring.holes.push(new THREE.Path(teeth(98,Rr,true)));p.mesh(ext(ring,x0),'fan',p.spin('fan'));
    p.solid(tube(x0+d*.42,x0+d*.58,Rr+.034,Rr+.05),'fan','fan');
    p.stars=[];const gg=ext(hole(new THREE.Shape(teeth(33,Rp)),.03),x0),pin=new THREE.CylinderGeometry(.027,.027,d+.06,20).rotateZ(Math.PI/2);
    for(let i=0;i<5;i++){const a=i*TAU/5,h=new THREE.Group();h.position.set(0,Math.cos(a)*(Rs+Rp),Math.sin(a)*(Rs+Rp));const s=p.mesh(gg,'star',h);s.userData.a=a;p.stars.push(s);const q=p.mesh(pin,'bolt',h);q.position.x=x0+d/2;p.g.add(h)}
    p.solid([[x0+d+.02,.052],[x0+d+.045,.052],[x0+d+.045,.19],[x0+d+.02,.19]],'case');
    p.see(x0,x0+d+.05,Rr+.05); p.x[0]=x0-.02;
  }

  { // Fan case, exit vanes, frame and splitter
    const p=P('fancase',1),x0=fs[0][0]-fs[0][4]*1.6,x1=long?splitX+.015:.5*k+splitX*.4,t=long?.012:.03*k;
    const wall=[[x0,R*1.008],[x1,Math.max(at(B,x1)[1],R*1.008)],[x1,R*1.02+t],[x0,R*1.02+t]];
    p.solid(wall,'case');
    p.solid(tube(-fs[0][4]*.9,fs[0][4]*1.1,R*1.02+t,R*1.02+t*1.9),'case');
    for(const x of[x0+.012*k,x1-.012*k]){p.solid(tube(x-.01*k,x+.01*k,R*1.02+t,R*1.02+t+.035*ks*(long?.6:1)),'case');p.bolts(long?40:72,x+.014*k,R*1.02+t+.018*ks*(long?.6:1),.006*ks)}
    fs.forEach(([x,r0,r1,n,w],i)=>{const nx=fs[i+1]; if(nx){const xs=(x+nx[0])/2;p.row({x:xs,r0:(r0+nx[1])/2,r1:R*1.012,n:n+8,w:w*.62,lean:[.35,.35],sign:-fd,role:'vane',ns:4});p.solid(tube(xs-w*.5,xs+w*.5,(r0+nx[1])/2-.016,(r0+nx[1])/2),'case')}});
    const bx=splitX+(long?.03:.12*k),[bi,bo]=at(B,bx),ci=at(C,splitX);
    const sx=splitX,ex=long?splitX+.06:splitX+.32*k;          // splitter ring
    p.solid([[sx-.02*k,(ci[1]+bi)/2],[ex,at(B,ex)[0]],[ex,at(B,ex)[0]-.02*k],[sx+.03*k,ci[1]+.012*k]],'case');
    p.row({x:bx,r0:bi*.99,r1:bo*1.0,n:long?48:E.id=='trent'?44:50,w:long?.026:.075*k,lean:[.3,.24],sign:-fd,role:'vane',ns:5});
    const hx=lastFan+fs[fs.length-1][4]*1.1; p.solid([[hx,at(C,splitX)[0]-.03*k],[splitX+.05*k,ci[0]],[splitX+.05*k,ci[0]-.03*k],[hx,at(C,splitX)[0]-.06*k]],'case');
    p.row({x:splitX+.0*k,r0:ci[0]-.01*k,r1:ci[1]+.015*k,n:long?24:36,w:.024*ks*(long?.7:1),lean:[.4,.4],sign:-fd,role:'vane',ns:2});
  }

  { // Accessory gearbox, hung below
    const [x,r,s]=E.gearbox,p=P('gearbox',0),q=s*.1*ks*(long?1.2:1),put=(g,role)=>p.mesh(g,role,p.g);
    const arc=[];for(let i=-6;i<=6;i++)arc.push([i*.09,0]);
    const sg=new THREE.CylinderGeometry(r+q*.9,r+q*.9,q*1.3,24,1,true,0,.1);sg.dispose();
    const seg=[];for(let i=-4;i<=4;i++){const a=Math.PI+i*.105*(.95/Math.max(r,.55));const b=new THREE.BoxGeometry(q*1.4,q*.95,r*.115*(.95/Math.max(r,.55))+q*.05);const m=new THREE.Mesh(b,p.mat('gearcase'));m.position.set(x,Math.cos(a)*(r+q*.35),Math.sin(a)*(r+q*.35));m.rotation.x=a;m.userData.part=p;p.g.add(m)}
    [[-3,.42,1.5],[-1.4,.33,1.2],[.2,.5,1.8],[1.9,.36,1.3],[3.2,.28,1]].forEach(([i,rr,l],j)=>{const a=Math.PI+i*.105*(.95/Math.max(r,.55)),c=put(new THREE.CylinderGeometry(q*rr,q*rr*.92,q*l,24).rotateZ(Math.PI/2),j%2?'case':'bolt');c.position.set(x+(j%2?-1:1)*q*(.7+l/2),Math.cos(a)*(r+q*.4),Math.sin(a)*(r+q*.4));
      const f=put(new THREE.CylinderGeometry(q*rr*1.15,q*rr*1.15,q*.14,24).rotateZ(Math.PI/2),'gearcase');f.position.copy(c.position).setX(x+(j%2?-1:1)*q*.78)});
    const deep=at(C,x)[1]+.05*k,rod=put(new THREE.CylinderGeometry(q*.09,q*.09,Math.max(.03,r-deep),12),'hp');rod.position.set(x-q*.2,-(r+deep)/2,0);
    p.see(x-q*2.6,x+q*2.6,r+q); p.box=[-(r+q*1.1),-deep];
  }

  // Compressors
  E.comp.forEach(([id,sp,x0,x1,n])=>{
    const p=P(id,id!='hpc'),d=E.dir[sp],pt=(x1-x0)/n,bore=id=='hpc'?(sh.ip||sh.lp)*1.3:sp=='ip'?sh.lp*1.35:sh.lp*1.3;
    for(let i=0;i<n;i++){
      const xr=x0+pt*(i+.27),xs=x0+pt*(i+.76),[h,t]=at(C,xr),[hs,ts]=at(C,xs),w=pt*.2,N=count((h+t)/2,w,.75);
      p.row({x:xr,r0:h-.004*k,r1:t*.996,n:N,w,lean:[.5,.95],sign:d,spool:sp,role:sp+'blade',ns:3,nc:4,th:.12});
      p.solid(disc(xr,w*1.15,Math.max(bore,h*.42),h),sp,sp);
      if(i<n-1)p.solid(tube(xr+w,x0+pt*(i+1.27)-w,at(C,xs)[0]-.018*k,at(C,xs)[0]-.007*k),sp,sp);
      p.row({x:xs,r0:hs*1.004,r1:ts+.004*k,n:Math.min(104,N+10),w:w*.95,lean:[.4,.45],sign:-d,role:'vane',ns:2,nc:4,th:.12});
      p.stages.push(N);
    }
    const [a]=at(C,x0+pt*.1),j=id=='hpc'?(sh.ip||sh.lp)*1.3:sp=='ip'?sh.ip:sh.lp*1.25; // cone tying the drum to its shaft
    const cx=id=='hpc'?x1:x0,s=id=='hpc'?1:1;p.solid([[cx-.01*k,at(C,cx)[0]-.02*k],[cx+.004*k,at(C,cx)[0]-.02*k],[cx+.03*k*s,id=='hpc'?sh.hp:j],[cx+.012*k*s,id=='hpc'?sh.hp:j]],sp,sp);
    const th=.014*ks*(long?.7:1);p.solid(shell(C,x0-pt*.1,x1+pt*.08,1,.004*k,th),'case');
    for(const x of[x0-pt*.05,x1])p.solid(tube(x-.007*ks,x+.007*ks,at(C,x)[1]+th,at(C,x)[1]+th+.026*ks),'case'),p.bolts(44,x+.01*ks,at(C,x)[1]+th+.014*ks,.0045*ks);
    if(id=='hpc')for(let i=0;i<Math.min(4,n);i++){const x=x0+pt*(i+.76),r=at(C,x)[1]+th; // variable stator rings
      p.solid(tube(x-.004*ks,x+.004*ks,r+.018*ks,r+.026*ks),'bolt');p.many(new THREE.CylinderGeometry(.003*ks,.003*ks,.022*ks,6),'bolt',p.ring(40,x,r+.01*ks))}
    if(sp=='ip')p.solid(tube(x0,x1+.1,sh.ip*.86,sh.ip),sp,sp);
  });

  { // Combustor
    const p=P('burner',0),[x0,x1]=E.burn,L=x1-x0,[h,t]=at(C,x0+L*.4),th=.012*ks;
    if(E.cans){
      const rc=(h+t)/2,rr=(t-h)*.41,o=[];
      for(const[u,r]of[[0,.3],[.05,.75],[.14,1],[.68,1],[1,.86]])o.push([x0+L*u,rr*r]);
      const can=rev(o.concat(o.slice().reverse().map(q=>[q[0],q[1]-.004])),0,TAU,28),cx=(x,y=0,z=0,a0=0)=>Array.from({length:9},(_,i)=>{const a=a0+i*TAU/9,m=new THREE.Matrix4().makeRotationX(a).multiply(new THREE.Matrix4().makeTranslation(x,rc+y,z));m.a=a;return m});
      p.many(can,'liner',cx(0));
      const holes=[];for(const[u,n,s]of[[.2,12,.6],[.34,8,1.2],[.5,12,.6],[.62,6,1.6]])for(let c=0;c<9;c++)for(let j=0;j<n;j++){const a=c*TAU/9,b=j*TAU/n,m=new THREE.Matrix4().makeRotationX(a).multiply(new THREE.Matrix4().makeTranslation(x0+L*u,rc,0)).multiply(new THREE.Matrix4().makeRotationX(b)).multiply(new THREE.Matrix4().makeTranslation(0,rr*1.004,0)).multiply(new THREE.Matrix4().makeScale(s,1,s));m.a=a;holes.push(m)}
      p.many(new THREE.CylinderGeometry(.0065,.0065,.003,12),'dark',holes);
      p.many(new THREE.CylinderGeometry(.011,.011,rc*.24,12).rotateX(Math.PI/2),'bolt',cx(x0+L*.26,0,0,TAU/18));
      p.many(new THREE.CylinderGeometry(.009,.014,.05,12).rotateZ(Math.PI/2),'bolt',cx(x0-.02));
      p.solid(tube(x0-.03,x1+.02,h-.022,h-.012),'case');
      p.flame=p.mesh(new THREE.TorusGeometry(rc,rr*.4,10,60).rotateY(Math.PI/2).scale(3,1,1),'flame',p.g);p.flame.position.x=x0+L*.5;
    }else{
      const m=(h+t)/2,g=(t-h),a=[],liner=(s)=>{const e=s>0?at(C,x1)[1]:at(C,x1)[0],r=m+s*g*.34,q=[[x0+L*.18,m+s*g*.16],[x0+L*.25,r],[x0+L*.68,r],[x1,e-s*.004*k]];return q.concat(q.slice().reverse().map(c=>[c[0],c[1]+s*.006*k]))};
      p.solid(liner(1),'liner');p.solid(liner(-1),'liner');
      p.solid([[x0+L*.16,m-g*.17],[x0+L*.2,m-g*.17],[x0+L*.2,m+g*.17],[x0+L*.16,m+g*.17]],'liner');
      p.solid([[x0,h-.03*k],[x1,at(C,x1)[0]-.03*k],[x1,at(C,x1)[0]-.018*k],[x0,h-.018*k]],'case');
      const N=E.nozzles;for(const[u,s]of[[.34,1],[.5,1.4],[.62,.8]]){const l=[];for(let i=0;i<N*2;i++){const an=i*TAU/N/2,q=new THREE.Matrix4().makeRotationX(an).multiply(new THREE.Matrix4().makeTranslation(x0+L*u,m+g*.34+.007*k,0)).multiply(new THREE.Matrix4().makeScale(s,1,s));q.a=an;l.push(q)}p.many(new THREE.CylinderGeometry(.0065*k,.0065*k,.003*k,12),'dark',l)}
      p.many(new THREE.CylinderGeometry(.014*ks,.019*ks,.05*ks,14).rotateZ(Math.PI/2),'bolt',p.ring(N,x0+L*.15,m,TAU/N/2));
      p.many(new THREE.CylinderGeometry(.007*ks,.007*ks,t-m+.07*ks,8),'bolt',p.ring(N,x0+L*.08,(t+m)/2+.035*ks,TAU/N/2));
      p.many(new THREE.BoxGeometry(.034*ks,.016*ks,.03*ks),'bolt',p.ring(N,x0+L*.08,t+.06*ks,TAU/N/2));
      p.flame=p.mesh(new THREE.TorusGeometry(m,g*.2,12,90).rotateY(Math.PI/2).scale(L/g*.95,1,1),'flame',p.g);p.flame.position.x=x0+L*.46;
    }
    if(E.cans){const o=[[x0-.02,t+.012],[x0+L*.1,t+.02],[x1,at(C,x1)[1]+.012]];p.solid(o.concat(o.slice().reverse().map(q=>[q[0],q[1]+.008])),'case')}
    else{const o=[[x0-.0*L,at(C,x0-.03*k)[1]+.004*k],[x0+L*.2,t+.012*k],[x0+L*.8,t+.012*k],[x1,at(C,x1)[1]+.014*k]];p.solid(o.concat(o.slice().reverse().map(q=>[q[0],q[1]+th])),'case')}
    for(const x of[x0+.004,x1]){const r=(x<x1?(E.cans?t+.02:at(C,x0)[1]+.02*k):at(C,x1)[1]+.014*k)+th;p.solid(tube(x-.006*ks,x+.006*ks,r-.01*ks,r+.022*ks),'case')}
  }

  // Turbines
  E.turb.forEach(([id,sp,x0,x1,n])=>{
    const p=P(id,0),d=E.dir[sp],pt=(x1-x0)/n;
    for(let i=0;i<n;i++){
      const xs=x0+pt*(i+.25),xr=x0+pt*(i+.74),[h,t]=at(C,xr),[hs,ts]=at(C,xs),w=pt*.2,N=count((h+t)/2,w,.55,id=='hpt'?1.1:1.05);
      p.row({x:xs,r0:hs*.99,r1:ts+.006*k,n:Math.max(30,Math.round(N*.7)),w:w*1.05,lean:[.55,.55],sign:-d,bow:-.35,role:'hot',ns:2,nc:5,th:.16});
      p.row({x:xr,r0:h-.004*k,r1:t*.985,n:N,w,lean:[.1,.65],sign:-d,bow:.55,spool:sp,role:sp+'blade',ns:4,nc:6,th:.14});
      p.solid(disc(xr,w*(id=='hpt'?1.7:1.05),Math.max((sp=='lp'?sh.lp:sp=='ip'?sh.ip:sh.hp)*1.0,h*(id=='lpt'&&i!=Math.floor(n/2)?.55:.3)),h),sp,sp);
      if(id!='hpt')p.solid(tube(xr-w*.8,xr+w*.8,t*.985,t*.985+.006*ks),sp+'blade',sp);
      if(i<n-1)p.solid(tube(xr+w,x0+pt*(i+1.74)-w,at(C,x0+pt*(i+1.25))[0]-.03*ks,at(C,x0+pt*(i+1.25))[0]-.018*ks),sp,sp);
      p.stages.push(N);
    }
    const th=.014*ks*(long?.7:1);p.solid(shell(C,x0,x1,1,.007*k,th),'hotcase');
    for(const x of[x0+.004,x1-.004])p.solid(tube(x-.006*ks,x+.006*ks,at(C,x)[1]+th,at(C,x)[1]+th+.026*ks),'hotcase'),p.bolts(48,x+.009*ks,at(C,x)[1]+th+.016*ks,.0045*ks);
    if(id=='hpt')p.solid(tube(E.burn[0]-.01,x0+pt*.8,sh.hp*.86,sh.hp),'hp','hp');
    if(id=='ipt')p.solid(tube(E.comp[0][3]+.12,x0+pt*.8,sh.ip*.86,sh.ip),'ip','ip');
  });

  { // Low-pressure shaft
    const p=P('shaft',0),l=E.turb[E.turb.length-1],x0=E.gear?.44:fs[0][0]+.02,x1=l[3]-(l[3]-l[2])*.2;
    p.solid(tube(x0,x1,sh.lp*.7,sh.lp),'lp','lp'); p.solid(tube(x1-.05*k,x1,sh.lp,sh.lp*1.3),'lp','lp'); p.solid(tube(x0+.04*k,x0+.09*k,sh.lp,sh.lp*1.25),'lp','lp');
    p.many(new THREE.BoxGeometry(.05*k,.008*ks,.006*ks),'lpblade',p.ring(24,x0+.02*k,sh.lp),'lp');
  }

  { // Exhaust
    const lt=E.turb[E.turb.length-1],x0=lt[3]+.01*k;
    if(!long){
      const p=P('exhaust',0),e=C[C.length-1],c=shell(C,x0,e[0],1,.004*k,.012*ks);p.solid(c,'hotcase');
      const q=[],n=14;for(let i=0;i<=n;i++){const x=lerp(x0,e[0],i/n);q.push([x,at(C,x)[0]])}q.push([lerp(e[0],E.plug,.5),e[1]*.6],[E.plug,.004],[E.plug-.03*k,.002]);
      p.solid(q.concat(q.slice(0,-2).reverse().map(a=>[a[0],Math.max(.002,a[1]-.014*ks)])),'hotcase');
      p.row({x:x0+.07*k,r0:at(C,x0+.07*k)[0]*.99,r1:at(C,x0+.07*k)[1]*1.01,n:14,w:.045*k,lean:[.05,.05],sign:1,bow:.05,role:'hot',ns:3,th:.12});
    }else{
      const e=C[C.length-1],xe=E.ab?E.ab[0]:e[0],p=P('exhaust',0);
      p.solid(shell(C,x0,xe,1,.004,.009),'hotcase');
      const q=[];for(let i=0;i<=8;i++){const x=lerp(x0,e[0],i/8);q.push([x,at(C,x)[0]])}q.push([e[0]+.13,e[1]*.45],[e[0]+.2,.004]);
      p.solid(q.concat(q.slice(0,-1).reverse().map(a=>[a[0],Math.max(.002,a[1]-.01)])),'hotcase');
      p.row({x:x0+.05,r0:at(C,x0+.05)[0]*.99,r1:at(C,x0+.05)[1]*1.01,n:12,w:.032,lean:[.05,.05],sign:1,bow:.05,role:'hot',ns:3,th:.14});
      const bx=B[B.length-1];
      if(!E.ab){const o=[[bx[0],bx[2]+.004],[bx[0]+.15,bx[2]*.98],[E.mix[0],E.mix[2]]];{const u=smooth(o,16);p.solid(u.concat(u.slice().reverse().map(a=>[a[0],a[1]+.012])),'case')}p.solid(tube(bx[0]-.004,bx[0]+.012,bx[2]+.014,bx[2]+.036),'case')}
      else{
        const a=P('ab',0),[a0,a1]=E.ab;a.solid([[a0-.05,bx[2]+.004],[a0+.3,.56],[a1,.545],[a1,.556],[a0+.3,.572],[a0-.05,bx[2]+.016]],'case');
        a.solid([[a0+.1,.5],[a0+.35,.535],[a1-.02,.52],[a1-.02,.524],[a0+.35,.54],[a0+.1,.505]],'liner');
        for(const x of[a0-.04,a0+.3,a0+.8,a1-.01])a.solid(tube(x-.007,x+.007,.556,.592),'case'),a.bolts(48,x+.01,.576,.0045);
        for(const r of[.16,.28,.39])a.solid([[a0+.1,r],[a0+.16,r+.022],[a0+.156,r+.026],[a0+.09,r],[a0+.156,r-.026],[a0+.16,r-.022]],'hot');
        a.many(new THREE.BoxGeometry(.014,.4,.012),'hot',a.ring(12,a0+.1,.29));a.many(new THREE.CylinderGeometry(.005,.005,.42,8),'bolt',a.ring(24,a0+.03,.31,.13));
        const z=P('nozzle',0);z.petals=[];const n=16;
        const plate=(l,w0,w1)=>{const s=.007,g=new THREE.BoxGeometry(l,s,1,1,1,4);const q=g.attributes.position;for(let i=0;i<q.count;i++){const t=q.getX(i)/l+.5,w=lerp(w0,w1,t);const zz=q.getZ(i)*w;q.setX(i,t*l);q.setZ(i,zz);q.setY(i,q.getY(i)-zz*zz*.8)}g.computeVertexNormals();return g};
        const g1=plate(.34,.215,.165),g2=plate(.36,.165,.185);
        for(let i=0;i<n;i++){const t=(i+.5)*TAU/n,arm=new THREE.Group();arm.rotation.x=t;const h1=new THREE.Group();h1.position.set(a1+.02,.55,0);const m1=z.mesh(g1,i%2?'petal':'petal2',h1),h2=new THREE.Group();h2.position.x=.335;z.mesh(g2,i%2?'petal2':'petal',h2);
          const act=z.mesh(new THREE.CylinderGeometry(.008,.008,.2,8).rotateZ(1.75),'bolt',h1);act.position.set(.1,.035,0);h1.add(h2);arm.add(h1);z.g.add(arm);z.petals.push({h1,h2,arm,a:t})}
        z.solid(tube(a1,a1+.025,.548,.585),'case');z.see(a1,a1+.7,.58);
      }
    }
  }

  // What must come off before each part can move
  const ids=parts.map(p=>p.id),has=i=>ids.includes(i),skin=long?'duct':'cowl',c1=E.comp.length>1?E.comp[0][0]:null,rear=E.ab?['nozzle','ab','exhaust']:['exhaust'];
  const dep={fan:long?[]:[skin],gear:['fan'],fancase:['fan','gearbox',has('gear')&&'gear'],gearbox:[skin],hpc:[c1||'fancase','burner'],
    lpt:['exhaust'],shaft:['fan',has('gear')&&'gear','lpt'],ipt:['lpt','shaft'],hpt:[has('ipt')?'ipt':'lpt','shaft'],burner:['hpt'],exhaust:[skin,E.ab&&'ab'],ab:['nozzle'],nozzle:[],cowl:[],duct:E.ab?['ab']:[]};
  if(c1)dep[c1]=['fancase']; 
  parts.forEach(p=>{p.deps=(dep[p.id]||[]).filter(i=>i&&has(i));p.off=0;p.t=0;p.mid=(p.x[0]+p.x[1])/2});
  const order=[];while(order.length<parts.length){const n=['nozzle','ab','cowl','duct','gearbox','fan','gear','fancase',c1,'exhaust','lpt','shaft','ipt','hpt','burner','hpc'].find(i=>i&&has(i)&&!order.includes(i)&&parts.find(p=>p.id==i).deps.every(d=>order.includes(d)));order.push(n)}
  const x0=Math.min(...parts.map(p=>p.x[0])),x1=Math.max(...parts.map(p=>p.x[1])),Ro=Math.max(...parts.map(p=>p.id=='gearbox'?0:p.r));
  const root=new THREE.Group();parts.forEach(p=>root.add(p.g));
  return{E,parts,order,root,x0,x1,Ro,by:Object.fromEntries(parts.map(p=>[p.id,p]))};
};
window.channelAt=at;
}
