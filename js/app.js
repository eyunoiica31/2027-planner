{
const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)],{esc,addDays,dow,pad}={pad:n=>String(n).padStart(2,"0"),...Y27};
const main=$("#main"),dlg=$("#dlg");
const localKey=()=>{const d=new Date();return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())};
let today=localKey(),page="",month=1,week="",sel="",dots=null,cover=null,lastG="bingo",seen=false,on=0,draft="",skip=false,sel1=-1;
const clampW=k=>k<"2026-12-21"?"2026-12-21":k>"2027-12-27"?"2027-12-27":k,monday=k=>clampW(addDays(k,-dow(k)));
const LIM={min:"2026-12-21",max:"2028-01-02"},clampD=k=>k<LIM.min?LIM.min:k>LIM.max?LIM.max:k;
const nowM=()=>today<"2027-01-01"?1:today>"2027-12-31"?12:+today.slice(5,7);
const S=Y27.icon;
const I={check:S("check",14),plus:S("plus"),prev:S("left"),next:S("right")};
const{md,MN,DN}=Y27,goalsN=n=>n+(n===1?" goal":" goals"),days=n=>n+(n===1?" day":" days");
/* ---- 讀資料 ---- */
/* 待辦 {t 內容, s 範圍 d 日 w 週 m 月, k 哪一天（週一、月份）, c 顏色, d 完成日, o 排序}。
   日的事只能從首頁記，沒做完就一直留在今天；打勾以後歸到完成那天 */
const get=id=>store.tasks.get(id),byO=(a,b)=>(a.o||0)-(b.o||0),all=()=>[...store.tasks].map(([id,t])=>({id,...t}));
const list=(s,k)=>all().filter(t=>t.s===s&&t.k===k).sort(byO);
const open0=()=>all().filter(t=>t.s==="d"&&!t.d&&t.k<=today).sort(byO),next0=()=>all().filter(t=>t.s==="d"&&!t.d&&t.k>today).sort(byO);
const did=()=>[...all().filter(t=>t.d),...goals().filter(g=>g.d).map(g=>({goal:g.i,t:g.text,d:g.d,o:0}))].sort(byO);
const goal=i=>{const g=GOALS[i],o=store.goals.get("g"+i)||{};return{i,big:o.b||g[0],small:o.b||o.l?o.l||"":g[1],text:o.t||g[2],cat:o.c||g[3],m:o.m||g[4],goal:o.g??(g[5]||0),n:o.n||0,d:o.d||"",at:o.at||0}};
const ph=v=>/^data:image\/(?:jpeg|webp);base64,[\w+/=]+$/.test(v.p||"")?v.p:/^[\w-]+$/.test(v.a||"")?"/_blob/"+v.a:"";
const goals=()=>GOALS.map((_,i)=>goal(i));
const lit=()=>new Set(did().map(t=>t.d));
const LINES=[...Array(5)].flatMap((_,r)=>[[0,1,2,3,4].map(c=>r*5+c),[0,1,2,3,4].map(c=>c*5+r)]).concat([[0,6,12,18,24],[4,8,12,16,20]]);
/* ---- 寫資料 ---- */
const put=(id,t)=>{const{id:_,...d}=t;store.save("tasks",id,d)};
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const saveGoal=(i,p)=>{const o={...store.goals.get("g"+i),...p};store.save("goals","g"+i,o)};
let toastT;const toast=(msg,undo)=>{const t=$("#toast");t.innerHTML=`<span></span>${undo?'<button class="btn">Undo</button>':""}`;t.firstChild.textContent=msg;t.hidden=false;if(undo)$("button",t).onclick=()=>{undo();t.hidden=true};clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,6000)};
store.onNote=m=>{const n=$("#note");n.textContent=m;n.hidden=!m};
/* ---- 小元件 ---- */
const rel=k=>k===today?"Today":k===addDays(today,1)?"Tomorrow":k===addDays(today,-1)?"Yesterday":DN[dow(k)].slice(0,3)+", "+md(k);
/* 打勾那排：週和月的目標、每天做過的事。做過的事只有年度目標沒有勾選框 */
const row=t=>`<li class="task${t.d?" done":""}">${t.id?`<button class="tick" data-tick="${esc(t.id)}" aria-pressed="${!!t.d}" aria-label="Done: ${esc(t.t)}"><i></i></button><button class="txt" data-edit="${esc(t.id)}">`:`<span class="tick"><i></i></span><button class="txt" data-goal="${t.goal}">`}<span>${esc(t.t)}</span></button></li>`;
const rows=(x,e)=>x.length?`<ul class="tasks">${x.map(row).join("")}</ul>`:e?`<p class="empty">${e}</p>`:"";
/* 首頁的一件事：一顆點和一行字 */
const block=t=>`<li class="blk" data-c="${esc(t.c||"study")}"><button class="tick" data-tick="${esc(t.id)}" aria-pressed="false" aria-label="Done: ${esc(t.t)}"><i></i></button><button class="txt" data-edit="${esc(t.id)}"><span>${esc(t.t)}</span>${t.k<today?`<small>From ${rel(t.k).replace(/^Y/,"y")}</small>`:""}</button></li>`;
const adder=(id,l)=>`<form class="add big" data-add="${id}"><input class="input" aria-label="${l}" placeholder="${l}" maxlength="200" autocomplete="off" enterkeyhint="done"><button class="btn icon" aria-label="Add">${I.plus}</button></form>`;
const goalRow=g=>`<li><button data-goal="${g.i}" data-k="${g.cat}"${g.d?" data-on":""}><i class="bead"></i><span class="${g.d?"done":""}">${esc(g.text||"Not written yet")}</span><small>${g.goal&&!g.d?`${g.n} / ${g.goal}`:MN[g.m-1].slice(0,3)}</small></button></li>`;
const part=(id,h)=>{const e=document.getElementById(id);if(e&&e._h!==h){e._h=h;const f=e.contains(document.activeElement)&&document.activeElement,q=f&&["data-d","data-tick","data-edit","data-goal","data-ungoal","data-bingo","data-charm"].map(a=>f.hasAttribute(a)&&`[${a}="${CSS.escape(f.getAttribute(a))}"]`).find(Boolean);e.innerHTML=h;if(q)$(q,e)?.focus({preventScroll:true})}};
const seg=(p,x="")=>`<div class="wrap${x?" segx":""}" style="padding-top:var(--space-2)"><nav class="seg" aria-label="Year goals">${[["bingo","Bracelet"],["vision","Vision"],["list","List"]].map(x=>`<a href="#${x[0]}"${x[0]===p?' aria-current="page"':""}>${x[1]}</a>`).join("")}</nav>${x}</div>`;
/* 做完的一件事，最右邊放回去 */
const back=t=>`<button class="bk-t" ${t.id?`data-tick="${esc(t.id)}"`:`data-ungoal="${t.goal}"`} aria-label="Put back: ${esc(t.t)}">${S("undo",16)}</button>`;
const dRow=t=>`<li class="dn" data-c="${esc(t.c||"")}"><button class="txt" ${t.id?`data-edit="${esc(t.id)}"`:`data-goal="${t.goal}"`}><span>${esc(t.t)}</span></button>${back(t)}</li>`;
/* 手機打開就看得到整個月：先排日期，剩下的高度全給海報；不夠高時日期格縮小一點 */
const pageY=e=>{let y=0;for(;e;e=e.offsetParent)y+=e.offsetTop;return y};
const fitMonth=()=>{const pt=$(".ptop"),mc=$("#mcal .mc");let top=326,y=0;if(true){y=parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sat"))||0;const room=()=>innerHeight-$("#nav").offsetHeight-8-(pageY(mc)+mc.offsetHeight-pageY(pt)-pt.offsetHeight)-pageY(pt);let H=room();if(H<200+y){mc.classList.add("tight");H=room()}H=Math.round(Math.max(132+y,Math.min(360+y,H)));pt.style.height=H+"px";top=pageY(pt)+H}else pt.style.height="";
 if(!cover){cover=Y27.monthPoster($("#cover"),{m:month,top,y});cover.top=top}else if(cover.top!==top){cover.update({top,y});cover.top=top}};
new ResizeObserver(()=>{if(page==="month"&&cover)fitMonth()}).observe($("#note"));
main.addEventListener("click",e=>{if(e.target.closest(".ptop")&&cover)cover.play()});
let vw=innerWidth;addEventListener("resize",()=>{if(innerWidth!==vw){vw=innerWidth;if(page==="month")P.month.fill()}});
/* 週、月、年都從書架進來，左邊一顆返回，右邊換前後。沒有切換列 */
const bar=(v,q,n)=>`<div class="prow"><a class="btn second icon glass" href="#books" aria-label="Back to the shelf">${S("left",20)}</a>${v?`<nav class="tg glass" aria-label="Change ${v}"><button class="btn quiet icon" data-go="${q}" aria-label="Previous ${v}"${q?"":" disabled"}>${S("left",20)}</button><button class="btn quiet icon" data-go="${n}" aria-label="Next ${v}"${n?"":" disabled"}>${S("right",20)}</button></nav>`:""}</div>`;

/* 獨立網站還沒有目標時，手鍊和 List 最上面先放匯入 */
const gNone=()=>window.Y27_APP?`<section class="vnone" id="gnone" hidden><h2 class="t-title">No goals on this device</h2><p>Copy your goals text, then tap Paste goals.</p><button class="btn" data-paste>Paste goals</button><label class="btn second filebtn"><input class="vh" data-imp type="file" accept=".json,application/json">Import file</label><input class="input" id="gn-p" data-pastebox type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Paste here" aria-label="Paste goals" hidden></section>`:"";
const noGoals=()=>{const e=$("#gnone"),x=!!e&&!store.goals.size;if(e)e.hidden=!x;return x};
let first=false;
/* 材質字每天換一組 */
const dayV=()=>Math.round(Y27.toT(today)/864e5)%3;
/* ---- 頁面：shell 只在換頁時畫，fill 在資料改變時更新 ---- */
const P={
 today:{shell:()=>`<div class="wrap edge"><section class="dayhero c${+today.slice(5,7)}" style="${Y27.skin(+today.slice(5,7))}"><h1><span class="vh">Today is ${DN[dow(today)]}, ${md(today)}</span><span aria-hidden="true"><small>${MN[today.slice(5,7)-1]}</small>${DN[dow(today)]}</span></h1><p id="tcount"></p><div class="dnum" id="dnum"><canvas id="dday" aria-hidden="true"></canvas>${Y27.letters(+today.slice(8),dayV())}</div></section></div>
  <div class="wrap todo c${+today.slice(5,7)}" style="${Y27.skin(+today.slice(5,7))}"><h2 class="vh">To do</h2><div class="tabs" role="group" aria-label="Which day">${["Today","Tomorrow"].map((x,i)=>`<button data-on="${i}">${x}</button>`).join("")}</div><div class="sheet">${adder("d","")}<div id="blocks"></div><div id="gym"></div></div></div>`,
  fill(){const a=open0(),b=next0(),h=did().filter(t=>t.d===today),l=on?b:a,f=$("[data-add] .input");if(!dots)dots=Y27.dotDay($("#dday"),{day:+today.slice(8),m:+today.slice(5,7),intro:(first=!seen)});if(first)$("#dnum").classList.add("intro");seen=true;
   $$("[data-on]").forEach(e=>e.setAttribute("aria-pressed",+e.dataset.on===on));f.placeholder=on?"Add for tomorrow":"Add for today";f.setAttribute("aria-label",f.placeholder);if(draft&&!f.value)f.value=draft;
   part("gym",on?"":`<button class="gymb" data-gym="${today}" aria-pressed="${worked(today)}">${Y27.burst(worked(today))}<span>${worked(today)?"Worked out today":"Workout today?"}</span><small>${weekN(today)} this week</small></button>`);
   part("tcount",h.length?`${h.length} done`:"");
   part("blocks",l.length?`<ul class="blks">${l.map(block).join("")}</ul>`:`<div class="none">${Y27.thing(dow(today)+on)}<p>${on?"Whatever comes to mind for tomorrow, write it here.":h.length?"All done for today.":"Nothing for today yet."}</p></div>`)}},
 books:{shell:()=>`<div class="wrap shelves"><header class="shtop"><h1><span class="vh">2027</span>${Y27.letters("2027",dayV())}</h1><nav class="tg glass"><a class="btn quiet icon" href="#year" aria-label="Whole year">${S("cal",20)}</a></nav></header>${Y27.covers()}<div id="shelf"></div></div>`,
  fill(){const L=lit(),n=[0];for(let m=1;m<13;m++)n[m]=Y27.bookDays(m).filter(k=>L.has(k)||dayPics(k).length).length;part("shelf",Y27.shelf(n));if(book){$$(".sp").forEach(e=>e.style.animation="none");$(`.spn[data-book="${book.m}"] .sp`).style.visibility="hidden"}book?.refresh()}},
 year:{shell:()=>`<div class="wrap"><section class="hero"><h1 class="vh">2027</h1><canvas id="dots" role="img" aria-label="365 dots form 2027, one dot per day"></canvas><footer><p id="yinfo"></p></footer></section>${bar()}</div>
  <div class="wrap" style="padding-top:var(--space-2)"><section class="sec full"><h2 class="vh">Calendar</h2><div id="ycal"></div></section></div>`,
  fill(){const L=lit(),set=new Set([...L].filter(k=>k.startsWith("2027")).map(k=>Math.round((Y27.toT(k)-Y27.toT("2027-01-01"))/864e5))),n=Math.round((Y27.toT(today)-Y27.toT("2027-01-01"))/864e5);
   if(!dots)dots=Y27.dotYear($("#dots"),{lit:set,today:n,intro:true,onPick:i=>openWeek(addDays("2027-01-01",i))});else dots.update({lit:set,today:n});
   part("yinfo",n<0?`${days(-n)} <br>until 2027`:n>364?`${days(set.size)} lit`:`Day ${n+1} <br>${days(set.size)} lit`);
   part("ycal",Y27.yearCal({lit:L,today}))}},
 list:{shell:()=>seg("list")+`<div class="wrap" style="padding-top:var(--space-4)">${gNone()}<section class="sec"><div><h1 class="t-title">Year goals</h1><p id="ycount"></p></div><div class="cols goalcols" id="ygoals"></div></section>${window.Y27_APP?`<section class="sec"><div><h2 class="t-title">Backup</h2><p class="t-caption">Your data lives only on this device. Export a copy before you switch phones or clear your browser.</p></div><div class="bk"><button class="btn second" data-bk="out">Export</button><label class="btn second filebtn"><input class="vh" id="bk-in" data-imp type="file" accept=".json,application/json">Import file</label></div><input class="input" id="bk-p" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Or paste a backup here" aria-label="Paste a backup"></section>`:""}</div>`,
  fill(){const g=goals();noGoals();part("ycount",`${g.filter(x=>x.d).length} / 25 done`);
   part("ygoals",["Work","Language","World","Money","Life"].map(c=>{const x=g.filter(y=>y.cat===c).sort((a,b)=>a.m-b.m);return`<section data-k="${c}"><h3 class="lab">${c}</h3><ul class="goals">${x.map(goalRow).join("")}</ul></section>`}).join(""))}},
 month:{shell:()=>`<canvas class="cover" id="cover"></canvas>
  <div class="wrap"><h1 class="vh">${MN[month-1]}</h1><div class="ptop" data-swipe="month"></div>${bar("month",month<2?"":"month-"+(month-1),month>11?"":"month-"+(month+1))}
  <div id="mcal" data-swipe="month"></div>
  <section class="stack mgoal"><h2 class="t-title">Goals for ${MN[month-1]}</h2>${adder("m|2027-"+pad(month),"Add a goal for "+MN[month-1])}<div id="monl"></div><button class="btn quiet" id="mvm" data-move="m">Move unfinished to next month</button></section><section id="mgs" style="padding-top:var(--space-3)"><h2 class="t-heading">Year goals due in ${MN[month-1]}</h2><div id="mgoals"></div></section></div>`,
  fill(){const p="2027-"+pad(month);
   part("mcal",Y27.monthCal(month,{today,lanes:true?1:2,tasks:did().filter(t=>t.d.startsWith(p)).map(t=>({t:t.t,k:t.d,c:t.c,o:t.o}))}));fitMonth();
   const ms=list("m",p);part("monl",rows(ms));$("#mvm").hidden=month>11||!ms.some(t=>!t.d);
   const g=goals().filter(x=>x.m===month);$("#mgs").hidden=!g.length;part("mgoals",`<ul class="goals">${g.map(goalRow).join("")}</ul>`)}},
 week:{shell(){const e=addDays(week,6),a=+week.slice(5,7),b=+e.slice(5,7),p=week<="2026-12-21"?"":"week-"+addDays(week,-7),n=week>="2027-12-27"?"":"week-"+addDays(week,7);return`
  <div class="wrap"><div data-swipe="week">${Y27.weekHead(week,`${md(week)} to ${a===b?+e.slice(8):md(e)}`)}</div>${bar("week",p,n)}</div>
  <div class="wrap wgoal"><section class="sec"><h2 class="t-title">Goals this week</h2><div class="stack">${adder("w|"+week,"Add a goal for this week")}<div id="weekl"></div><button class="btn quiet" id="mvw" data-move="w">Move unfinished to next week</button></div></section>
  <section class="sec"><h2 class="t-title">Done</h2><div id="wdone"></div></section></div>`},
  fill(){const h=did();part("wdone",Y27.weekDone(week,{today,items:k=>h.filter(t=>t.d===k),row:dRow}));const w=list("w",week);part("weekl",rows(w));$("#mvw").hidden=week>="2027-12-27"||!w.some(t=>!t.d)}},
 /* 手鍊：達成一個目標就串一個墜子上去。sel 是正在看的那顆 */
 bingo:{shell:()=>seg("bingo")+`<div class="wrap" style="padding-top:var(--space-2)">${gNone()}<section id="bsec"><h1 class="vh">2027 charm bracelet</h1><div class="bwrap"><div id="brace"></div><div class="brace-c" id="bmid" aria-live="polite"></div></div><h2 class="t-heading" id="lhead"></h2><ul class="loose" id="loose"></ul></section></div>`,
  fill(){$("#bsec").hidden=noGoals();const g=goals(),on=g.filter(x=>x.d).sort((a,b)=>(a.at||0)-(b.at||0)||a.d.localeCompare(b.d)||a.i-b.i),off=g.filter(x=>!x.d),s=g[sel1];if(s&&!s.d)sel1=-1;
   part("brace",Y27.bracelet(on.map(x=>x.i),25,sel1));$$("#brace [data-charm]").forEach(b=>{const x=g[+b.dataset.charm];b.setAttribute("aria-label",(x.text||"Goal")+", done")});
   part("bmid",sel1>=0?`<p>${esc(g[sel1].text)}</p><button class="btn second" data-ungoal="${sel1}">Take off</button>`:`<b><span class="vh">${on.length}</span>${Y27.letters(on.length,dayV()+1)}</b><span>of 25 charms</span>`);
   $("#lhead").textContent=off.length?"Still to earn":"All 25 earned";
   part("loose",off.map(x=>`<li><button data-bingo="${x.i}" aria-label="${esc(x.text||"Not written yet")}, mark done"><i style="--r:${(x.i*47)%30-15}deg">${Y27.charm(x.i)}</i><span>${esc(x.text||"Not written yet")}${x.goal&&x.n?`<br>${x.n} / ${x.goal}`:""}</span></button></li>`).join(""))}},
 vision:{shell:()=>seg("vision",`<button class="btn second icon" data-arr id="arrb" aria-label="Arrange photos">${S("move")}</button>`)+`<div class="wrap" style="padding-top:var(--space-2)"><h1 class="vh">Vision board</h1><div class="vision" id="vis"></div>${window.Y27_APP?`<img class="vpic" id="vpic" src="vision.webp" width="1290" height="2757" alt="Vision board collage for 2027" hidden onerror="this.dataset.bad=1;this.hidden=true;document.getElementById('vnone').hidden=false">`:""}<section class="vnone" id="vnone" hidden><h2 class="t-title">No photos on this device</h2><p>Photos stay on the device where you add them. Import your photo file to bring the whole board here.</p>${window.Y27_APP?`<label class="btn filebtn"><input class="vh" data-imp type="file" accept=".json,application/json">Import photo file</label>`:""}<button class="btn second" data-ph="next">Choose photos</button></section></div>`,
  fill(){const L=board(),bg=!!L.own;$("#vis").style.cssText=`aspect-ratio:100/${L.H}${bg?";background:var(--pal-seashell)":""}`;part("vis",boardHTML(L));$("#arrb").hidden=$("#vis").hidden=!L.any;const v=$("#vpic"),pic1=!L.ok.every(Boolean)&&!!v&&!v.dataset.bad;if(v){v.hidden=!pic1;if(pic1)$("#arrb").hidden=$("#vis").hidden=true}$("#vnone").hidden=L.any||pic1}}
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
const logs=(kind,m)=>[...store.meta].filter(([k,v])=>k.startsWith("m-")&&v&&v.k===kind&&(!m||v.m===m)).map(([id,v])=>({id,...v,img:ph(store.vision.get("p"+id)||{})})).sort((a,b)=>a.o-b.o);
const GK={film:/電影|影集|movie|film/i,book:/本書|讀書|book/i,gym:/運動.*週|週.*運動|workout/i},auto=kind=>goals().filter(g=>g.goal&&GK[kind].test(g.text));
const bump=(kind,by)=>{let won="";if(by)for(const g of auto(kind)){const n=Math.max(0,g.n+by),o=store.goals.get("g"+g.i)||{};if(n>=g.goal&&!g.d){saveGoal(g.i,{n,d:today,at:Date.now(),auto:1});won=g.text}else if(n<g.goal&&g.d&&o.auto)saveGoal(g.i,{n,d:"",at:0,auto:0});else saveGoal(g.i,{n})}if(won)Y27.confetti(innerWidth/2,innerHeight/3);return won};
const say=(msg,won,undo)=>toast(won?"Goal reached, charm added":msg,undo);
const setGym=(k,v)=>{const a=weekN(k)>1;store.save("meta","w"+k,v?{n:1}:null);return bump("gym",(weekN(k)>1)-a)};
const gym=k=>{const v=!worked(k),won=setGym(k,v);say(v?"Workout stamped":"Stamp removed",won,()=>setGym(k,!v))};
const savePic=async(id,x)=>{const o=await shrink(x),d=window.Y27_APP?{p:await new Promise((r,j)=>{const q=new FileReader;q.onload=()=>r(q.result);q.onerror=j;q.readAsDataURL(o)})}:{a:(await(await claude.use("assets")).upload(o)).id};store.save("vision",id,{...d,r:o.ratio})};
const editLog=(kind,id)=>{const v=id?store.meta.get(id):null;if(id&&!v)return;const nw=!v;kind=v?v.k:kind;const m=v?v.m:book.m,film=kind==="film",nid=id||"m-"+newId();let s=v?v.s||0:0,file=null;
 sheet(film?"Movie or show":"Book",field("Title",'<input class="input" id="f-t" maxlength="80" required autocomplete="off">')+`<div class="rate" role="group" aria-label="Stars">${[1,2,3,4,5].map(i=>`<button type="button" data-s="${i}" aria-label="${i} star${i>1?"s":""}"></button>`).join("")}</div><label class="btn second filebtn"><input class="vh" id="f-f" type="file" accept="image/*"><span id="f-s">${v&&ph(store.vision.get("p"+id)||{})?"Change cover":"Choose a cover"}</span></label>`,nw?"":'<button type="button" class="btn quiet" id="f-del">Delete</button>',()=>{const t=$("#f-t").value.trim();if(!t)return false;store.save("meta",nid,{k:kind,t,s,m,o:v?v.o:Date.now()});const won=nw?bump(kind,1):"";if(file)savePic("p"+nid,file).catch(()=>toast("Couldn’t add that photo. Try a JPG or PNG."));say(nw?film?"Movie added":"Book added":"Saved",won,nw?()=>{store.save("meta",nid,null);store.save("vision","p"+nid,null);bump(kind,-1)}:()=>store.save("meta",nid,v))});
 $("#f-t").value=v?v.t:"";const show=()=>$$("[data-s]",dlg).forEach(b=>{const on=+b.dataset.s<=s;b.innerHTML=Y27.burst(on);b.setAttribute("aria-pressed",on)});$$("[data-s]",dlg).forEach(b=>b.onclick=()=>{s=+b.dataset.s===s?0:+b.dataset.s;show()});show();
 $("#f-f").onchange=e=>{file=e.target.files[0]||null;$("#f-s").textContent=file?"Cover chosen":"Choose a cover"};
 if(!nw)$("#f-del").onclick=()=>{const p=store.vision.get("p"+id);dlg.close();store.save("meta",id,null);if(p)store.save("vision","p"+id,null);bump(kind,-1);toast("Deleted",()=>{store.save("meta",id,v);if(p)store.save("vision","p"+id,p);bump(kind,1)})}};
const showBook=arg=>{const k=/^202[67]-\d\d-\d\d$/.test(arg)?arg:"",m=k?k<"2027"?1:+k.slice(5,7):+arg;if(!(m>=1&&m<=12))return;if(book)return;const from=()=>$(`.spn[data-book="${m}"] .sp`);main.inert=$("#nav").inert=true;book=Y27.openBook({m,from,today,day:bookDay,log:logs,canLog:m=>m<=nowM()||today>="2027-12-31",year:k=>{const g=auto(k)[0];return g?`${g.n} / ${g.goal}`:String(logs(k).length)},goal:Y27.bookDays(m).includes(k)?k:"",onBack:()=>go("books")})};
const shutBook=()=>{const b=book;if(!b)return;main.inert=$("#nav").inert=false;b.close().then(()=>{if(book===b)book=null;$(`.spn[data-book="${b.m}"]`)?.focus({preventScroll:true})})};
const route=()=>{const inp=$("[data-add=d] .input");if(inp)draft=inp.value;let[p,...r]=location.hash.slice(1).split("-");const arg=r.join("-");
 if(p==="book"&&page==="books"){showBook(arg);return}if(p==="books"&&page==="books"&&book){shutBook();return}if(book){book.kill();book=null;main.inert=$("#nav").inert=false}const want=p==="book"?arg:"";if(want)p="books";if(p==="goals")p=lastG;if(p==="cal")p="books";if(!P[p])p="today";
 if(p==="month")month=/^([1-9]|1[0-2])$/.test(arg)?+arg:nowM();
 if(p==="week")week=monday(/^202[67]-\d\d-\d\d$/.test(arg)&&!isNaN(Y27.toT(arg))?arg:today);
 page=p;dots=cover=null;const th=p==="month"?month:p==="week"?Y27.weekMonth(week):p==="today"?+today.slice(5,7):0,tab={week:"books",month:"books",year:"books",bingo:"goals",vision:"goals",list:"goals"}[p]||p;if(tab==="goals"){lastG=p;document.body.dataset.theme=p==="vision"?"vision":"bingo"}else if(th)document.body.dataset.theme="m"+pad(th);else delete document.body.dataset.theme;
 $$("#nav a[data-p]").forEach(a=>a.dataset.p===tab?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"));
 document.body.classList.toggle("poster",p==="month");main.innerHTML=P[p].shell();P[p].fill();scrollTo(0,0);$$(".tg.glass").forEach(Y27.glass);if(p==="week"&&sel>=week&&sel<=addDays(week,6)&&true)$(`.wd-c[data-d="${sel}"]`)?.scrollIntoView();sel="";if(want)setTimeout(()=>page==="books"&&showBook(want),700)};
/* 從月曆點一天，進到那天（或那一週） */
const openWeek=k=>{sel=k;go("week-"+monday(k))};
let q=0;store.onChange=()=>{if(!page||q)return;q=requestAnimationFrame(()=>{q=0;P[page].fill()})};
/* ---- 對話框 ---- */
const sheet=(title,body,buttons,save,ok="Save")=>{dlg.innerHTML=`<form><header class="sh"><button type="button" class="btn second icon glass" data-close aria-label="Cancel">${S("x")}</button><h2 id="dt"></h2><button class="btn icon ok" aria-label="${ok}">${S("check")}</button></header>${body}${buttons?`<div class="row">${buttons}</div>`:""}</form>`;$("#dt").textContent=title;$("form",dlg).onsubmit=e=>{e.preventDefault();if(save()!==false)dlg.close()};dlg.showModal()};
const field=(l,h)=>`<label class="field"><span class="vh">${l}</span>${h.replace(" class=",` placeholder="${l}" class=`)}</label>`;
/* 往下拖標題列可以收起表單 */
{let y=null,dy=0;dlg.addEventListener("pointerdown",e=>{if(true&&e.target.closest(".sh")&&!e.target.closest("button")){y=e.clientY;dy=0;dlg.setPointerCapture(e.pointerId)}});
 dlg.addEventListener("pointermove",e=>{if(y===null)return;dy=Math.max(0,e.clientY-y);dlg.style.transform=`translateY(${dy}px)`});
 const end=()=>{if(y===null)return;y=null;dlg.style.transform="";if(dy>96)dlg.close()};dlg.addEventListener("pointerup",end);dlg.addEventListener("pointercancel",end)}
/* 新增：打字按 Enter 就好，沒有別的欄位。游標留著，可以接著記下一件 */
const add=f=>{const x=$(".input",f),v=x.value.trim();if(!v)return x.focus();const[s,k]=f.dataset.add.split("|"),id=newId();x.value=draft="";
 put(id,{t:v,s,k:s==="d"?on?addDays(today,1):today:k,c:Y27.CATS[store.tasks.size%5][0],d:"",o:Date.now()})};
/* 每一頁的「＋」都帶回今天，把鍵盤打開 */
const openNew=()=>{if(page!=="today"){skip=true;location.hash="today";route()}const x=$("[data-add=d] .input");x.focus({preventScroll:true});x.scrollIntoView({block:"center"})};
const setDone=(id,v)=>{const t=get(id);if(t)put(id,{...t,d:v})};
const tick=(id,b)=>{const t=get(id);if(!t)return;if(t.d){setDone(id,"");toast(t.s==="d"?t.k>today?"Back on tomorrow’s list":"Back on today’s list":"Not done yet",()=>put(id,t));return}
 const fin=()=>{setDone(id,today);toast("Done",()=>put(id,t))},li=b.closest(".blk");if(!li||li.classList.contains("go"))return li?0:fin();if(matchMedia("(prefers-reduced-motion:reduce)").matches)return fin();li.classList.add("go");setTimeout(()=>li.classList.add("off"),420);setTimeout(fin,700)};
/* 點一個墜子：完成，飛到手鍊上，撒紙片。改內容到 List */
const stampGoal=(i,b)=>{const g=goal(i),o=store.goals.get("g"+i)||null;if(!g.text){toast("Write this goal in List first");return}const R=b.getBoundingClientRect();sel1=-1;saveGoal(i,{d:today,at:Date.now()});scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});const n=$(`[data-charm="${i}"]`);if(n){n.classList.add("fresh");n.addEventListener("animationend",()=>n.classList.remove("fresh"),{once:true})}Y27.confetti(R.left+R.width/2,R.top+30);toast("Charm added",()=>o?store.save("goals","g"+i,o):saveGoal(i,{d:"",at:0}))};
const unGoal=i=>{const o=store.goals.get("g"+i);sel1=-1;saveGoal(i,{d:""});toast("Goal not done yet",()=>store.save("goals","g"+i,o))};
const editTask=id=>{const t=get(id);if(!t)return;let k=t.k,dd=null;const day=t.s==="d"&&!t.d;
 sheet(t.d?"Done":t.s==="d"?"To do":t.s==="w"?"Week goal":"Month goal",field("What to do",'<textarea class="input" id="f-t" rows="1" maxlength="200" required></textarea>')+(day?`<div class="seg" role="group" aria-label="Which day">${["Today","Tomorrow"].map((x,i)=>`<button type="button" data-k="${i}">${x}</button>`).join("")}</div>`:"")+(t.d?'<div id="p-d"></div>':""),(t.d?'<button type="button" class="btn second" id="f-un">Not done yet</button>':"")+'<button type="button" class="btn quiet" id="f-del">Delete</button>',()=>{const v=$("#f-t").value.trim(),cur=get(id);if(!v)return false;if(cur)put(id,{...cur,t:v,k,d:dd?dd.value:cur.d})});
 $("#f-t").value=t.t;if(t.d)dd=Y27.picker($("#p-d"),{type:"date",label:"Done on",value:t.d,min:LIM.min,max:today});
 if(day){const show=()=>$$("[data-k]",dlg).forEach(b=>b.setAttribute("aria-pressed",+b.dataset.k===+(k>today)));$$("[data-k]",dlg).forEach(b=>b.onclick=()=>{k=+b.dataset.k?addDays(today,1):t.k<=today?t.k:today;show()});show()}
 else if(t.d)$("#f-un").onclick=()=>{dlg.close();tick(id)};
 $("#f-del").onclick=()=>{dlg.close();store.save("tasks",id,null);toast("Deleted",()=>put(id,t))}};
const editGoal=i=>{const g=goal(i);let n=g.n,d=!!g.d,mon;
 sheet(g.big+" "+g.small,field("Big text, up to 5 letters",'<input class="input" id="f-b" maxlength="5" required>')+field("Label",'<input class="input" id="f-l" maxlength="9">')+field("Full goal",'<textarea class="input" id="f-t" rows="2" maxlength="200" required></textarea>')+'<div id="p-m"></div>'+(g.goal?`<div class="step"><button type="button" class="btn second icon" id="f-dn" aria-label="Minus one">${S("minus")}</button><span class="t-title"><span id="f-n" aria-live="polite">${n}</span> / ${g.goal}</span><button type="button" class="btn second icon" id="f-up" aria-label="Plus one">${I.plus}</button></div>`:"")+`<button type="button" class="swr" id="f-d" role="switch" aria-checked="${d}"><span>Done</span><i></i></button>`,"",()=>{const v=$("#f-t").value.trim();if(!v)return false;const b=$("#f-b").value.trim();if(!b)return false;saveGoal(i,{t:v,b,l:$("#f-l").value.trim(),m:mon.value,n,d:d||g.goal&&n>=g.goal&&n>g.n?g.d||today:""})});
 $("#f-t").value=g.text;$("#f-b").value=g.big;$("#f-l").value=g.small;mon=Y27.picker($("#p-m"),{type:"month",label:"Due",value:g.m});const show=()=>{const b=$("#f-d");b.setAttribute("aria-checked",d);if(g.goal)$("#f-n").textContent=n};$("#f-d").onclick=()=>{d=!d;show()};if(g.goal){$("#f-dn").onclick=()=>{n=Math.max(0,n-1);if(n<g.goal)d=false;show()};$("#f-up").onclick=()=>{n++;if(n>=g.goal)d=true;show()}}};
const shrink=async f=>{const b=await createImageBitmap(f),k=Math.min(1,1200/Math.max(b.width,b.height)),c=document.createElement("canvas");c.width=b.width*k;c.height=b.height*k;c.getContext("2d").drawImage(b,0,0,c.width,c.height);return new Promise((r,x)=>c.toBlob(o=>o?r(Object.assign(o,{ratio:+(c.height/c.width).toFixed(3)})):x(Error("blob")),"image/jpeg",.86))};
/* Vision 板子：自己排過就用自己的位置，不然用預設排法。單位是板寬的 1% */
const shipped=i=>window.Y27_APP?"":`photos/${i}.webp`,pic=i=>{const v=store.vision.get("v"+i)||{};return ph(v)||(v.off?"":shipped(i))};
const board=()=>{const R=BOARD.r.map((r,i)=>{const v=store.vision.get("v"+i)||{};return ph(v)&&v.r>.2&&v.r<5?v.r:r}),L=Y27.collage(BOARD,R),ok=BOARD.r.map((_,i)=>pic(i));let own=null;
 try{const o=JSON.parse((store.meta.get("board")||{}).j||"null"),n=a=>a.every(Number.isFinite);if(o&&o.p.length<=R.length&&o.p.every(n)&&n(o.y)){for(let i=o.p.length;i<R.length;i++){const p=L.P[i];o.p.push([p[0],p[1]*o.H/L.H,p[2],p[4]])}own=o}}catch{}
 const y=own?own.y:[BOARD.yr[0],BOARD.yr[1]*L.H/100,BOARD.yr[2],90];
 return{H:own?own.H:L.H,own,no:!!(own?own.no:BOARD.no),any:ok.some(Boolean),ok,R,over:L.over,y:[...y],P:(own?own.p.map(([x,y,w,z],i)=>[x,y,w,w*R[i],z]):L.P.map(p=>[...p]))}};
const pc=(n,t)=>(n/t*100).toFixed(3)+"%",at=(p,H)=>`left:${pc(p[0],100)};top:${pc(p[1],H)};width:${pc(p[2],100)};height:${pc(p[3],H)};z-index:${p[4]}`;
const boardHTML=L=>L.P.map((p,i)=>{const ok=L.ok[i],c=L.over.has(i);return(c||L.own)&&!ok?"":`<button class="ph${c?" c":""}" data-ph="${i}" aria-label="Photo ${i+1}, ${ok?"change":"add"}" style="${at(p,L.H)}">${ok?`<img src="${ok}" alt="" draggable="false">`:""}</button>`}).join("")+`<p class="yr"${L.no?" hidden":""} aria-hidden="true" style="left:${L.y[0]}%;top:${pc(L.y[1],L.H)};width:${L.y[2]}%;z-index:${L.y[3]}"></p>`;
/* 把板子畫成 1290 寬的 PNG */
const Y27P=["M13 42V40A27 27 0 1 1 59.1 59.1L22 96.2M4 87H82","M106 50A37 37 0 1 1 180 50A37 37 0 1 1 106 50Z","M217 42V40A27 27 0 1 1 263.1 59.1L226 96.2M208 87H286"],Y27F="M294 0h82v20l-38 80h-30l35-74h-49z";
const savePNG=async(L,btn)=>{btn.disabled=true;try{const k=12.9,c=document.createElement("canvas"),x=c.getContext("2d");c.width=1290;c.height=Math.round(L.H*k);x.fillStyle="#eae4da";x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality="high";
 const im=await Promise.all(L.P.map((_,i)=>L.ok[i]?new Promise(r=>{const m=new Image();m.onload=()=>r(m);m.onerror=()=>r(null);m.src=L.ok[i]}):null)),o=[...L.P.keys()].filter(i=>im[i]).map(i=>[L.P[i][4],i]);if(!L.no)o.push([L.y[3],-1]);o.sort((a,b)=>a[0]-b[0]);
 for(const[,i]of o)if(i>=0){const p=L.P[i];x.drawImage(im[i],Math.floor(p[0]*k),Math.floor(p[1]*k),Math.ceil(p[2]*k)+1,Math.ceil(p[3]*k)+1)}else{x.save();x.translate(L.y[0]*k,L.y[1]*k);x.scale(L.y[2]*k/376,L.y[2]*k/376);x.strokeStyle=x.fillStyle="#eae4da";x.lineWidth=26;Y27P.forEach(d=>x.stroke(new Path2D(d)));x.fill(new Path2D(Y27F));x.restore()}
 const b=await new Promise((r,j)=>c.toBlob(v=>v?r(v):j(Error("blob")),"image/png")),n="2027-vision-board.png",f=new File([b],n,{type:"image/png"});
 if(!window.Y27_APP){const d=await claude.use("downloads");if(!d)throw Error("off");await d.save({filename:n,data:b})}
 else if(matchMedia("(pointer:coarse)").matches&&navigator.canShare?.({files:[f]}))await navigator.share({files:[f]});
 else{const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
 }catch(e){if(e?.name!=="AbortError"&&e?.code!=="declined")toast("PNG not saved. Try again.")}finally{btn.disabled=false}};
const arrange=()=>{const L=board(),box=document.createElement("div");box.className="arr";box.setAttribute("role","dialog");box.setAttribute("aria-label","Arrange photos");
 box.innerHTML=`<header class="sh"><button class="btn second icon glass" data-x="no" aria-label="Cancel">${S("x")}</button><h2>Drag to move, pinch to resize</h2><button class="btn icon ok" data-x="ok" aria-label="Save">${S("check")}</button></header><div class="area"><div class="vision" id="avis">${boardHTML(L)}</div></div><div class="tools">${["Smaller","Front","Undo","2027","Bigger","Back","Reset","PNG"].map(t=>`<button class="btn second" data-t="${t}"${t==="PNG"?' aria-label="Save as PNG"':t==="2027"?' aria-label="Show 2027"':""}>${t}</button>`).join("")}</div>`;
 document.body.append(box);document.documentElement.style.overflow="hidden";const V=$("#avis",box),area=$(".area",box),yr=$(".yr",V);
 const size=()=>{const h=area.clientHeight-8,w=Math.min(area.clientWidth-32,h*100/L.H);V.style.width=w+"px";V.style.height=w*L.H/100+"px"};size();addEventListener("resize",size);
 /* 項目編號 -1 是 2027。每個項目 [左, 上, 寬, 高, 層] */
 const Y=[L.y[0],L.y[1],L.y[2],L.y[2]*100/376,L.y[3]],it=i=>i<0?Y:L.P[i],el=i=>i<0?yr:$(`[data-ph="${i}"]`,V),draw=i=>{const p=it(i),e=el(i);if(e)e.style.cssText=at(p,L.H)},all=()=>L.no?[...L.P.keys()]:[-1,...L.P.keys()];
 let cur=null;const undo=[],snap=()=>{undo.push(JSON.stringify([L.P,Y,L.no]));if(undo.length>60)undo.shift();ui()},ui=()=>{$$("[data-t]",box).forEach(b=>b.disabled=b.dataset.t==="Undo"?!undo.length:["Reset","2027","PNG"].includes(b.dataset.t)?false:cur===null);yr.hidden=L.no;$("[data-t='2027']",box).setAttribute("aria-pressed",!L.no)};
 const pick=i=>{if(cur!==null)el(cur)?.classList.remove("on");cur=i;if(i!==null)el(i)?.classList.add("on");ui()};
 const keep=p=>{const m=6;p[0]=Math.max(m-p[2],Math.min(100-m,p[0]));p[1]=Math.max(m-p[3],Math.min(L.H-m,p[1]))};
 const scale=(p,w)=>{w=Math.max(8,Math.min(100,w));const k=w/p[2],cx=p[0]+p[2]/2,cy=p[1]+p[3]/2;p[2]=w;p[3]*=k;p[0]=cx-w/2;p[1]=cy-p[3]/2};
 /* 往上或往下一層：換到下一個有重疊到的項目的另一邊 */
 const layer=(i,d)=>{const o=all().sort((a,b)=>it(a)[4]-it(b)[4]),n=o.indexOf(i),a=it(i),hit=k=>{const b=it(k);return Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0])>.5&&Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1])>.5};let k=n+d;while(k>=0&&k<o.length&&!hit(o[k]))k+=d;if(k<0||k>=o.length)return;o.splice(n,1);o.splice(k,0,i);o.forEach((q,z)=>{it(q)[4]=z+1;draw(q)});el(i).classList.add("on")};
 const pts=new Map();let g=null;const start=()=>{const a=[...pts.values()],p=it(cur);g={p:[...p],x:a.reduce((s,q)=>s+q.x,0)/a.length,y:a.reduce((s,q)=>s+q.y,0)/a.length,d:a.length>1?Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y):0,moved:g?.moved}};
 area.onpointerdown=e=>{e.preventDefault();if(pts.size>1)return;if(!pts.size){const t=e.target.closest(".ph,.yr");if(!t){pick(null);return}pick(t===yr?-1:+t.dataset.ph);g=null}pts.set(e.pointerId,{x:e.clientX,y:e.clientY});try{area.setPointerCapture(e.pointerId)}catch{}start()};
 area.onpointermove=e=>{if(!pts.has(e.pointerId)||cur===null)return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});const a=[...pts.values()],u=V.clientWidth/100,x=a.reduce((s,q)=>s+q.x,0)/a.length,y=a.reduce((s,q)=>s+q.y,0)/a.length;
  if(!g.moved){if(a.length<2&&Math.hypot(x-g.x,y-g.y)<4)return;snap();g.moved=1}
  const p=it(cur);p.splice(0,4,...g.p.slice(0,4));if(g.d&&a.length>1)scale(p,g.p[2]*Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)/g.d);p[0]+=(x-g.x)/u;p[1]+=(y-g.y)/u;keep(p);draw(cur);el(cur).classList.add("on")};
 area.onpointerup=area.onpointercancel=e=>{if(!pts.delete(e.pointerId))return;if(pts.size)start();else g=null};
 const step=f=>{snap();const p=it(cur);f(p);keep(p);draw(cur)};
 box.onkeydown=e=>{if(e.key==="Escape"){e.stopPropagation();close();return}const t=e.target.closest(".ph");if(!t)return;pick(+t.dataset.ph);const m={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(m){e.preventDefault();step(p=>{p[0]+=m[0];p[1]+=m[1]})}else if(e.key==="+"||e.key==="=")step(p=>scale(p,p[2]*1.08));else if(e.key==="-")step(p=>scale(p,p[2]/1.08))};
 const close=()=>{removeEventListener("resize",size);document.documentElement.style.overflow="";box.remove();$("#arrb")?.focus()};
 box.onclick=e=>{e.stopPropagation();const b=e.target.closest("[data-x],[data-t]");if(!b)return;const t=b.dataset.t;
  if(b.dataset.x){if(b.dataset.x==="ok"&&undo.length){const f=a=>a.map(n=>+n.toFixed(2)),old=store.meta.get("board")||null;store.save("meta","board",{j:JSON.stringify({no:L.no,H:+L.H.toFixed(2),p:L.P.map(p=>f([p[0],p[1],p[2],p[4]])),y:f([Y[0],Y[1],Y[2],Y[4]])})});toast("Board saved",()=>store.save("meta","board",old))}close()}
  else if(t==="Undo"){const o=JSON.parse(undo.pop());L.P=o[0];Y.splice(0,5,...o[1]);L.no=o[2];if(L.no&&cur===-1)pick(null);all().forEach(draw);if(cur!==null)el(cur)?.classList.add("on");ui()}
  else if(t==="PNG")savePNG({...L,y:[Y[0],Y[1],Y[2],Y[4]]},b);
  else if(t==="2027"){snap();L.no=!L.no;pick(L.no?null:-1);if(!L.no)draw(-1),el(-1).classList.add("on")}
  else if(t==="Reset"){snap();const D=Y27.collage(BOARD,L.R),k=L.H/D.H;D.P.forEach((p,i)=>{L.P[i]=[p[0],p[1]*k,p[2],p[3],p[4]]});Y.splice(0,5,BOARD.yr[0],BOARD.yr[1]*L.H/100,BOARD.yr[2],BOARD.yr[2]*100/376,90);L.no=!!BOARD.no;all().forEach(draw);pick(null)}
  else if(cur!==null){if(t==="Front"||t==="Back"){snap();layer(cur,t==="Front"?1:-1)}else step(p=>scale(p,p[2]*(t==="Bigger"?1.08:1/1.08)))}};
 ui();$("[data-x=no]",box).focus()};
/* 一次可以選很多張：第一張放進點到的那格，其他依序放進空格 */
const editPhoto=i=>{const next=i<0;if(next)i=Math.max(0,BOARD.r.findIndex((_,k)=>!pic(k)));const id="v"+i,v=store.vision.get(id)||{},has=pic(i)&&!next;
 sheet(has?"Change photo":"Add photos",'<div><label class="btn second filebtn"><input class="vh" id="f-f" type="file" accept="image/*" multiple>Choose photos</label></div><p class="t-caption" id="f-s" role="status">Pick one, or several to fill the empty spots.</p>',has?'<button type="button" class="btn quiet" id="f-del">Remove photo</button>':"",()=>{const fs=[...$("#f-f").files];if(!fs.length)return;
  const s=$("#f-s"),b=$(".ok",dlg),free=BOARD.r.map((_,k)=>k).filter(k=>k!==i&&!pic(k)),to=[i,...free];b.disabled=true;(async()=>{let bad=0,n=0;const a=window.Y27_APP?null:await claude.use("assets").catch(()=>null);
   for(const f of fs.slice(0,to.length)){s.textContent=`Adding ${n+bad+1} of ${Math.min(fs.length,to.length)}`;try{const o=await shrink(f),d=window.Y27_APP?{p:await new Promise((r,x)=>{const q=new FileReader;q.onload=()=>r(q.result);q.onerror=x;q.readAsDataURL(o)})}:{a:(await a.upload(o)).id};store.save("vision","v"+to[n],{...d,r:o.ratio});n++}catch{bad++}}
   if(bad){s.textContent=window.Y27_APP?`Couldn’t read ${bad} photo${bad>1?"s":""}. Try a JPG or PNG.`:`${bad} photo${bad>1?"s":""} didn’t upload. Use a JPG or PNG, open this page on claude.ai, and try again.`;b.disabled=false;$("#f-f")&&($("#f-f").value="")}else if(s.isConnected)dlg.close()})();return false});
 $("#f-f").onchange=e=>{const n=e.target.files.length;$("#f-s").textContent=n?`${n} photo${n>1?"s":""} chosen. Tap the check to add.`:""};if(has)$("#f-del").onclick=()=>{store.save("vision",id,{off:1});dlg.close();toast("Photo removed",()=>store.save("vision",id,v))}};
/* 書頁上的照片：每天一張，和 Vision 存在同一個地方，編號是 d＋日期 */
/* 沒指定哪一張就是新增，可以一次選到滿三張 */
const dayPhoto=(k,n)=>{const S3=daySlots(k),id=S3[n],v=id&&store.vision.get(id),f=document.createElement("input"),put=savePic;
 const pick=to=>{f.type="file";f.accept="image/*";f.multiple=to.length>1;f.onchange=async()=>{const all=[...f.files],fs=all.slice(0,to.length);if(!fs.length)return;const was=to.map(x=>[x,store.vision.get(x)||null]);let ok=0;toast(fs.length>1?`Adding ${fs.length} photos`:"Adding photo");for(const x of fs)try{await put(to[ok],x);ok++}catch{}
   if(!ok)return toast("Couldn’t add that photo. Try a JPG or PNG.");toast(all.length>to.length?`Added ${ok}. A day holds 3 photos.`:ok<fs.length?`Added ${ok} of ${fs.length}`:ok>1?`${ok} photos added`:"Photo added",()=>was.slice(0,ok).forEach(([x,o])=>store.save("vision",x,o)))};f.click()},free=()=>S3.filter(x=>!ph(store.vision.get(x)||{}));
 if(!v){const t=free();return t.length&&pick(t)}
 sheet("Photo for "+md(k),"",`${free().length?'<button type="button" class="btn second" id="f-more">Add another</button>':""}<button type="button" class="btn second" id="f-ch">Replace this one</button><button type="button" class="btn quiet" id="f-del">Remove photo</button>`,()=>{});if($("#f-more"))$("#f-more").onclick=()=>{dlg.close();pick(free())};$("#f-ch").onclick=()=>{dlg.close();pick([id])};$("#f-del").onclick=()=>{dlg.close();store.save("vision",id,null);toast("Photo removed",()=>store.save("vision",id,v))}};
const moveLeft=s=>{const c=s==="m"?list("m","2027-"+pad(month)):list("w",week),o=c.filter(t=>!t.d);o.forEach(t=>put(t.id,{...t,k:t.s==="m"?"2027-"+pad(month+1):addDays(t.k,7)}));toast(`${goalsN(o.length)} moved to next ${s==="m"?"month":"week"}`,()=>o.forEach(t=>put(t.id,t)))};
/* ---- 事件 ---- */
document.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
 if(b.id==="add")openNew();else if(d.on){on=+d.on;P.today.fill()}else if(d.go)go(d.go);
 else if(d.tick)tick(d.tick,b);else if(d.ungoal)unGoal(+d.ungoal);else if(d.edit)editTask(d.edit);else if(d.goal)editGoal(+d.goal);else if(d.bingo)stampGoal(+d.bingo,b);else if(d.charm){/* 墜子會疊在一起：選中心離手指最近的那顆 */const c=e.clientX?$$("[data-charm]").map(x=>{const r=x.getBoundingClientRect();return[Math.hypot(r.x+r.width/2-e.clientX,r.y+r.height/2-e.clientY),+x.dataset.charm]}).sort((a,b)=>a[0]-b[0])[0][1]:+d.charm;sel1=sel1===c?-1:c;P.bingo.fill()}else if("arr"in d)arrange();else if(d.ph)editPhoto(d.ph==="next"?-1:+d.ph);else if("close"in d)dlg.close();else if(d.move)moveLeft(d.move);
 else if(d.d&&page==="month")openWeek(d.d);else if("paste"in d)pasteIn();else if(d.book)go("book-"+d.book);else if(d.photo)dayPhoto(d.photo,d.slot);else if(d.gym)gym(d.gym);else if(d.newlog)editLog(d.newlog);else if(d.log)editLog("",d.log);else if(d.bk){const n=`2027-backup-${today}.json`,f=new File([JSON.stringify(store.dump())],n,{type:"application/json"});if(matchMedia("(pointer:coarse)").matches&&navigator.canShare?.({files:[f]}))navigator.share({files:[f]}).catch(()=>{});else{const a=document.createElement("a");a.href=URL.createObjectURL(f);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}}});
main.addEventListener("submit",e=>{e.preventDefault();add(e.target)});
/* 注音、拼音選字時的 Enter 不算送出 */
main.addEventListener("keydown",e=>{if(e.key==="Enter"&&(e.isComposing||e.keyCode===229)&&e.target.closest("[data-add]")){const f=e.target.form,no=x=>{x.preventDefault();x.stopImmediatePropagation()};f.addEventListener("submit",no,{once:true});setTimeout(()=>f.removeEventListener("submit",no))}});
/* 左右滑：換月、換週 */
let sw=null;main.addEventListener("touchstart",e=>{const t=e.touches[0],z=e.target.closest("[data-swipe]");sw=z&&e.touches.length<2?{z:z.dataset.swipe,x:t.clientX,y:t.clientY}:null},{passive:true});
main.addEventListener("touchend",e=>{const w=sw,t=e.changedTouches[0];sw=null;if(!w)return;const x=t.clientX-w.x,y=t.clientY-w.y,n=x<0?1:-1;if(Math.abs(x)<56||Math.abs(x)<2*Math.abs(y))return;if(w.z==="month"){if(month+n>0&&month+n<13)go("month-"+(month+n))}else{const k=monday(addDays(week,n*7));if(k!==week)go("week-"+k)}});
const restore=v=>{try{store.load(JSON.parse(v));toast("Backup imported")}catch{toast("This isn’t a 2027 Planner backup")}};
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
