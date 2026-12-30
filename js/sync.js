/* 待辦和使用者自己的 Google 試算表同步。只在手機網站用；沒連線時手帳照常存在裝置裡，連上再補傳。
   base 是上次兩邊一致時的樣子，用來分辨是哪一邊改的 */
{
const CID="1005296702474-nk1v4eu1ikqm7uqv9oq9jn3h9it9paat.apps.googleusercontent.com",SCOPE="https://www.googleapis.com/auth/drive.file",BACK=new URL("./",location.href).href.split(/[?#]/)[0],K="y27-sync";
const COLS=["t","k","d","c","o"],HEAD=["ID","To-do","Day","Done","Color","Order"],DAY=/^\d{4}-\d\d-\d\d$/,KEEP=14;
let S={};try{S=JSON.parse(localStorage.getItem(K))||{}}catch{}
const keep=()=>{try{localStorage.setItem(K,JSON.stringify(S))}catch{}};
let state="",busy=false,again=false,timer,touched=false;
const tell=x=>{state=x;dispatchEvent(new Event("y27sync"))},live=()=>S.on&&S.tok&&S.exp>Date.now()+6e4;
/* 登入：跳去 Google 再回來。silent 不會要求輸入，回不來就等使用者自己按 */
const leave=silent=>{S.st=(silent?"silent.":"ask.")+crypto.randomUUID();S.hash=location.hash;S.tried=Date.now();keep();
 const q=new URLSearchParams({client_id:CID,redirect_uri:BACK,response_type:"token",scope:SCOPE,state:S.st,include_granted_scopes:"true"});if(silent)q.set("prompt","none");location.assign("https://accounts.google.com/o/oauth2/v2/auth?"+q)};
/* 從 Google 回來：先把憑證從網址拿掉，再回到原本那一頁。要在 app.js 之前跑 */
const h=new URLSearchParams(location.hash.slice(1));
if(h.has("state")&&(h.has("access_token")||h.has("error"))){const ok=S.st&&S.st===h.get("state");history.replaceState(null,"",BACK+(ok&&/^#[\w-]*$/.test(S.hash||"")?S.hash:""));
 if(ok){if(h.get("access_token")){S.tok=h.get("access_token");S.exp=Date.now()+(+h.get("expires_in")||0)*1e3;S.on=true;S.need=false}else if(S.on)S.need=true;else state="Not connected. Try again when you’re ready."}
 S.st=S.hash=null;keep()}
const api=async(p,method="GET",body)=>{const r=await fetch("https://sheets.googleapis.com/v4/spreadsheets"+p,{method,headers:{Authorization:"Bearer "+S.tok,"Content-Type":"application/json"},body:body&&JSON.stringify(body)});
 if(r.status===401){S.tok="";keep()}if(!r.ok)throw Object.assign(Error("sheet"),{code:r.status});return r.json()};
const make=async()=>{const text={userEnteredFormat:{numberFormat:{type:"TEXT"}}};
 const r=await api("","POST",{properties:{title:"2027 Planner To-dos"},sheets:[{properties:{sheetId:0,title:"Tasks",gridProperties:{rowCount:2000,columnCount:6,frozenRowCount:1}}}]});
 await api(`/${r.spreadsheetId}:batchUpdate`,"POST",{requests:[{repeatCell:{range:{sheetId:0},cell:text,fields:"userEnteredFormat.numberFormat"}},{updateDimensionProperties:{range:{sheetId:0,dimension:"COLUMNS",startIndex:1,endIndex:2},properties:{pixelSize:360},fields:"pixelSize"}}]});
 await api(`/${r.spreadsheetId}/values/Tasks!A1:F1?valueInputOption=RAW`,"PUT",{values:[HEAD]});S.id=r.spreadsheetId;S.base={};keep()};
const row=t=>COLS.map(c=>String(t[c]??"")),same=(a,b)=>!!a&&!!b&&a.every((x,i)=>x===b[i]);
/* 試算表是外面來的內容，每一格都先檢查；不合規矩的那格用 was 代替 */
const good=[x=>x.trim()&&x.length<=200,x=>DAY.test(x),x=>x===""||DAY.test(x),x=>/^[a-z]{1,12}$/.test(x),x=>/^\d{1,16}$/.test(x)];
const read=(cells,was)=>COLS.map((_,i)=>{const x=String(cells[i+1]??"");return good[i](x)?x:was?was[i]:null});
const old=()=>{const d=new Date();d.setDate(d.getDate()-KEEP);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const mine=()=>{const cut=old();return new Map([...store.tasks].filter(([id,t])=>t.s==="d"&&(!t.d||t.d>=cut)&&/^[\w-]+$/.test(id)).map(([id,t])=>[id,row(t)]))};
const dirty=()=>{const m=mine(),b=S.base||{};return m.size!==Object.keys(b).length||[...m].some(([id,r])=>!same(r,b[id]))};
const run=async()=>{
 if(!S.on||store.mode!=="local"||store.bad)return;if(!live()){tell("");return}if(busy){again=true;return}
 busy=true;tell("");try{
  if(!S.id)await make();
  const v=(await api(`/${S.id}/values/Tasks!A1:F`)).values||[];if(v[0]?.[0]!=="ID")throw Object.assign(Error("sheet"),{code:"head"});
  /* 裝置上的待辦整個空掉時，不當成是使用者刪的，改從試算表拿回來 */
  if(!store.tasks.size&&Object.keys(S.base).length>1)S.base={};
  const L=mine(),B=S.base,at=new Map(),free=[],out=[],next={};
  v.forEach((c,i)=>{if(!i)return;if(c[0]&&/^[\w-]+$/.test(c[0])&&!at.has(c[0]))at.set(c[0],[i+1,c]);else if(!c.some(x=>x))free.push(i+1)});let end=v.length;
  const cut=old(),write=(n,cells)=>out.push({range:`Tasks!A${n}:F${n}`,values:[cells]});
  for(const id of new Set([...L.keys(),...at.keys()])){const l=L.get(id),b=B[id],r=at.get(id),loc=store.tasks.get(id);
   if(!l){if(b||loc){write(r[0],["","","","","",""]);continue}/* 裝置上沒有、以前也沒同步過：從試算表加進來 */
    const n=read(r[1]);if(n.includes(null))continue;const[t,k,d,c,o]=n;if(d&&d<cut)continue;store.save("tasks",id,{t,s:"d",k,c,d,o:+o});next[id]=n;continue}
   if(!r){write(free.shift()||++end,[id,...l]);next[id]=l;continue}
   /* 兩邊都有：一格一格比，手帳改過的用手帳的，不然用試算表的 */
   const rem=read(r[1],b||l),n=l.map((x,i)=>b&&x===b[i]?rem[i]:x);
   if(!same(n,l)){const[t,k,d,c,o]=n;store.save("tasks",id,{...loc,t,k,d,c,o:+o})}
   if(!same(n,COLS.map((_,i)=>String(r[1][i+1]??""))))write(r[0],[id,...n]);next[id]=n}
  if(end>1990)await api(`/${S.id}:batchUpdate`,"POST",{requests:[{updateSheetProperties:{properties:{sheetId:0,gridProperties:{rowCount:end+1000}},fields:"gridProperties.rowCount"}}]});
  if(out.length)await api(`/${S.id}/values:batchUpdate`,"POST",{valueInputOption:"RAW",data:out});
  S.base=next;S.at=Date.now();keep();busy=false;tell("")}
 catch(e){busy=false;if(e.code===404){S.id="";S.base={};keep();tell("The sheet is gone. Tap Sync now to make a new one.");return}
  tell(e.code===401?"":e.code==="head"||e.code===400?"The sheet’s layout changed, so syncing stopped. Undo that change in Google Sheets.":e.code?"Google didn’t accept the sync. Try again later.":"You’re offline. Changes will sync later.")}
 if(again){again=false;if(dirty())run()}};
/* 憑證一小時過期。打開手帳、還沒動手時靜靜續登；動過手的，等有改動要傳、手停三秒再續登；先確定連得到 Google，免得停在打不開的頁面 */
const renew=async late=>{if(!S.on||live())return;if(S.need)return ask();if(Date.now()-(S.tried||0)<6e4){if(late)rest(6e4);return}const m=moved;try{await fetch("https://accounts.google.com/generate_204",{mode:"no-cors",cache:"no-store",signal:AbortSignal.timeout(2500)})}catch{return tell("You’re offline. Changes will sync later.")}
 if((late?m===moved:!touched)&&!window.Y27.busy&&!document.hidden&&!document.querySelector("dialog[open]")&&![...document.querySelectorAll("input:not([type=file]),textarea")].some(e=>e===document.activeElement||e.value))leave(true);else if(late)rest(5e3)};
let moved=0,idle,asked=false;const rest=ms=>{clearTimeout(idle);idle=setTimeout(()=>{if(S.on&&!live()&&dirty())renew(true)},ms)};
/* 要使用者自己登入時，每次打開提醒一次 */
const ask=()=>{if(asked)return;asked=true;dispatchEvent(new Event("y27ask"))};
["pointerdown","keydown"].forEach(t=>addEventListener(t,()=>{touched=true;moved++;if(S.on&&!live()&&!S.need)rest(3e3)},true));
document.addEventListener("visibilitychange",()=>{if(document.hidden){if(live()&&dirty())run();return}touched=asked=false;live()?run():renew()});
window.Y27Sync={
 /* 換手機或重新加到主畫面時，備份檔帶著試算表編號，接回同一張，不另外開新的 */
 get sheet(){return S.id||""},adopt(id){if(S.id||S.on||!/^[\w-]{20,80}$/.test(id||""))return;S.id=id;S.base={};keep()},
 get on(){return!!S.on},get url(){return S.id?"https://docs.google.com/spreadsheets/d/"+S.id+"/edit":""},
 get text(){return!S.on?state:S.need?"Google needs you to sign in again.":busy?"Syncing":state||(S.at?"Last synced "+new Date(S.at).toLocaleString("en-US",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})+(live()?".":". Tap Sync now to sync again."):"Not synced yet.")},
 changed(){if(!S.on)return;if(!live()){if(!dirty())return;S.need?ask():rest(3e3);return}if(busy){again=true;return}clearTimeout(timer);timer=setTimeout(()=>live()&&dirty()&&run(),1200)},
 go(){if(live())run();else leave(false)},
 off(){S={id:S.id,base:{}};keep();tell("")},
 start(){live()?run():renew()}};
}
