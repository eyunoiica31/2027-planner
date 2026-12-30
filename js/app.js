{
const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)],{esc,addDays,dow,pad}={pad:n=>String(n).padStart(2,"0"),...Y27};
const main=$("#main"),dlg=$("#dlg");
const localKey=()=>{const d=new Date();return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())};
let today=localKey(),page="",dots=null,lastG="bingo",seen=false,on=0,draft="",skip=false;
const clampW=k=>k<"2026-12-21"?"2026-12-21":k>"2027-12-27"?"2027-12-27":k,monday=k=>clampW(addDays(k,-dow(k)));
const LIM={min:"2026-12-21",max:"2028-01-02"};
const nowM=()=>today<"2027-01-01"?1:today>"2027-12-31"?12:+today.slice(5,7);
const S=Y27.icon;
const I={check:S("check",14),plus:S("plus"),prev:S("left"),next:S("right")};
const{md,MN,DN}=Y27;
/* ---- 讀資料 ---- */
/* 待辦 {t 內容, s 固定是 d, k 哪一天, c 顏色, d 完成日, o 排序}。
   日的事只能從首頁記，沒做完就一直留在今天；打勾以後歸到完成那天 */
const get=id=>store.tasks.get(id),byO=(a,b)=>(a.o||0)-(b.o||0),all=()=>[...store.tasks].map(([id,t])=>({id,...t}));
const open0=()=>all().filter(t=>t.s==="d"&&!t.d&&t.k<=today).sort(byO),tmr=()=>addDays(today,1),next0=()=>all().filter(t=>t.s==="d"&&!t.d&&t.k===tmr()).sort(byO),later0=()=>all().filter(t=>t.s==="d"&&!t.d&&t.k>tmr()).sort((a,b)=>a.k.localeCompare(b.k)||byO(a,b));
const did=()=>[...all().filter(t=>t.d),...goals().filter(g=>g.d).map(g=>({goal:g.i,t:g.text,d:g.d,o:0}))].sort(byO);
const goal=i=>{const g=GOALS[i],o=store.goals.get("g"+i)||{};return{i,big:o.b||g[0],small:o.b||o.l?o.l||"":g[1],text:o.t||g[2],cat:o.c||g[3],m:o.m||g[4],goal:o.g??(g[5]||0),n:o.n||0,d:o.d||"",at:o.at||0}};
/* 照片存成文字，畫面上換成短網址：同一張只轉一次，翻頁時不用重讀幾百 KB 的字 */
const urls=new WeakMap,blobUrl=v=>{let u=urls.get(v);if(!u){const[h,b]=v.p.split(","),s=atob(b),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);u=URL.createObjectURL(new Blob([a],{type:h.slice(5,-7)}));urls.set(v,u)}return u};
const ph=v=>/^data:image\/(?:jpeg|webp);base64,[\w+/=]+$/.test(v.p||"")?blobUrl(v):/^[\w-]+$/.test(v.a||"")?"/_blob/"+v.a:"";
const goals=()=>GOALS.map((_,i)=>goal(i));
const lit=()=>new Set(did().map(t=>t.d));
const LINES=[...Array(5)].flatMap((_,r)=>[[0,1,2,3,4].map(c=>r*5+c),[0,1,2,3,4].map(c=>c*5+r)]).concat([[0,6,12,18,24],[4,8,12,16,20]]);
/* ---- 寫資料 ---- */
const put=(id,t)=>{const{id:_,...d}=t;store.save("tasks",id,d)};
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const saveGoal=(i,p)=>{const o={...store.goals.get("g"+i),...p};store.save("goals","g"+i,o)};
let toastT;const toast=(msg,undo,label="Undo",ms=6000)=>{const t=$("#toast");t.innerHTML=`<span></span>${undo?`<button class="btn">${label}</button>`:""}`;t.firstChild.textContent=msg;t.hidden=false;if(undo)$("button",t).onclick=()=>{undo();t.hidden=true};clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,ms)};
/* 背景抓好新版了：正在用就不打斷，給一個按鈕自己換 */
addEventListener("y27new",()=>{const n=setInterval(()=>{if($("dialog[open]"))return;clearInterval(n);toast("New version ready",()=>location.reload(),"Refresh",30000)},800)});
store.onNote=m=>{const n=$("#note");n.textContent=m;n.hidden=!m};
/* ---- 小元件 ---- */
const rel=k=>k===today?"Today":k===addDays(today,1)?"Tomorrow":k===addDays(today,-1)?"Yesterday":DN[dow(k)].slice(0,3)+", "+md(k);
/* 首頁的一件事：一顆點和一行字 */
const block=t=>`<li class="blk" data-c="${esc(t.c||"study")}"><button class="tick" data-tick="${esc(t.id)}" aria-pressed="false" aria-label="Done: ${esc(t.t)}"><i></i></button><button class="txt" data-edit="${esc(t.id)}"><span>${esc(t.t)}</span>${t.k<today?`<small>From ${rel(t.k).replace(/^Y/,"y")}</small>`:""}</button></li>`;
/* 今天做完的：留在清單最下面，再點一次圓點就放回去 */
const dblock=t=>`<li class="blk dne" data-c="${esc(t.c||"study")}"><button class="tick" ${t.id?`data-tick="${esc(t.id)}"`:`data-ungoal="${t.goal}"`} aria-pressed="true" aria-label="Put back: ${esc(t.t)}"><i></i></button><span class="txt"><span>${esc(t.t)}</span></span></li>`;
const adder=(id,l)=>`<form class="add big" data-add="${id}"><input class="input" aria-label="${l}" placeholder="${l}" maxlength="200" autocomplete="off" enterkeyhint="done"><button class="btn icon" aria-label="Add">${I.plus}</button></form>`;
const goalRow=g=>`<li><button data-goal="${g.i}" aria-pressed="${!!g.d}" data-k="${g.cat}"${g.d?" data-on":""}><i class="bead"></i><span class="${g.d?"done":""}">${esc(g.text||"Not written yet")}</span><small>${g.goal&&!g.d?`${g.n} / ${g.goal}`:MN[g.m-1].slice(0,3)}</small></button></li>`;
const part=(id,h)=>{const e=document.getElementById(id);if(e&&e._h!==h){e._h=h;const f=e.contains(document.activeElement)&&document.activeElement,q=f&&["data-tick","data-edit","data-goal","data-ungoal","data-bingo"].map(a=>f.hasAttribute(a)&&`[${a}="${CSS.escape(f.getAttribute(a))}"]`).find(Boolean);e.innerHTML=h;if(q)$(q,e)?.focus({preventScroll:true})}};
const seg=p=>`<div class="wrap" style="padding-top:var(--space-2)"><nav class="seg" aria-label="Year goals">${[["bingo","Bracelet"],["vision","Vision"],["list","List"]].map(x=>`<a href="#${x[0]}"${x[0]===p?' aria-current="page"':""}>${x[1]}</a>`).join("")}</nav></div>`;
/* 獨立網站還沒有目標時，手鍊和 List 最上面先放匯入 */
const gNone=()=>window.Y27_APP?`<section class="vnone" id="gnone" hidden><h2 class="t-title">No goals on this device</h2><p>Copy your goals text, then tap Paste goals.</p><button class="btn" data-paste>Paste goals</button><label class="btn second filebtn"><input class="vh" data-imp type="file" accept=".json,application/json">Import file</label><input class="input" id="gn-p" data-pastebox type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Paste here" aria-label="Paste goals" hidden></section>`:"";
const noGoals=()=>{const e=$("#gnone"),x=!!e&&!store.goals.size;if(e)e.hidden=!x;return x};
let first=false;
/* 材質字每天換一組 */
const dayV=()=>Math.round(Y27.toT(today)/864e5)%3;
/* ---- 頁面：shell 只在換頁時畫，fill 在資料改變時更新 ---- */
const P={
 today:{shell:()=>`<div class="wrap edge"><section class="dayhero c${+today.slice(5,7)}" style="${Y27.skin(+today.slice(5,7))}"><h1><span class="vh">Today is ${DN[dow(today)]}, ${md(today)}</span><span aria-hidden="true"><small>${MN[today.slice(5,7)-1]}</small>${DN[dow(today)]}</span></h1><p id="tcount"></p><div class="dnum" id="dnum">${Y27.letters(+today.slice(8),dayV())}</div></section></div>
  <div class="wrap todo c${+today.slice(5,7)}" style="${Y27.skin(+today.slice(5,7))}"><h2 class="vh">To do</h2><div class="tabs" role="group" aria-label="Which day">${["Today","Tomorrow","Later"].map((x,i)=>`<button data-on="${i}">${x}</button>`).join("")}</div><div class="sheet">${adder("d","")}<div id="blocks"></div><div id="gym"></div></div></div>`,
  fill(){const c=later0();if(on===2&&!c.length)on=0;const a=open0(),b=next0(),h=did().filter(t=>t.d===today),l=[a,b,c][on],f=$("[data-add] .input");if(!seen)Y27.drawIn($("#dnum"),dayV());seen=true;
   $$("[data-on]").forEach(e=>e.setAttribute("aria-pressed",+e.dataset.on===on));$("[data-on='2']").hidden=!c.length;f.form.hidden=on===2;f.placeholder=on?"Add for tomorrow":"Add for today";f.setAttribute("aria-label",f.placeholder);if(draft&&!f.value)f.value=draft;
   part("gym",on?"":Y27.stamps([{label:"Workout",color:"#b0353a",day:today,done:worked(today),now:dow(today),week:[0,1,2,3,4,5,6].map(i=>worked(addDays(monday(today),i)))},{label:"Movie",kind:"film",img:"st2",color:"#245e55",n:logs("film",bookM()).length},{label:"Book",kind:"book",img:"st3",color:"#4a5596",n:logs("book",bookM()).length}]));
   part("tcount",h.length?`${h.length} done`:"");
   part("blocks",(on===2?[...new Set(l.map(t=>t.k))].map(k=>`<section class="dgrp"><h3>${rel(k)}</h3><ul class="blks">${l.filter(t=>t.k===k).map(block).join("")}</ul></section>`).join(""):l.length?`<ul class="blks">${l.map(block).join("")}</ul>`:h.length&&!on?"":Y27.empty(on?"Nothing for tomorrow yet":"Nothing for today yet"))+(h.length&&!on?`<ul class="blks dns" aria-label="Done today">${h.map(dblock).join("")}</ul>`:""))}},
 books:{shell:()=>`<div class="wrap shelves"><header class="shtop"><h1><span class="vh">2027</span>${Y27.letters("2027",dayV())}</h1></header>${Y27.covers()}<div id="shelf"></div></div>`,
  fill(){const L=lit(),n=[0];for(let m=1;m<13;m++)n[m]=Y27.bookDays(m).filter(k=>L.has(k)||dayPics(k).length).length;part("shelf",Y27.shelf(n));Y27.pushShelf($("#shelf"));if(book){$$(".sp").forEach(e=>e.style.animation="none");$(`.spn[data-book="${book.m}"] .sp`).style.visibility="hidden"}book?.refresh()}},
 list:{shell:()=>seg("list")+`<div class="wrap" style="padding-top:var(--space-4)">${gNone()}<section class="sec"><div><h1 class="t-title">Year goals</h1><p id="ycount"></p></div><div class="cols goalcols" id="ygoals"></div></section>${window.Y27Sync?`<section class="sec" id="sync"></section>`:""}${window.Y27_APP?`<section class="sec"><div><h2 class="t-title">Backup</h2><p class="t-caption">Only to-dos can sync. Everything else lives on this device. Export a copy before you switch phones or clear your browser.</p></div><p class="t-caption" id="bk-i"></p><div class="bk"><button class="btn second" data-bk="out">Export</button><label class="btn second filebtn"><input class="vh" id="bk-in" data-imp type="file" accept=".json,application/json">Import file</label></div><input class="input" id="bk-p" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Or paste a backup here" aria-label="Paste a backup"></section>`:""}</div>`,
  fill(){const g=goals();noGoals();part("ycount",`${g.filter(x=>x.d).length} / 25 done`);
   const Q=window.Y27Sync;if(Q)part("sync",`<div><h2 class="t-title">Google Sheets</h2><p class="t-caption">${Q.on?"Your to-dos sync with a sheet in your Google Drive.":"Sync your to-dos with a sheet in your own Google Drive, so your widget can show them."}</p></div>${Q.text?`<p class="t-caption" role="status">${esc(Q.text)}</p>`:""}<div class="bk"><button class="btn second" data-sync="go">${Q.on?"Sync now":"Connect Google"}</button>${Q.on?`${Q.url?`<a class="btn second" href="${esc(Q.url)}" target="_blank" rel="noopener">Open sheet</a>`:""}<button class="btn quiet" data-sync="off">Disconnect</button>`:""}</div>`);
   if($("#bk-i")){const n=(c,o,m)=>c+" "+(c===1?o:m),at=store.savedAt();$("#bk-i").textContent=`${n(store.goals.size,"goal","goals")}, ${n(store.tasks.size,"to-do","to-dos")}, ${n([...store.meta.keys()].filter(k=>k.startsWith("m-")).length,"movie or book","movies and books")} here.${at?" Last saved "+new Date(at).toLocaleString("en-US",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})+".":""}${navigator.standalone===false?" You’re in Safari. The Home Screen app keeps its own records.":""}`}
   part("ygoals",["Work","Language","World","Money","Life"].map(c=>{const x=g.filter(y=>y.cat===c).sort((a,b)=>a.m-b.m);return`<section data-k="${c}"><h3 class="lab">${c}</h3><ul class="goals">${x.map(goalRow).join("")}</ul></section>`}).join(""))}},
 /* 手鍊：達成一個目標就串一個墜子上去 */
 bingo:{shell:()=>seg("bingo")+`<div class="wrap" style="padding-top:var(--space-2)">${gNone()}<section id="bsec"><h1 class="vh">2027 charm bracelet</h1><div class="bwrap" id="bw"><div id="brace" aria-hidden="true"></div><div class="brace-c" id="bmid" aria-live="polite"></div></div><p class="b3h"><span id="b3t" class="off">Drag to turn, pull to bend, pinch to zoom</span><button type="button" id="b3r" class="btn quiet off" data-b3>Reset view</button></p><h2 class="t-heading" id="lhead"></h2><ul class="loose" id="loose"></ul></section></div>`,
  fill(){$("#bsec").hidden=noGoals();const g=goals(),on=g.filter(x=>x.d).sort((a,b)=>(a.at||0)-(b.at||0)||a.d.localeCompare(b.d)||a.i-b.i),off=g.filter(x=>!x.d);
   part("brace",Y27.bracelet(on.map(x=>x.i)));
   if(!noGoals()){const seen=()=>{try{return localStorage.getItem("y27-b3")}catch{return 1}};let f0=-1,a0=null;Y27.wear($("#bw"),on.map(x=>x.i),{ontouch(){$("#b3t")?.classList.add("off");try{localStorage.setItem("y27-b3","1")}catch{}},onview({face,away}){const f=Math.round(face*50)/50;if(f!==f0&&$("#bmid"))$("#bmid").style.opacity=f0=f;if(away!==a0&&$("#b3r")){a0=away;$("#b3r").classList.toggle("off",!away);if(!away)$("#b3t").classList.toggle("off",!!seen());else $("#b3t").classList.add("off")}}})}
   part("bmid",`<b><span class="vh">${on.length}</span>${Y27.letters(on.length,dayV()+1)}</b><span>of 25 charms</span>`);
   $("#lhead").textContent=off.length?"Still to earn":"All 25 earned";
   part("loose",off.map(x=>`<li><button data-bingo="${x.i}" aria-label="${esc(x.text||"Not written yet")}, mark done"><i style="--r:${(x.i*47)%30-15}deg">${Y27.charm(x.i)}</i><span>${esc(x.text||"Not written yet")}${x.goal&&x.n?`<br>${x.n} / ${x.goal}`:""}</span></button></li>`).join(""))}},
 vision:{shell:()=>seg("vision")+`<div class="wrap" style="padding-top:var(--space-2)"><h1 class="vh">Vision board</h1><div class="vision" id="vis"></div>${window.Y27_APP?`<img class="vpic" id="vpic" src="vision.webp" width="1290" height="2757" alt="Vision board collage for 2027" hidden onerror="this.dataset.bad=1;this.hidden=true;document.getElementById('vnone').hidden=false">`:""}<section class="vnone" id="vnone" hidden><h2 class="t-title">No photos on this device</h2><p>Photos stay on the device where you add them. Import your photo file to bring the whole board here.</p>${window.Y27_APP?`<label class="btn filebtn"><input class="vh" data-imp type="file" accept=".json,application/json">Import photo file</label>`:""}<button class="btn second" data-ph="next">Choose photos</button></section></div>`,
  fill(){const L=board(),bg=!!L.own;$("#vis").style.cssText=`aspect-ratio:100/${L.H}${bg?";background:var(--pal-seashell)":""}`;part("vis",boardHTML(L));$("#vis").hidden=!L.any;const v=$("#vpic"),pic1=!L.ok.every(Boolean)&&!!v&&!v.dataset.bad;if(v){v.hidden=!pic1;if(pic1)$("#vis").hidden=true}$("#vnone").hidden=L.any||pic1}}
};
/* ---- 換頁 ---- */
const go=h=>{if(location.hash==="#"+h)route();else location.hash=h};
requestAnimationFrame(()=>Y27.glass($("#nav .tabs")));
/* 書：網址 #book-3 打開三月，#book-2027-03-18 直接翻到那天，#books 放回書架 */
/* 一天三張：d日期、d日期-2、d日期-3 */
let book=null;const daySlots=k=>["","-2","-3"].map(x=>"d"+k+x),dayPics=k=>daySlots(k).map((s,i)=>({s:i,u:ph(store.vision.get(s)||{})})).filter(x=>x.u);
const bookDay=k=>({items:did().filter(t=>t.d===k).map(t=>t.t),photos:dayPics(k),add:k<=today,gym:worked(k)});
/* 電影、書、運動。記一筆，年度目標的數字跟著動，滿了自動串上珠子 */
const worked=k=>!!(store.meta.get("w"+k)||{}).n,mon0=k=>addDays(k,-dow(k)),weekN=k=>{let n=0;for(let i=0;i<7;i++)n+=worked(addDays(mon0(k),i));return n};
const logs=(kind,m)=>[...store.meta].filter(([k,v])=>k.startsWith("m-")&&v&&v.k===kind&&(!m||v.m===m)).map(([id,v])=>({id,...v,day:logDay(v),img:ph(store.vision.get("p"+id)||{})})).sort((a,b)=>a.o-b.o);
const GK={film:/電影|影集|movie|film/i,book:/本書|讀書|book/i,gym:/運動.*週|週.*運動|workout/i},auto=kind=>goals().filter(g=>g.goal&&GK[kind].test(g.text));
const bump=(kind,by)=>{let won="";if(by)for(const g of auto(kind)){const n=Math.max(0,g.n+by),o=store.goals.get("g"+g.i)||{};if(n>=g.goal&&!g.d){saveGoal(g.i,{n,d:today,at:Date.now(),auto:1});won=g.text}else if(n<g.goal&&g.d&&o.auto)saveGoal(g.i,{n,d:"",at:0,auto:0});else saveGoal(g.i,{n})}if(won)Y27.confetti(innerWidth/2,innerHeight/3);return won};
const say=(msg,won,undo)=>toast(won?"Goal reached, charm added":msg,undo);
const setGym=(k,v)=>{const a=weekN(k)>1;store.save("meta","w"+k,v?{n:1}:null);return bump("gym",(weekN(k)>1)-a)};
const gym=k=>{const v=!worked(k),won=setGym(k,v);say(v?"Workout stamped":"Stamp removed",won,()=>setGym(k,!v))};
const picData=async x=>{const o=await shrink(x),d=window.Y27_APP?{p:await new Promise((r,j)=>{const q=new FileReader;q.onload=()=>r(q.result);q.onerror=j;q.readAsDataURL(o)})}:{a:(await(await claude.use("assets")).upload(o)).id};return{...d,r:o.ratio}};
const savePic=async(id,x)=>{Y27.busy=true;try{store.save("vision",id,await picData(x))}finally{Y27.busy=false}};
/* 首頁記的電影和書收進今天那本 */
const bookM=()=>today<"2027"?1:today>"2027-12-31"?12:+today.slice(5,7);
/* 哪天看完的。舊資料沒有記，用新增的那天，限制在那個月裡 */
const logDay=v=>{if(v.d)return v.d;const K=Y27.bookDays(v.m),k=Y27.toKey?Y27.toKey(new Date(v.o||0)):"";return k<K[0]?K[0]:k>K[K.length-1]?K[K.length-1]:k};
const editLog=(kind,id)=>{const v=id?store.meta.get(id):null;if(id&&!v)return;const nw=!v;kind=v?v.k:kind;const m=v?v.m:book?book.m:bookM(),film=kind==="film",nid=id||"m-"+newId();let r=v?Y27.score(v):0,file=null;const K=Y27.bookDays(m),hi=K[K.length-1]<today?K[K.length-1]:today;let day=v?logDay(v):today>=K[0]&&today<=hi?today:hi;
 sheet(film?"Movie or show":"Book",`<div class="logf"><label class="slot"><input class="vh" id="f-f" type="file" accept="image/*"><img id="log-pic" alt="" hidden><span id="f-s"></span></label><div>${field("Title",'<input class="input" id="f-t" maxlength="80" required autocomplete="off">')}<div class="rate" style="--rc:${Y27.PGC[m-1]}" ><label class="rn"><input id="f-r" inputmode="decimal" autocomplete="off" maxlength="4" placeholder="–" aria-label="Score out of 10"><span>/ 10</span></label><div class="rs" id="f-s5" role="slider" tabindex="0" aria-label="Score" aria-valuemin="0" aria-valuemax="10"></div></div></div></div><div id="f-w"></div>`,nw?"":'<button type="button" class="btn quiet" id="f-del">Delete</button>',()=>{const t=$("#f-t").value.trim();if(!t)return false;store.save("meta",nid,{k:kind,t,r,m,d:day,o:v?v.o:Date.now()});const won=nw?bump(kind,1):"";if(file)savePic("p"+nid,file).catch(()=>toast("Couldn’t add that photo. Try a JPG or PNG."));say(nw?film?"Movie added":"Book added":"Saved",won,nw?()=>{store.save("meta",nid,null);store.save("vision","p"+nid,null);bump(kind,-1)}:()=>store.save("meta",nid,v))});
 $("#f-t").value=v?v.t:"";Y27.picker($("#f-w"),{type:"date",label:film?"Watched":"Finished",value:day,min:K[0],max:hi,onChange:x=>day=x||day});const N=$("#f-r"),T=$("#f-s5"),out=()=>r?String(r):"",show=()=>{T.innerHTML=Y27.stars(m,r);T.setAttribute("aria-valuenow",r)},set=x=>{r=Math.max(0,Math.min(10,Math.round(x*10)/10));N.value=out();show()};
 /* 打 85 就是 8.5 */
 N.oninput=()=>{let x=N.value.replace(/[,，。]/g,".").replace(/[^\d.]/g,"").replace(/^(\d*\.\d?).*$/,"$1");if(+x>10)x=x.startsWith("10")?"10":x[0]+"."+x[1];if(x!==N.value)N.value=x;r=Math.min(10,Math.round((parseFloat(x)||0)*10)/10);show()};N.onblur=()=>N.value=out();N.onfocus=()=>N.select();
 const at=e=>{const b=T.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*10;set(x<.4?0:Math.ceil(x*2)/2)};T.onpointerdown=e=>{T.setPointerCapture(e.pointerId);at(e)};T.onpointermove=e=>{if(T.hasPointerCapture(e.pointerId))at(e)};T.onkeydown=e=>{const d={ArrowRight:.1,ArrowUp:.1,ArrowLeft:-.1,ArrowDown:-.1}[e.key];if(d){e.preventDefault();set(r+d)}};set(r);
 const pic=u=>{$("#log-pic").hidden=!u;if(u)$("#log-pic").src=u;$("#f-s").textContent=u?film?"Change poster":"Change cover":film?"Add poster":"Add cover"};pic(id?ph(store.vision.get("p"+id)||{}):"");
 $("#f-f").onchange=e=>{const f=e.target.files[0];if(!f)return;file=f;const u=URL.createObjectURL(f);$("#log-pic").onload=()=>URL.revokeObjectURL(u);pic(u)};
 if(!nw)$("#f-del").onclick=()=>{const p=store.vision.get("p"+id);dlg.close();store.save("meta",id,null);if(p)store.save("vision","p"+id,null);bump(kind,-1);toast("Deleted",()=>{store.save("meta",id,v);if(p)store.save("vision","p"+id,p);bump(kind,1)})}};
const showBook=arg=>{const k=/^202[67]-\d\d-\d\d$/.test(arg)?arg:"",m=k?k<"2027"?1:+k.slice(5,7):+arg;if(!(m>=1&&m<=12))return;if(book)return;const from=()=>$(`.spn[data-book="${m}"] .sp`);main.inert=$("#nav").inert=true;book=Y27.openBook({m,from,today,day:bookDay,log:logs,canLog:m=>m<=nowM()||today>="2027-12-31",year:k=>{const g=auto(k)[0];return g?`${g.n} / ${g.goal}`:String(logs(k).length)},goal:Y27.bookDays(m).includes(k)?k:"",onBack:()=>go("books")})};
const shutBook=()=>{const b=book;if(!b)return;main.inert=$("#nav").inert=false;b.close().then(()=>{if(book===b)book=null;$(`.spn[data-book="${b.m}"]`)?.focus({preventScroll:true})})};
const route=()=>{const inp=$("[data-add=d] .input");if(inp)draft=inp.value;let[p,...r]=location.hash.slice(1).split("-");const arg=r.join("-");
 if(p==="book"&&page==="books"){showBook(arg);return}if(p==="books"&&page==="books"&&book){shutBook();return}if(book){book.kill();book=null;main.inert=$("#nav").inert=false}const want=p==="book"?arg:"";if(want)p="books";if(p==="goals")p=lastG;if(["cal","year","month","week"].includes(p))p="books";if(!P[p])p="today";
 page=p;const th=p==="today"?+today.slice(5,7):0,tab={bingo:"goals",vision:"goals",list:"goals"}[p]||p;if(tab==="goals"){lastG=p;document.body.dataset.theme=p==="vision"?"vision":"bingo"}else if(th)document.body.dataset.theme="m"+pad(th);else delete document.body.dataset.theme;
 $$("#nav a[data-p]").forEach(a=>a.dataset.p===tab?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"));
 main.innerHTML=P[p].shell();P[p].fill();scrollTo(0,0);if(want)setTimeout(()=>page==="books"&&showBook(want),700)};
let q=0;store.onChange=()=>{window.Y27Sync?.changed();if(!page||q)return;q=requestAnimationFrame(()=>{q=0;P[page].fill()})};
/* 登入過期：待辦沒在同步，直接在畫面上說，一按就登入 */
addEventListener("y27ask",()=>setTimeout(()=>toast("To-dos aren’t syncing",()=>Y27Sync.go(),"Sign in",15000),600));
addEventListener("y27sync",()=>{if(page==="list")P.list.fill()});
/* ---- 對話框 ---- */
const sheet=(title,body,buttons,save,ok="Save")=>{dlg.className="psheet";dlg.innerHTML=`<form><header class="sh"><button type="button" class="sh-x" data-close>Cancel</button><h2 id="dt"></h2>${ok?`<button class="btn icon ok" aria-label="${ok}">${S("check")}</button>`:""}</header>${body}${buttons?`<div class="row">${buttons}</div>`:""}</form>`;$("#dt").textContent=title;$("form",dlg).onsubmit=e=>{e.preventDefault();if(save()!==false)dlg.close()};/* 打開時焦點放在面板本身，不要自動框住 Cancel */dlg.tabIndex=-1;dlg.showModal();if(!dlg.contains(document.activeElement)||document.activeElement.matches(".sh-x"))dlg.focus({preventScroll:true})};
const field=(l,h)=>`<label class="field"><span class="vh">${l}</span>${h.replace(" class=",` placeholder="${l}" class=`)}</label>`;
/* 拿起一個墜子來看：可以轉一圈。目標的墜子可以從這裡拿下來 */
/* 往下拖標題列可以收起表單 */
{let y=null,dy=0;dlg.addEventListener("pointerdown",e=>{if(true&&e.target.closest(".sh")&&!e.target.closest("button")){y=e.clientY;dy=0;dlg.setPointerCapture(e.pointerId)}});
 dlg.addEventListener("pointermove",e=>{if(y===null)return;dy=Math.max(0,e.clientY-y);dlg.style.transform=`translateY(${dy}px)`});
 const end=()=>{if(y===null)return;y=null;dlg.style.transform="";if(dy>96)dlg.close()};dlg.addEventListener("pointerup",end);dlg.addEventListener("pointercancel",end)}
/* 新增：打字按 Enter 就好，沒有別的欄位。游標留著，可以接著記下一件 */
const add=f=>{const x=$(".input",f),v=x.value.trim();if(!v)return x.focus();const[s,k]=f.dataset.add.split("|"),id=newId();x.value=draft="";
 put(id,{t:v,s,k:s==="d"?on?addDays(today,1):today:k,c:Y27.CATS[store.tasks.size%5][0],d:"",o:Date.now()})};
/* 每一頁的「＋」都帶回今天，把鍵盤打開 */
const openNew=()=>{if(page!=="today"){skip=true;location.hash="today";route()}if(on===2){on=0;P.today.fill()}const x=$("[data-add=d] .input");x.focus({preventScroll:true});x.scrollIntoView({block:"center"})};
const setDone=(id,v)=>{const t=get(id);if(t)put(id,{...t,d:v})};
const tick=(id,b)=>{const t=get(id);if(!t)return;if(t.d){setDone(id,"");toast(t.s==="d"?t.k>tmr()?"Back on "+rel(t.k):t.k>today?"Back on tomorrow’s list":"Back on today’s list":"Not done yet",()=>put(id,t));return}
 const fin=()=>{setDone(id,today);toast("Done",()=>put(id,t))},li=b.closest(".blk");if(!li||li.classList.contains("go"))return li?0:fin();if(matchMedia("(prefers-reduced-motion:reduce)").matches)return fin();li.classList.add("go");setTimeout(()=>li.classList.add("off"),420);setTimeout(fin,700)};
/* 點一個墜子：完成，飛到手鍊上，撒紙片。改內容到 List */
const stampGoal=(i,b)=>{const g=goal(i),o=store.goals.get("g"+i)||null;if(!g.text){toast("This goal is empty");return}const R=b.getBoundingClientRect();saveGoal(i,{d:today,at:Date.now()});scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});Y27.confetti(R.left+R.width/2,R.top+30);toast("Charm added",()=>o?store.save("goals","g"+i,o):saveGoal(i,{d:"",at:0}))};
const unGoal=i=>{const o=store.goals.get("g"+i);saveGoal(i,{d:""});toast("Goal not done yet",()=>store.save("goals","g"+i,o))};
const editTask=id=>{const t=get(id);if(!t)return;let k=t.k,dd=null;const day=t.s==="d"&&!t.d;
 sheet(t.d?"Done":t.s==="d"?"To do":t.s==="w"?"Week goal":"Month goal",field("What to do",'<textarea class="input" id="f-t" rows="1" maxlength="200" required></textarea>')+(day?`<div class="seg" role="group" aria-label="Which day">${["Today","Tomorrow"].map((x,i)=>`<button type="button" data-k="${i}">${x}</button>`).join("")}</div><div id="p-k"></div>`:"")+(t.d?'<div id="p-d"></div>':""),(t.d?'<button type="button" class="btn second" id="f-un">Not done yet</button>':"")+'<button type="button" class="btn quiet" id="f-del">Delete</button>',()=>{const v=$("#f-t").value.trim(),cur=get(id);if(!v)return false;if(cur)put(id,{...cur,t:v,k,d:dd?dd.value:cur.d})});
 $("#f-t").value=t.t;if(t.d)dd=Y27.picker($("#p-d"),{type:"date",label:"Done on",value:t.d,min:LIM.min,max:today});
 if(day){const show=()=>$$("[data-k]",dlg).forEach(b=>b.setAttribute("aria-pressed",(k<=today?0:k===tmr()?1:2)===+b.dataset.k));const kp=Y27.picker($("#p-k"),{type:"date",label:"Day",value:k<today?today:k,min:today,max:LIM.max,onChange:v=>{k=v===today&&t.k<=today?t.k:v;show()}});$$("[data-k]",dlg).forEach(b=>b.onclick=()=>{k=+b.dataset.k?tmr():t.k<=today?t.k:today;kp.set(k<today?today:k);show()});show()}
 else if(t.d)$("#f-un").onclick=()=>{dlg.close();tick(id)};
 $("#f-del").onclick=()=>{dlg.close();store.save("tasks",id,null);toast("Deleted",()=>put(id,t))}};
/* 點一個目標：直接完成。要數次數的加 1，數滿才完成；電影、書、運動自己會數 */
const tapGoal=(i,b)=>{const g=goal(i),o=store.goals.get("g"+i)||null,back=()=>store.save("goals","g"+i,o);if(!g.text)return;if(g.d)return unGoal(i);const k=["film","book","gym"].find(k=>g.goal&&GK[k].test(g.text));
 if(k)return toast({film:"Counts movies from your monthly pages",book:"Counts books from your monthly pages",gym:"Counts weeks with two workouts"}[k]);
 const n=g.goal?g.n+1:g.n;if(g.goal&&n<g.goal){saveGoal(i,{n});return toast(`${n} of ${g.goal}`,back)}
 const R=b.getBoundingClientRect();saveGoal(i,{n,d:today,at:Date.now()});Y27.confetti(R.left+24,R.top);toast("Charm added",back)};
/* 手機照片原尺寸很大，解開一張就要上百 MB：交給 <img> 解碼，縮小後馬上放掉；讀不到再換另一種方法試一次 */
const viaImg=async f=>{const u=URL.createObjectURL(f),i=new Image;try{i.src=u;await i.decode();return[i,i.naturalWidth,i.naturalHeight,()=>{i.src="";URL.revokeObjectURL(u)}]}catch(e){URL.revokeObjectURL(u);throw e}},viaBmp=async f=>{const b=await createImageBitmap(f);return[b,b.width,b.height,()=>b.close()]};
const shrink=async f=>{const[b,w,h,free]=await viaImg(f).catch(()=>viaBmp(f)),k=Math.min(1,1200/Math.max(w,h)),c=document.createElement("canvas");
 try{c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));c.getContext("2d").drawImage(b,0,0,c.width,c.height);free();const ratio=+(c.height/c.width).toFixed(3),o=await new Promise((r,x)=>c.toBlob(o=>o?r(o):x(Error("blob")),"image/jpeg",.84));return Object.assign(o,{ratio})}finally{c.width=c.height=0}};
/* Vision 板子：自己排過就用自己的位置，不然用預設排法。單位是板寬的 1% */
const shipped=i=>window.Y27_APP?"":`photos/${i}.webp`,pic=i=>{const v=store.vision.get("v"+i)||{};return ph(v)||(v.off?"":shipped(i))};
const board=()=>{const R=BOARD.r.map((r,i)=>{const v=store.vision.get("v"+i)||{};return ph(v)&&v.r>.2&&v.r<5?v.r:r}),L=Y27.collage(BOARD,R),ok=BOARD.r.map((_,i)=>pic(i));let own=null;
 try{const o=JSON.parse((store.meta.get("board")||{}).j||"null"),n=a=>a.every(Number.isFinite);if(o&&o.p.length<=R.length&&o.p.every(n)&&n(o.y)){for(let i=o.p.length;i<R.length;i++){const p=L.P[i];o.p.push([p[0],p[1]*o.H/L.H,p[2],p[4]])}own=o}}catch{}
 const y=own?own.y:[BOARD.yr[0],BOARD.yr[1]*L.H/100,BOARD.yr[2],90];
 return{H:own?own.H:L.H,own,no:!!(own?own.no:BOARD.no),any:ok.some(Boolean),ok,R,over:L.over,y:[...y],P:(own?own.p.map(([x,y,w,z],i)=>[x,y,w,w*R[i],z]):L.P.map(p=>[...p]))}};
const pc=(n,t)=>(n/t*100).toFixed(3)+"%",at=(p,H)=>`left:${pc(p[0],100)};top:${pc(p[1],H)};width:${pc(p[2],100)};height:${pc(p[3],H)};z-index:${p[4]}`;
const boardHTML=L=>L.P.map((p,i)=>{const ok=L.ok[i],c=L.over.has(i);return(c||L.own)&&!ok?"":`<button class="ph${c?" c":""}" data-ph="${i}" aria-label="Photo ${i+1}, ${ok?"change":"add"}" style="${at(p,L.H)}">${ok?`<img src="${ok}" alt="" draggable="false">`:""}</button>`}).join("")+`<p class="yr"${L.no?" hidden":""} aria-hidden="true" style="left:${L.y[0]}%;top:${pc(L.y[1],L.H)};width:${L.y[2]}%;z-index:${L.y[3]}"></p>`;
/* 一次可以選很多張：第一張放進點到的那格，其他依序放進空格 */
const editPhoto=i=>{const next=i<0;if(next)i=Math.max(0,BOARD.r.findIndex((_,k)=>!pic(k)));const id="v"+i,v=store.vision.get(id)||{},has=pic(i)&&!next;
 sheet(has?"Change photo":"Add photos",'<div><label class="btn second filebtn"><input class="vh" id="f-f" type="file" accept="image/*" multiple>Choose photos</label></div><p class="t-caption" id="f-s" role="status">Pick one, or several to fill the empty spots.</p>',has?'<button type="button" class="btn quiet" id="f-del">Remove photo</button>':"",()=>{const fs=[...$("#f-f").files];if(!fs.length)return;
  const s=$("#f-s"),b=$(".ok",dlg),free=BOARD.r.map((_,k)=>k).filter(k=>k!==i&&!pic(k)),to=[i,...free];b.disabled=true;(async()=>{let bad=0,n=0;const a=window.Y27_APP?null:await claude.use("assets").catch(()=>null);
   for(const f of fs.slice(0,to.length)){s.textContent=`Adding ${n+bad+1} of ${Math.min(fs.length,to.length)}`;try{const o=await shrink(f),d=window.Y27_APP?{p:await new Promise((r,x)=>{const q=new FileReader;q.onload=()=>r(q.result);q.onerror=x;q.readAsDataURL(o)})}:{a:(await a.upload(o)).id};store.save("vision","v"+to[n],{...d,r:o.ratio});n++}catch{bad++}}
   if(bad){s.textContent=window.Y27_APP?`Couldn’t read ${bad} photo${bad>1?"s":""}. Try a JPG or PNG.`:`${bad} photo${bad>1?"s":""} didn’t upload. Use a JPG or PNG, open this page on claude.ai, and try again.`;b.disabled=false;$("#f-f")&&($("#f-f").value="")}else if(s.isConnected)dlg.close()})();return false});
 $("#f-f").onchange=e=>{const n=e.target.files.length;$("#f-s").textContent=n?`${n} photo${n>1?"s":""} chosen. Tap the check to add.`:""};if(has)$("#f-del").onclick=()=>{store.save("vision",id,{off:1});dlg.close();toast("Photo removed",()=>store.save("vision",id,v))}};
/* 書頁上的照片：每天一張，和 Vision 存在同一個地方，編號是 d＋日期 */
/* 沒指定哪一張就是新增，可以一次選到滿三張 */
/* 選照片的欄位一直掛在頁面上：沒掛上去的話，iPhone 會在選照片時把它回收，選完就沒反應 */
const picker1=document.createElement("input");picker1.type="file";picker1.accept="image/*";picker1.className="vh";picker1.id="day-pic";picker1.tabIndex=-1;picker1.setAttribute("aria-hidden","true");document.body.append(picker1);
const dayPhoto=(k,n)=>{const S3=daySlots(k),id=S3[n],v=id&&store.vision.get(id);
 const pick=to=>{picker1.multiple=to.length>1;picker1.value="";Y27.busy=true;picker1.oncancel=()=>Y27.busy=false;
  picker1.onchange=async()=>{const all=[...picker1.files],fs=all.slice(0,to.length);if(!fs.length){Y27.busy=false;return}
   const was=to.map(x=>[x,store.vision.get(x)||null]),got=[];let bad=0;
   /* 一張一張縮小，全部好了再一起放上去 */
   for(let i=0;i<fs.length;i++){toast(fs.length>1?`Adding ${i+1} of ${fs.length}`:"Adding photo",null,"",60000);try{got.push(await picData(fs[i]))}catch{bad++}}
   got.forEach((d,i)=>store.save("vision",to[i],d));Y27.busy=false;picker1.value="";const ok=got.length,undo=()=>was.slice(0,ok).forEach(([x,o])=>store.save("vision",x,o));
   if(!ok)return toast(`Couldn’t read ${bad>1?"those photos":"that photo"}. Try again, or pick another.`);
   toast(bad?`Added ${ok}. Couldn’t read ${bad}.`:all.length>to.length?`Added ${ok}. A day holds 3 photos.`:ok>1?`${ok} photos added`:"Photo added",undo)};picker1.click()},free=()=>S3.filter(x=>!ph(store.vision.get(x)||{}));
 if(!v){const t=free();return t.length&&pick(t)}
 sheet("Photo for "+md(k),"",`${free().length?'<button type="button" class="btn second" id="f-more">Add another</button>':""}<button type="button" class="btn second" id="f-ch">Replace this one</button><button type="button" class="btn quiet" id="f-del">Remove photo</button>`,()=>{},"");if($("#f-more"))$("#f-more").onclick=()=>{dlg.close();pick(free())};$("#f-ch").onclick=()=>{dlg.close();pick([id])};$("#f-del").onclick=()=>{dlg.close();store.save("vision",id,null);toast("Photo removed",()=>store.save("vision",id,v))}};
/* ---- 事件 ---- */
document.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
 if(b.id==="add")openNew();else if(d.on){on=+d.on;P.today.fill()}
 else if(d.tick)tick(d.tick,b);else if(d.ungoal){if(dlg.open)dlg.close();unGoal(+d.ungoal)}else if(d.edit)editTask(d.edit);else if(d.goal)tapGoal(+d.goal,b);else if(d.bingo)stampGoal(+d.bingo,b);else if("b3"in d)$("#bw")._e?.home();else if(d.ph)editPhoto(d.ph==="next"?-1:+d.ph);else if("close"in d)dlg.close();
 else if("paste"in d)pasteIn();else if(d.sync)Y27Sync[d.sync]();else if(d.book)go("book-"+d.book);else if(d.photo)dayPhoto(d.photo,d.slot);else if(d.gym)gym(d.gym);else if(d.newlog)editLog(d.newlog);else if(d.log)editLog("",d.log);else if(d.bk){const n=`2027-backup-${today}.json`,f=new File([JSON.stringify({...store.dump(),sheet:window.Y27Sync?.sheet||""})],n,{type:"application/json"});if(matchMedia("(pointer:coarse)").matches&&navigator.canShare?.({files:[f]}))navigator.share({files:[f]}).catch(()=>{});else{const a=document.createElement("a");a.href=URL.createObjectURL(f);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}}});
main.addEventListener("submit",e=>{e.preventDefault();add(e.target)});
/* 注音、拼音選字時的 Enter 不算送出 */
main.addEventListener("keydown",e=>{if(e.key==="Enter"&&(e.isComposing||e.keyCode===229)&&e.target.closest("[data-add]")){const f=e.target.form,no=x=>{x.preventDefault();x.stopImmediatePropagation()};f.addEventListener("submit",no,{once:true});setTimeout(()=>f.removeEventListener("submit",no))}});
const restore=v=>{try{const o=JSON.parse(v);store.load(o);window.Y27Sync?.adopt(o.sheet);toast("Backup imported")}catch{toast("This isn’t a 2027 Planner backup")}};
document.addEventListener("change",async e=>{if(!e.target.matches("[data-imp]"))return;const f=e.target.files[0];e.target.value="";if(f)restore(await f.text())});
/* 貼上備份：iPhone 存檔案、找檔案太麻煩 */
const pickJSON=v=>{const i=v.indexOf("{"),j=v.lastIndexOf("}");return i<0||j<i?"":v.slice(i,j+1)};
const pasteIn=async()=>{let v="";try{v=pickJSON(await navigator.clipboard.readText())}catch{}if(v)return restore(v);const x=$("#gn-p");x.hidden=false;x.focus();toast("Copy the goals text first, or paste it in the box")};
document.addEventListener("input",e=>{if(e.target.id!=="bk-p"&&e.target.id!=="gn-p")return;const v=pickJSON(e.target.value);if(!v)return;e.target.value="";e.target.blur();restore(v)});
addEventListener("hashchange",()=>{if(skip)skip=false;else route()});
document.addEventListener("keydown",e=>{if(e.key.toLowerCase()==="n"&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!dlg.open&&!e.target.closest("input,textarea")){e.preventDefault();openNew()}});
/* 過了午夜自動換成新的一天；正在打字就等打完 */
const roll=()=>{if(document.hidden||today===localKey()||dlg.open||$("input:focus")?.value)return;today=localKey();on=0;if(page)route()};
document.addEventListener("visibilitychange",roll);setInterval(roll,20000);
/* 換新版本時保留還沒送出的字 */
const hot=window.claude&&claude.hot;hot?.snapshot?.(()=>({page:location.hash,draft:$("[data-add=d] .input")?.value||draft,on}));
const boot=d=>{if(d){draft=d.draft||"";on=d.on||0}route()};
hot?.ready?hot.ready(boot):boot(hot?.data);
}
