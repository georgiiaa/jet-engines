// Field guide: which engine is on the aircraft you are boarding.
{
const $=i=>document.getElementById(i);
// n = fan blades (null where no solid public source was found), d = fan diameter in inches,
// back: two = core sticks out behind the cowl, one = a single long nozzle, saw = saw-tooth edges. dark = carbon-fibre blades with a metal edge
const G={
 cfm7:{name:'CFM56-7B',n:24,d:61,back:'two',flat:1,go:'cfm56',tell:'24 wide metal blades. The bottom of the intake is flattened to clear the ground.'},
 leapb:{name:'LEAP-1B',n:18,d:69.4,back:'saw',dark:1,tell:'18 dark carbon blades with a bright metal front edge. The back of the pod has saw-teeth, which the older 737s lack.'},
 cfm5:{name:'CFM56-5B',n:36,d:68.3,back:'two',tell:'36 slim blades, packed close. At the back you see two exits, with the core and its cone sticking out behind the outer pod.'},
 v25:{name:'IAE V2500',n:22,d:63.5,back:'one',tell:'22 wide blades. The pod is one long smooth tube with a single exit at the back.'},
 leapa:{name:'LEAP-1A',n:18,d:78,back:'two',dark:1,tell:'18 dark carbon blades with a bright metal front edge.'},
 gtf:{name:'PW1100G',n:20,d:81,back:'two',go:'gtf',tell:'20 metal blades, so the fan looks lighter and greyer than the LEAP’s. This is the geared one.'},
 g15:{name:'PW1500G',n:null,d:73,back:'two',tell:'A smaller sister of the PW1100G, also geared. Nothing else is fitted to an A220.'},
 cf8:{name:'CF34-8',n:null,d:46.2,back:'two',tell:'A small fan, barely over a metre across. Under the wing on an Embraer, by the tail on a CRJ.'},
 cf10:{name:'CF34-10E',n:null,d:53,back:'two',tell:'The larger CF34. Nothing else is fitted to an E190 or E195 of the first generation.'},
 rb:{name:'RB211-535E4',n:22,d:74.1,back:'one',tell:'22 wide blades and one long pod with a single exit.'},
 pw2:{name:'PW2037',n:36,d:78.5,back:'two',tell:'36 slim blades. A shorter pod, with the core sticking out behind it.'},
 cf6:{name:'CF6-80C2',n:38,d:93,back:'two',tell:'38 slim blades.'},
 pw94:{name:'PW4000 (94 inch)',n:38,d:94,back:'two',tell:'Also 38 slim blades.'},
 ge90:{name:'GE90',n:22,d:128,back:'two',dark:1,tell:'22 dark, curved carbon blades with a bright front edge. On a 777-300ER the fan is 128 inches across; on a 777-200 it is 123.'},
 t800:{name:'Trent 800',n:26,d:110,back:'two',tell:'26 metal blades.'},
 pw112:{name:'PW4000 (112 inch)',n:22,d:112,back:'two',tell:'22 blades like the GE90, but bare metal instead of dark carbon.'},
 genx:{name:'GEnx-1B',n:18,d:111.1,back:'saw',dark:1,tell:'18 dark carbon blades with a bright metal front edge.'},
 t1000:{name:'Trent 1000',n:20,d:112,back:'saw',tell:'20 bare metal blades.'},
 t700:{name:'Trent 700',n:26,d:97.4,back:'one',tell:'26 wide blades and one long pod with a single exit.'},
 pw100:{name:'PW4000 (100 inch)',n:34,d:100,back:'two',tell:'34 slim blades and a short pod.'},
 t7000:{name:'Trent 7000',n:null,d:112,back:'two',tell:'A close relative of the 787’s Trent 1000. It is the only engine fitted to the A330neo.'},
 xwb:{name:'Trent XWB',n:22,d:118,back:'two',go:'trent',tell:'22 wide metal blades. It is the only engine fitted to the A350.'}
};
const P=[
 ['737-700, -800, -900',['cfm7'],'Always a CFM56-7B. This is the 24-blade engine you already know.'],
 ['737 MAX',['leapb'],'Always a LEAP-1B. Check for the saw-teeth to be sure it is a MAX.'],
 ['A319, A320, A321',['cfm5','v25'],'Count blades: 36 means CFM56, 22 means V2500. Or read the full type code. In A320-214, the first digit after the dash is the engine: 1 is CFM56, 3 is V2500.'],
 ['A320neo, A321neo',['leapa','gtf'],'Look at blade colour first: dark carbon means LEAP, bare metal means Pratt & Whitney. Then count: 18 or 20. In the type code, A320-251N is a LEAP and A320-271N is a Pratt & Whitney.'],
 ['A220',['g15'],'Always a PW1500G.'],
 ['E170, E175',['cf8'],'Always a CF34-8E.'],
 ['E190, E195',['cf10'],'A CF34-10E on the first generation. The newer E2 has a geared Pratt & Whitney with a much bigger 73 inch fan.'],
 ['CRJ700, CRJ900',['cf8'],'Always a CF34-8C, mounted by the tail.'],
 ['757',['rb','pw2'],'An easy one. 22 wide blades means Rolls-Royce, 36 slim blades means Pratt & Whitney.'],
 ['767',['cf6','pw94'],'The hardest pair here: both have 38 blades and nearly the same fan. Don’t trust your eye. Look up the registration.'],
 ['777',['ge90','t800','pw112'],'A 777-300ER is always a GE90. On an older 777-200, count: 26 means Rolls-Royce. If you get 22, dark blades mean GE90 and bare metal means Pratt & Whitney.'],
 ['787',['genx','t1000'],'Both have saw-teeth, so count: 18 dark blades means GEnx, 20 metal blades means Trent 1000.'],
 ['A330',['t700','pw100'],'26 wide blades and a long pod means Trent 700. 34 slim blades means Pratt & Whitney. Some have a third option, the CF6-80E1, which also has a short pod, so confirm that one by registration.'],
 ['A330neo',['t7000'],'Always a Trent 7000.'],
 ['A350',['xwb'],'Always a Trent XWB. The -900 has the one in the 3D view above.']
];

// Front view with the true number of blades; scale is relative to the largest fan shown
function front(g,k=1,nums=false){
  const R=84*k,c=100,h=R*(g.n>30?.33:.27),lip=R*1.13;let o='';
  const L=g.flat?`<path d="M${c-lip} ${c}A${lip} ${lip} 0 1 1 ${c+lip} ${c}C${c+lip} ${c+lip*.72} ${c+lip*.62} ${c+lip*.97} ${c} ${c+lip*.97}S${c-lip} ${c+lip*.72} ${c-lip} ${c}Z" fill="#e7ebf7"/>`:`<circle cx="${c}" cy="${c}" r="${lip}" fill="#e7ebf7"/>`;
  o+=L+`<circle cx="${c}" cy="${c}" r="${R}" fill="#001344"/>`;
  if(g.n){const st=360/g.n,w=st*(g.n>30?.62:.8),q=(r,a)=>{a=(a-90)*Math.PI/180;return`${(c+Math.cos(a)*r).toFixed(1)} ${(c+Math.sin(a)*r).toFixed(1)}`},s=g.n>30?.35:1;
    const m=(h+R)/2,b=`M${q(h*.9,0)}Q${q(m,-7*s)} ${q(R*.985,5*s)}L${q(R*.985,5*s+w)}Q${q(m,w*1.05-5*s)} ${q(h*.9,w*.95)}Z`,e=`M${q(h*.9,0)}Q${q(m,-7*s)} ${q(R*.985,5*s)}`;
    for(let i=0;i<g.n;i++)o+=`<g transform="rotate(${i*st} ${c} ${c})"><path d="${b}" fill="${g.dark?'#39415c':'#b9c3dd'}"/><path d="${e}" fill="none" stroke="#fff" stroke-width="${g.dark?2:1.1}"/></g>`;
    if(nums)for(let i=0;i<g.n;i++){const a=(i*st+w*.55+3*s-90)*Math.PI/180,r=R*.84;o+=`<text x="${c+Math.cos(a)*r}" y="${c+Math.sin(a)*r+3}" text-anchor="middle" font-size="${g.n>30?7.5:10}" font-weight="700" fill="${g.dark?'#ffd86b':'#001344'}">${i+1}</text>`}
  }else o+=`<text x="${c}" y="${c+R*.62}" text-anchor="middle" fill="#cfdaff" font-size="${Math.max(9,11*k)}">count it yourself</text>`;
  const sp=[];for(let i=0;i<=24;i++){const a=i/24*5.2,r=h*(.12+.72*i/24);sp.push(`${(c+Math.cos(a)*r).toFixed(1)} ${(c+Math.sin(a)*r).toFixed(1)}`)}
  o+=`<circle cx="${c}" cy="${c}" r="${h}" fill="#20283f"/><path d="M${sp.join('L')}" fill="none" stroke="#fff" stroke-width="${2.4*k}" stroke-linecap="round"/>`;
  return`<svg viewBox="0 0 200 200" role="img" aria-label="${g.name} seen from the front${g.n?', '+g.n+' fan blades':''}">${o}</svg>`}
// Side view, front on the left: what a window seat behind the wing shows
function side(g){
  const cowl=`fill="#f3f5fb"`,core=`fill="#8b96b8"`;let o='';
  if(g.back=='one')o=`<path d="M205 46L226 50 205 54Z" ${core}/><path d="M14 50C14 26 34 14 70 13C120 12 170 20 208 33V67C170 80 120 88 70 87C34 86 14 74 14 50Z" ${cowl}/>`;
  else{const t=[];if(g.back=='saw'){for(let i=0;i<6;i++){const y=25+i*50/6;t.push(`L${156} ${y.toFixed(1)}L${166} ${(y+25/6).toFixed(1)}`)}t.push('L156 75')}else t.push('L158 25V75');
    o=`<path d="M150 32C176 34 190 37 200 41V59C190 63 176 66 150 68Z" ${core}/><path d="M198 43L228 50 198 57Z" fill="#59658c"/><path d="M14 50C14 24 32 10 66 9C104 8 134 15 156 25${t.join('')}C134 85 104 92 66 91C32 90 14 76 14 50Z" ${cowl}/>`}
  return`<svg viewBox="0 0 240 100" role="img" aria-label="Side of the pod: ${{one:'one long pod with a single exit',two:'short outer pod with the core sticking out behind',saw:'short outer pod with a saw-tooth edge and the core sticking out'}[g.back]}"><path d="M95 12C120 0 170-4 240-6V-30H60Z" fill="#7f9cf5"/>${o}</svg>`}
const cap={one:'One long pod, one exit',two:'Short pod, core sticks out',saw:'Saw-tooth edge'};

let cur=0,nums=false;
function show(i){cur=i;const[p,l,v]=P[i],max=Math.max(...l.map(x=>G[x].d));
  $('planes').querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',j==i));
  $('verdict').textContent=v;
  $('cands').className=l.length<2?'one':'';$('cands').innerHTML=l.map(x=>{const g=G[x];return`<article><div class="pic">${front(g,g.d/max,nums)}${side(g)}<span>${cap[g.back]}</span></div><div class="tx"><h3>${g.name}</h3><p class="cnt">${g.n?`<b>${g.n}</b> blades`:'Blade count not confirmed'}<br>${g.d} inch fan</p><p>${g.tell}</p>${g.go?`<button data-go="${g.go}">Take this one apart in 3D</button>`:''}</div></article>`}).join('')}
$('planes').innerHTML=P.map((p,i)=>`<button data-i="${i}">${p[0]}</button>`).join('');
$('planes').onclick=e=>{const b=e.target.closest('button');if(b)show(+b.dataset.i)};
$('nums').onclick=()=>{nums=!nums;$('nums').textContent=nums?'Hide the blade numbers':'Number the blades in the drawings';show(cur)};
$('cands').onclick=e=>{const b=e.target.closest('[data-go]');if(b){LAB.go(b.dataset.go);$('stage').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}};

/* Practice: a fan on a real aircraft. Wrong answers never share its blade count and colour, so there is always one right answer */
let q=null,right=0,asked=0,lastKey='';const mix=a=>a.map(x=>[Math.random(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
const same=(a,b)=>G[a].n==G[b].n&&!!G[a].dark==!!G[b].dark;
function ask(){
  let i,k;do{i=Math.random()*P.length|0;k=P[i][1][Math.random()*P[i][1].length|0]}while(!G[k].n||k==lastKey||P[i][1].some(o=>o!=k&&same(o,k)));lastKey=k;
  const sib=P[i][1].filter(o=>o!=k&&G[o].n),pool=mix(Object.keys(G).filter(o=>G[o].n&&o!=k&&!same(o,k)&&!sib.includes(o)));
  q={k,i,done:false,opts:mix([k,...sib,...pool].slice(0,3))};
  $('qpic').innerHTML=front(G[k])+side(G[k]);$('qask').textContent=`You are at the gate, looking at ${/^[AE]/.test(P[i][0])?'an':'a'} ${P[i][0].replace(/, ([^,]*)$/,' or $1')}. Which engine is this?`;
  $('qopts').innerHTML=q.opts.map(o=>`<button data-o="${o}">${G[o].name}</button>`).join('');$('qsay').textContent='Count the blades, and look at the back of the pod.';$('qnext').hidden=true}
$('qopts').onclick=e=>{const b=e.target.closest('button');if(!b||q.done)return;q.done=true;asked++;const ok=b.dataset.o==q.k,g=G[q.k];if(ok)right++;
  $('qopts').querySelectorAll('button').forEach(x=>{x.disabled=true;if(x.dataset.o==q.k)x.className='yes';else if(x==b)x.className='no'});
  $('qpic').innerHTML=front(g,1,true)+side(g);$('qsay').textContent=`${ok?'Yes.':`It is the ${g.name}.`} ${g.tell}`;$('qscore').textContent=`${right} of ${asked} right`;$('qnext').hidden=false;$('qnext').focus({preventScroll:true})};
$('qnext').onclick=ask;
show(0);ask();window.SPOT={G,P,show,ask,get q(){return q}};
}
