{
const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)],{esc,addDays,dow,pad}={pad:n=>String(n).padStart(2,"0"),...Y27};
const main=$("#main"),dlg=$("#dlg");
const localKey=()=>{const d=new Date();return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())};
let today=localKey(),page="",month=1,week="",sel="",dots=null,cover=null,lastG="bingo",lastC="month",seen=false,on=0,draft="",skip=false;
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
const goal=i=>{const g=GOALS[i],o=store.goals.get("g"+i)||{};return{i,big:o.b||g[0],small:o.b||o.l?o.l||"":g[1],text:o.t||g[2],cat:o.c||g[3],m:o.m||g[4],goal:o.g??(g[5]||0),n:o.n||0,d:o.d||""}};
const ph=v=>/^data:image\/jpeg;base64,[\w+/=]+$/.test(v.p||"")?v.p:/^[\w-]+$/.test(v.a||"")?"/_blob/"+v.a:"";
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
const row=t=>`<li class="task${t.d?" done":""}">${t.id?`<button class="tick" data-tick="${esc(t.id)}" aria-pressed="${!!t.d}" aria-label="Done: ${esc(t.t)}"><i>${I.check}</i></button><button class="txt" data-edit="${esc(t.id)}">`:`<span class="tick"><i>${I.check}</i></span><button class="txt" data-goal="${t.goal}">`}${esc(t.t)}</button></li>`;
const rows=(x,e)=>x.length?`<ul class="tasks">${x.map(row).join("")}</ul>`:e?`<p class="empty">${e}</p>`:"";
/* 首頁的一件事：一顆點和一行字 */
const block=t=>`<li class="blk" data-c="${esc(t.c||"study")}"><button class="tick" data-tick="${esc(t.id)}" aria-pressed="false" aria-label="Done: ${esc(t.t)}"><i>${S("check",18)}</i></button><button class="txt" data-edit="${esc(t.id)}">${esc(t.t)}${t.k<today?`<small>From ${rel(t.k).replace(/^Y/,"y")}</small>`:""}</button></li>`;
const adder=(id,l)=>`<form class="add big" data-add="${id}"><input class="input" aria-label="${l}" placeholder="${l}" maxlength="200" autocomplete="off" enterkeyhint="done"><button class="btn icon" aria-label="Add">${I.plus}</button></form>`;
const goalRow=g=>`<li><button data-goal="${g.i}"><span class="${g.d?"done":""}">${esc(g.text||"Not written yet")}</span><small>${g.goal&&!g.d?`${g.n} / ${g.goal}`:MN[g.m-1].slice(0,3)}</small></button></li>`;
const part=(id,h)=>{const e=document.getElementById(id);if(e&&e._h!==h){e._h=h;const f=e.contains(document.activeElement)&&document.activeElement,q=f&&["data-d","data-tick","data-edit","data-goal","data-ungoal"].map(a=>f.hasAttribute(a)&&`[${a}="${CSS.escape(f.getAttribute(a))}"]`).find(Boolean);e.innerHTML=h;if(q)$(q,e)?.focus({preventScroll:true})}};
const seg=p=>`<div class="wrap" style="padding-top:var(--space-2)"><nav class="seg" aria-label="Year goals">${[["bingo","Bingo"],["vision","Vision"],["list","List"]].map(x=>`<a href="#${x[0]}"${x[0]===p?' aria-current="page"':""}>${x[1]}</a>`).join("")}</nav></div>`;
/* 做完的一件事，最右邊放回去 */
const back=t=>`<button class="bk-t" ${t.id?`data-tick="${esc(t.id)}"`:`data-ungoal="${t.goal}"`} aria-label="Put back: ${esc(t.t)}">${S("undo",16)}</button>`;
const dRow=t=>`<li class="dn" data-c="${esc(t.c||"")}"><span class="tick"><i>${I.check}</i></span><button class="txt" ${t.id?`data-edit="${esc(t.id)}"`:`data-goal="${t.goal}"`}>${esc(t.t)}</button>${back(t)}</li>`;
/* 手機打開就看得到整個月：先排日期，剩下的高度全給海報；不夠高時日期格縮小一點 */
const pageY=e=>{let y=0;for(;e;e=e.offsetParent)y+=e.offsetTop;return y};
const fitMonth=()=>{const pt=$(".ptop"),mc=$("#mcal .mc");let top=326,y=0;if(innerWidth<900){y=parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sat"))||0;const room=()=>innerHeight-$("#nav").offsetHeight-8-(pageY(mc)+mc.offsetHeight-pageY(pt)-pt.offsetHeight)-pageY(pt);let H=room();if(H<200+y){mc.classList.add("tight");H=room()}H=Math.round(Math.max(132+y,Math.min(360+y,H)));pt.style.height=H+"px";top=pageY(pt)+H}else pt.style.height="";
 if(!cover){cover=Y27.monthPoster($("#cover"),{m:month,top,y});cover.top=top}else if(cover.top!==top){cover.update({top,y});cover.top=top}};
new ResizeObserver(()=>{if(page==="month"&&cover)fitMonth()}).observe($("#note"));
main.addEventListener("click",e=>{if(e.target.closest(".ptop")&&cover)cover.play()});
let vw=innerWidth;addEventListener("resize",()=>{if(innerWidth!==vw){vw=innerWidth;if(page==="month")P.month.fill()}});
/* 圖的下面：週、月、年直接切換，停在同一段時間。一頁只有這一個切換 */
const scope=p=>{const t=Y27.weekMonth(monday(today)),f=monday("2027-"+pad(month)+"-01"),w=p==="week"?week:p==="month"&&month!==t?(Y27.weekMonth(f)===month?f:addDays(f,7)):monday(clampD(today)),m=p==="week"?Y27.weekMonth(week):p==="month"?month:nowM();
 return(v,q,n)=>`<div class="prow"><nav class="seg scope" aria-label="Calendar view">${[["week","Week","week-"+w],["month","Month","month-"+m],["year","Year","year"]].map(x=>`<a href="#${x[2]}"${x[0]===p?' aria-current="page"':""}>${x[1]}</a>`).join("")}</nav>${v?`<nav class="tg glass" aria-label="Change ${v}"><button class="btn quiet icon" data-go="${q}" aria-label="Previous ${v}"${q?"":" disabled"}>${S("left",20)}</button><button class="btn quiet icon" data-go="${n}" aria-label="Next ${v}"${n?"":" disabled"}>${S("right",20)}</button></nav>`:""}</div>`};
/* ---- 頁面：shell 只在換頁時畫，fill 在資料改變時更新 ---- */
const P={
 today:{shell:()=>`<div class="wrap edge"><section class="dayhero"><h1><span class="vh">Today is ${DN[dow(today)]}, ${md(today)}</span><span aria-hidden="true">${MN[today.slice(5,7)-1]}<br>${DN[dow(today)]}</span></h1><p id="tcount"></p><canvas id="dday" aria-hidden="true"></canvas><div id="tbox"></div></section></div>
  <div class="wrap daily"><h2 class="vh">To do</h2><div class="seg" role="group" aria-label="Which day">${["Today","Tomorrow"].map((x,i)=>`<button data-on="${i}">${x}</button>`).join("")}</div>${adder("d","")}<div id="blocks"></div></div>`,
  fill(){const a=open0(),b=next0(),h=did().filter(t=>t.d===today),l=on?b:a,f=$("[data-add] .input");if(!dots)dots=Y27.dotDay($("#dday"),{day:+today.slice(8),m:+today.slice(5,7),intro:!seen});seen=true;
   $$("[data-on]").forEach(e=>e.setAttribute("aria-pressed",+e.dataset.on===on));f.placeholder=on?"Add for tomorrow":"Add for today";f.setAttribute("aria-label",f.placeholder);if(draft&&!f.value)f.value=draft;
   part("tcount",h.length?`${h.length} done`:"");
   part("tbox",h.length?`<ul class="did" aria-label="Done today">${h.map(t=>`<li><button ${t.id?`data-edit="${esc(t.id)}"`:`data-goal="${t.goal}"`}>${S("check",14)}<span>${esc(t.t)}</span></button>${back(t)}</li>`).join("")}</ul>`:"");
   part("blocks",l.length?`<ul class="blks">${l.map(block).join("")}</ul>`:`<p class="empty">${on?"Whatever comes to mind for tomorrow, write it here.":h.length?"All done for today.":"Nothing for today yet."}</p>`)}},
 year:{shell:()=>`<div class="wrap"><section class="hero"><h1 class="vh">2027</h1><canvas id="dots" role="img" aria-label="365 dots form 2027, one dot per day"></canvas><footer><p id="yinfo"></p></footer></section>${scope("year")()}</div>
  <div class="wrap" style="padding-top:var(--space-2)"><section class="sec full"><h2 class="vh">Calendar</h2><div id="ycal"></div></section></div>`,
  fill(){const L=lit(),set=new Set([...L].filter(k=>k.startsWith("2027")).map(k=>Math.round((Y27.toT(k)-Y27.toT("2027-01-01"))/864e5))),n=Math.round((Y27.toT(today)-Y27.toT("2027-01-01"))/864e5);
   if(!dots)dots=Y27.dotYear($("#dots"),{lit:set,today:n,intro:true,onPick:i=>openWeek(addDays("2027-01-01",i))});else dots.update({lit:set,today:n});
   part("yinfo",n<0?`${days(-n)} <br>until 2027`:n>364?`${days(set.size)} lit`:`Day ${n+1} <br>${days(set.size)} lit`);
   part("ycal",Y27.yearCal({lit:L,today}))}},
 list:{shell:()=>seg("list")+`<div class="wrap" style="padding-top:var(--space-4)"><section class="sec"><div><h1 class="t-title">Year goals</h1><p id="ycount"></p></div><div class="cols goalcols" id="ygoals"></div></section>${window.Y27_APP?`<section class="sec"><div><h2 class="t-title">Backup</h2><p class="t-caption">Your data lives only on this device. Export a copy before you switch phones or clear your browser.</p></div><div class="bk"><button class="btn second" data-bk="out">Export</button><label class="btn second filebtn"><input class="vh" id="bk-in" type="file" accept=".json,application/json">Import file</label></div><input class="input" id="bk-p" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Or paste a backup here" aria-label="Paste a backup"></section>`:""}</div>`,
  fill(){const g=goals();part("ycount",`${g.filter(x=>x.d).length} / 25 done`);
   part("ygoals",["Work","Language","World","Money","Life"].map(c=>{const x=g.filter(y=>y.cat===c).sort((a,b)=>a.m-b.m);return`<section><h3 class="t-heading">${c}</h3><ul class="goals">${x.map(goalRow).join("")}</ul></section>`}).join(""))}},
 month:{shell:()=>`<canvas class="cover" id="cover"></canvas>
  <div class="wrap"><h1 class="vh">${MN[month-1]}</h1><div class="ptop" data-swipe="month"></div>${scope("month")("month",month<2?"":"month-"+(month-1),month>11?"":"month-"+(month+1))}
  <div id="mcal" data-swipe="month"></div>
  <section class="stack mgoal"><h2 class="t-title">Goals for ${MN[month-1]}</h2>${adder("m|2027-"+pad(month),"Add a goal for "+MN[month-1])}<div id="monl"></div><button class="btn quiet" id="mvm" data-move="m">Move unfinished to next month</button></section><section id="mgs" style="padding-top:var(--space-3)"><h2 class="t-heading">Year goals due in ${MN[month-1]}</h2><div id="mgoals"></div></section></div>`,
  fill(){const p="2027-"+pad(month);
   part("mcal",Y27.monthCal(month,{today,lanes:innerWidth<900?1:2,tasks:did().filter(t=>t.d.startsWith(p)).map(t=>({t:t.t,k:t.d,c:t.c,o:t.o}))}));fitMonth();
   const ms=list("m",p);part("monl",rows(ms));$("#mvm").hidden=month>11||!ms.some(t=>!t.d);
   const g=goals().filter(x=>x.m===month);$("#mgs").hidden=!g.length;part("mgoals",`<ul class="goals">${g.map(goalRow).join("")}</ul>`)}},
 week:{shell(){const e=addDays(week,6),a=+week.slice(5,7),b=+e.slice(5,7),p=week<="2026-12-21"?"":"week-"+addDays(week,-7),n=week>="2027-12-27"?"":"week-"+addDays(week,7);return`
  <div class="wrap"><div data-swipe="week">${Y27.weekHead(week,`${md(week)} to ${a===b?+e.slice(8):md(e)}`)}</div>${scope("week")("week",p,n)}</div>
  <div class="wrap wgoal"><section class="sec"><h2 class="t-title">Goals this week</h2><div class="stack">${adder("w|"+week,"Add a goal for this week")}<div id="weekl"></div><button class="btn quiet" id="mvw" data-move="w">Move unfinished to next week</button></div></section>
  <section class="sec"><h2 class="t-title">Done</h2><div id="wdone"></div></section></div>`},
  fill(){const h=did();part("wdone",Y27.weekDone(week,{today,items:k=>h.filter(t=>t.d===k),row:dRow}));const w=list("w",week);part("weekl",rows(w));$("#mvw").hidden=week>="2027-12-27"||!w.some(t=>!t.d)}},
 bingo:{shell:()=>seg("bingo")+`<div class="wrap" style="padding-top:var(--space-4)"><section class="sec bg"><div><h1 class="t-title">2027 Bingo</h1><div class="stat" id="bstat" style="margin-top:var(--space-2)"></div></div><div class="card-b">${Y27.bingoHead()}<div class="bingo big" id="board"></div></div></section></div>`,
  fill(){const g=goals(),w=LINES.filter(l=>l.every(i=>g[i].d)),win=new Set(w.flat());part("bstat",`<p><span class="count">${g.filter(x=>x.d).length}</span><br><span class="t-caption">of 25 done</span></p><p><span class="count">${w.length}</span><br><span class="t-caption">${w.length===1?"line":"lines"}</span></p>`);
   part("board",g.map(x=>`<button class="sq${x.d?" done":""}${win.has(x.i)?" win":""}" data-goal="${x.i}" aria-label="${esc(x.text)}${x.d?", done":""}"><b>${esc(x.big)}</b><span>${x.goal&&!x.d&&x.n?`${x.n} / ${x.goal}`:esc(x.small)}</span></button>`).join(""))}},
 vision:{shell:()=>seg("vision")+`<div class="wrap" style="padding-top:var(--space-4)"><section class="sec"><div><h1 class="t-title">Vision board</h1><p style="margin-top:var(--space-1)">Tap a tile to add a photo</p><button class="btn second sayb" data-say>Edit the headline</button></div><div class="vision" id="vis"></div></section></div>`,
  fill(){const POS=[[24,16,50,66],[20,2,33,20],[50,5,34,19],[69,20,30,24],[66,42,33,20],[60,63,34,21],[34,79,33,20],[6,66,34,22],[1,43,31,25]];
   part("vis",BOARD.map((w,i)=>{const v=store.vision.get("v"+i)||{},p=POS[i],ok=ph(v);return`<button class="ph" data-ph="${i}" aria-label="${esc(v.w||w)}${ok?", change photo":", add photo"}" style="left:${3+p[0]*.94}%;top:${3+p[1]*.94}%;width:${p[2]*.94}%;height:${p[3]*.94}%">${ok?`<img src="${ok}" alt="">`:i?esc(v.w||w):"Main photo"}</button>`}).join("")+`<p class="say">${esc((store.meta.get("year")||{}).say||"2027, I’m ready")}</p>`)}}
};
/* ---- 換頁 ---- */
const go=h=>{if(location.hash==="#"+h)route();else location.hash=h};
requestAnimationFrame(()=>Y27.glass($("#nav .tabs")));
const route=()=>{const inp=$("[data-add=d] .input");if(inp)draft=inp.value;let[p,...r]=location.hash.slice(1).split("-");const arg=r.join("-");if(p==="goals")p=lastG;if(p==="cal")p=lastC;if(!P[p])p="today";
 if(p==="month")month=/^([1-9]|1[0-2])$/.test(arg)?+arg:nowM();
 if(p==="week")week=monday(/^202[67]-\d\d-\d\d$/.test(arg)&&!isNaN(Y27.toT(arg))?arg:today);
 page=p;dots=cover=null;const th=p==="month"?month:p==="week"?Y27.weekMonth(week):p==="today"?+today.slice(5,7):0,tab={week:"month",year:"month",bingo:"goals",vision:"goals",list:"goals"}[p]||p;if(tab==="month")lastC=p;if(tab==="goals"){lastG=p;document.body.dataset.theme=p==="vision"?"vision":"bingo"}else if(th)document.body.dataset.theme="m"+pad(th);else delete document.body.dataset.theme;
 $$("#nav a[data-p]").forEach(a=>a.dataset.p===tab?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"));
 document.body.classList.toggle("poster",p==="month");main.innerHTML=P[p].shell();P[p].fill();scrollTo(0,0);$$(".tg.glass").forEach(Y27.glass);if(p==="week"&&sel>=week&&sel<=addDays(week,6)&&innerWidth<900)$(`.wd-c[data-d="${sel}"]`)?.scrollIntoView();sel=""};
/* 從月曆點一天，進到那天（或那一週） */
const openWeek=k=>{sel=k;go("week-"+monday(k))};
let q=0;store.onChange=()=>{if(!page||q)return;q=requestAnimationFrame(()=>{q=0;P[page].fill()})};
/* ---- 對話框 ---- */
const sheet=(title,body,buttons,save,ok="Save")=>{dlg.innerHTML=`<form><header class="sh"><button type="button" class="btn second icon glass" data-close aria-label="Cancel">${S("x")}</button><h2 id="dt"></h2><button class="btn icon ok" aria-label="${ok}">${S("check")}</button></header>${body}${buttons?`<div class="row">${buttons}</div>`:""}</form>`;$("#dt").textContent=title;$("form",dlg).onsubmit=e=>{e.preventDefault();if(save()!==false)dlg.close()};dlg.showModal()};
const field=(l,h)=>`<label class="field"><span class="vh">${l}</span>${h.replace(" class=",` placeholder="${l}" class=`)}</label>`;
/* 往下拖標題列可以收起表單 */
{let y=null,dy=0;dlg.addEventListener("pointerdown",e=>{if(innerWidth<900&&e.target.closest(".sh")&&!e.target.closest("button")){y=e.clientY;dy=0;dlg.setPointerCapture(e.pointerId)}});
 dlg.addEventListener("pointermove",e=>{if(y===null)return;dy=Math.max(0,e.clientY-y);dlg.style.transform=`translateY(${dy}px)`});
 const end=()=>{if(y===null)return;y=null;dlg.style.transform="";if(dy>96)dlg.close()};dlg.addEventListener("pointerup",end);dlg.addEventListener("pointercancel",end)}
/* 新增：打字按 Enter 就好，沒有別的欄位。游標留著，可以接著記下一件 */
const add=f=>{const x=$(".input",f),v=x.value.trim();if(!v)return x.focus();const[s,k]=f.dataset.add.split("|"),id=newId();x.value=draft="";
 put(id,{t:v,s,k:s==="d"?on?addDays(today,1):today:k,c:Y27.CATS[store.tasks.size%5][0],d:"",o:Date.now()})};
/* 每一頁的「＋」都帶回今天，把鍵盤打開 */
const openNew=()=>{if(page!=="today"){skip=true;location.hash="today";route()}const x=$("[data-add=d] .input");x.focus({preventScroll:true});x.scrollIntoView({block:"center"})};
const setDone=(id,v)=>{const t=get(id);if(t)put(id,{...t,d:v})};
const tick=(id,b)=>{const t=get(id);if(!t)return;if(t.d){setDone(id,"");toast(t.s==="d"?t.k>today?"Back on tomorrow’s list":"Back on today’s list":"Not done yet",()=>put(id,t));return}
 const fin=()=>{setDone(id,today);toast("Done",()=>put(id,t))},li=b.closest(".blk");if(!li||li.classList.contains("go"))return li?0:fin();if(matchMedia("(prefers-reduced-motion:reduce)").matches)return fin();li.classList.add("go");setTimeout(fin,280)};
const unGoal=i=>{const o=store.goals.get("g"+i);saveGoal(i,{d:""});toast("Goal not done yet",()=>store.save("goals","g"+i,o))};
const editTask=id=>{const t=get(id);if(!t)return;let k=t.k,dd=null;const day=t.s==="d"&&!t.d;
 sheet(t.d?"Done":t.s==="d"?"To do":t.s==="w"?"Week goal":"Month goal",field("What to do",'<textarea class="input" id="f-t" rows="1" maxlength="200" required></textarea>')+(day?`<div class="seg" role="group" aria-label="Which day">${["Today","Tomorrow"].map((x,i)=>`<button type="button" data-k="${i}">${x}</button>`).join("")}</div>`:"")+(t.d?'<div id="p-d"></div>':""),(t.d?'<button type="button" class="btn second" id="f-un">Not done yet</button>':"")+'<button type="button" class="btn quiet" id="f-del">Delete</button>',()=>{const v=$("#f-t").value.trim(),cur=get(id);if(!v)return false;if(cur)put(id,{...cur,t:v,k,d:dd?dd.value:cur.d})});
 $("#f-t").value=t.t;if(t.d)dd=Y27.picker($("#p-d"),{type:"date",label:"Done on",value:t.d,min:LIM.min,max:today});
 if(day){const show=()=>$$("[data-k]",dlg).forEach(b=>b.setAttribute("aria-pressed",+b.dataset.k===+(k>today)));$$("[data-k]",dlg).forEach(b=>b.onclick=()=>{k=+b.dataset.k?addDays(today,1):t.k<=today?t.k:today;show()});show()}
 else if(t.d)$("#f-un").onclick=()=>{dlg.close();tick(id)};
 $("#f-del").onclick=()=>{dlg.close();store.save("tasks",id,null);toast("Deleted",()=>put(id,t))}};
const editGoal=i=>{const g=goal(i);let n=g.n,d=!!g.d,mon;
 sheet(g.big+" "+g.small,field("Big text, up to 5 letters",'<input class="input" id="f-b" maxlength="5" required>')+field("Label",'<input class="input" id="f-l" maxlength="9">')+field("Full goal",'<textarea class="input" id="f-t" rows="2" maxlength="200" required></textarea>')+'<div id="p-m"></div>'+(g.goal?`<div class="step"><button type="button" class="btn second icon" id="f-dn" aria-label="Minus one">${S("minus")}</button><span class="t-title"><span id="f-n" aria-live="polite">${n}</span> / ${g.goal}</span><button type="button" class="btn second icon" id="f-up" aria-label="Plus one">${I.plus}</button></div>`:"")+`<button type="button" class="swr" id="f-d" role="switch" aria-checked="${d}"><span>Done</span><i></i></button>`,"",()=>{const v=$("#f-t").value.trim();if(!v)return false;const b=$("#f-b").value.trim();if(!b)return false;saveGoal(i,{t:v,b,l:$("#f-l").value.trim(),m:mon.value,n,d:d?g.d||today:""})});
 $("#f-t").value=g.text;$("#f-b").value=g.big;$("#f-l").value=g.small;mon=Y27.picker($("#p-m"),{type:"month",label:"Due",value:g.m});const show=()=>{const b=$("#f-d");b.setAttribute("aria-checked",d);if(g.goal)$("#f-n").textContent=n};$("#f-d").onclick=()=>{d=!d;show()};if(g.goal){$("#f-dn").onclick=()=>{n=Math.max(0,n-1);if(n<g.goal)d=false;show()};$("#f-up").onclick=()=>{n++;if(n>=g.goal)d=true;show()}}};
const shrink=async f=>{const b=await createImageBitmap(f),k=Math.min(1,1600/Math.max(b.width,b.height)),c=document.createElement("canvas");c.width=b.width*k;c.height=b.height*k;c.getContext("2d").drawImage(b,0,0,c.width,c.height);return new Promise((r,x)=>c.toBlob(o=>o?r(o):x(Error("blob")),"image/jpeg",.86))};
const editPhoto=i=>{const id="v"+i,v=store.vision.get(id)||{};
 sheet(ph(v)?"Change photo":"Add photo",'<div><label class="btn second filebtn"><input class="vh" id="f-f" type="file" accept="image/*">Choose a photo</label><img id="f-p" alt="" hidden></div>'+(i?field("Text to show without a photo",'<input class="input" id="f-w" maxlength="12">'):"")+'<p class="t-caption" id="f-s" role="status"></p>',ph(v)?'<button type="button" class="btn quiet" id="f-del">Remove photo</button>':"",()=>{const f=$("#f-f").files[0],w=i?$("#f-w").value.trim():"";if(!f){store.save("vision",id,{...v,w});return}
  const s=$("#f-s"),b=$(".ok",dlg);s.textContent="Uploading";b.disabled=true;(async()=>{try{if(window.Y27_APP){const p=await new Promise(async(r,x)=>{const d=new FileReader;d.onload=()=>r(d.result);d.onerror=x;d.readAsDataURL(await shrink(f).catch(x))});store.save("vision",id,{w,p});if(s.isConnected)dlg.close();return}const a=await claude.use("assets");if(!a)throw Error("no assets");const r=await a.upload(await shrink(f));store.save("vision",id,{w,a:r.id});if(s.isConnected)dlg.close()}catch{s.textContent=window.Y27_APP?"Couldn’t read this photo. Try a JPG or PNG.":"The photo didn’t upload. Use a JPG or PNG, open this page on claude.ai, and try again.";b.disabled=false}})();return false});
 $("#f-f").onchange=e=>{const f=e.target.files[0],p=$("#f-p");if(p.src)URL.revokeObjectURL(p.src);p.hidden=!f;if(f){p.src=URL.createObjectURL(f);$("#f-s").textContent=""}};if(i)$("#f-w").value=v.w||BOARD[i];if(ph(v))$("#f-del").onclick=()=>{store.save("vision",id,{...v,a:"",p:""});dlg.close();toast("Photo removed",()=>store.save("vision",id,v))}};
const editSay=()=>{sheet("Headline",field("One line",'<input class="input" id="f-t" maxlength="24" required>'),"",()=>{const v=$("#f-t").value.trim();if(!v)return false;store.save("meta","year",{...store.meta.get("year"),say:v})});$("#f-t").value=(store.meta.get("year")||{}).say||"2027, I’m ready"};
const moveLeft=s=>{const c=s==="m"?list("m","2027-"+pad(month)):list("w",week),o=c.filter(t=>!t.d);o.forEach(t=>put(t.id,{...t,k:t.s==="m"?"2027-"+pad(month+1):addDays(t.k,7)}));toast(`${goalsN(o.length)} moved to next ${s==="m"?"month":"week"}`,()=>o.forEach(t=>put(t.id,t)))};
/* ---- 事件 ---- */
document.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
 if(b.id==="add")openNew();else if(d.on){on=+d.on;P.today.fill()}else if(d.go)go(d.go);
 else if(d.tick)tick(d.tick,b);else if(d.ungoal)unGoal(+d.ungoal);else if(d.edit)editTask(d.edit);else if(d.goal)editGoal(+d.goal);else if(d.ph)editPhoto(+d.ph);else if("say"in d)editSay();else if("close"in d)dlg.close();else if(d.move)moveLeft(d.move);
 else if(d.d&&page==="month")openWeek(d.d);else if(d.bk){const n=`2027-backup-${today}.json`,f=new File([JSON.stringify(store.dump())],n,{type:"application/json"});if(matchMedia("(pointer:coarse)").matches&&navigator.canShare?.({files:[f]}))navigator.share({files:[f]}).catch(()=>{});else{const a=document.createElement("a");a.href=URL.createObjectURL(f);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}}});
main.addEventListener("submit",e=>{e.preventDefault();add(e.target)});
/* 注音、拼音選字時的 Enter 不算送出 */
main.addEventListener("keydown",e=>{if(e.key==="Enter"&&(e.isComposing||e.keyCode===229)&&e.target.closest("[data-add]")){const f=e.target.form,no=x=>{x.preventDefault();x.stopImmediatePropagation()};f.addEventListener("submit",no,{once:true});setTimeout(()=>f.removeEventListener("submit",no))}});
/* 左右滑：換月、換週 */
let sw=null;main.addEventListener("touchstart",e=>{const t=e.touches[0],z=e.target.closest("[data-swipe]");sw=z&&e.touches.length<2?{z:z.dataset.swipe,x:t.clientX,y:t.clientY}:null},{passive:true});
main.addEventListener("touchend",e=>{const w=sw,t=e.changedTouches[0];sw=null;if(!w)return;const x=t.clientX-w.x,y=t.clientY-w.y,n=x<0?1:-1;if(Math.abs(x)<56||Math.abs(x)<2*Math.abs(y))return;if(w.z==="month"){if(month+n>0&&month+n<13)go("month-"+(month+n))}else{const k=monday(addDays(week,n*7));if(k!==week)go("week-"+k)}});
const restore=v=>{try{store.load(JSON.parse(v));toast("Backup imported")}catch{toast("This isn’t a 2027 Planner backup")}};
document.addEventListener("change",async e=>{if(e.target.id!=="bk-in")return;const f=e.target.files[0];e.target.value="";if(f)restore(await f.text())});
/* 貼上備份：iPhone 存檔案、找檔案太麻煩 */
document.addEventListener("input",e=>{if(e.target.id!=="bk-p")return;const v=e.target.value.trim();if(!v.startsWith("{")||!v.endsWith("}"))return;e.target.value="";e.target.blur();restore(v)});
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
