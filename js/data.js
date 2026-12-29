/* 年度目標的預設內容 [大字, 小標, 完整目標, 類別, 月份, 次數]，和資料存取 */
const GOALS=Array.from({length:25},(_,i)=>[String(i+1),"Add goal","",["Work","Language","World","Money","Life"][i/5|0],12]);
/* Vision 拼貼：cols 上中下三段的欄，fit 放大和錯位，over 貼紙和字卡 [哪張, 左, 上, 寬]，r 預設高寬比 */
const BOARD={"yr":[23,43,54],"cols":[[[0,51],[14,27],[6,53],[67,19],[44,2],[45,63]],[[16,5,46],[60,9],[28,22,4],[29,3,47],[50,7]],[[13,52],[62,21,20],[30,18,15],[64,8],[12,31,61]],[[23,24,17],[26,43],[1,48],[42,41],[25,49],[10,11]]],"fit":[[1.02,0,0,47],[1.3,0.57,0.84,1],[1.07,1,1,20],[1.09,0.77,0.82,27],[1.05,0.98,0.74,33],[1.11,0,0.74,43],[1.07,0.85,0,35],[1.3,1,0.1,23],[1.13,1,0.21,12],[1,0.61,0.98,46],[1.15,1,0.62,9],[1.16,1,1,11],[1.04,1,0,34],[1.03,0,0.45,21],[1.3,0.4,0,15],[1.14,0.67,0.48,32],[1.12,0,0.64,7],[1.19,0,1,6],[1.24,0.39,1,17],[1.14,0.91,0.33,28],[1.05,0.38,0,41],[1.3,0,1,14],[1.08,0.55,1,4],[1.2,0,0,48],[1.19,0,0,19],[1.13,0.11,0.06,8],[1.3,0.27,0.98,22],[1.21,0.51,1,40],[1.22,0.83,0.48,37],[1.08,0.82,1,31],[1.1,0.69,0,45],[1.08,1,0.8,39],0,0,0,0,0,0,0,0,0,[1.11,0,1,16],[1.15,0,0.64,18],[1.09,0.13,1,5],[1.11,1,0,36],[1.1,1,0,38],[1.29,0,1,10],[1.16,0.35,0.8,30],[1.29,0.38,1,3],[1.01,0.28,1,24],[1.09,1,1,2],[1.01,0,0,50],[1.06,0,0.83,51],[1.18,0.96,0.15,29],0,0,0,0,0,0,[1.11,0.9,0.66,26],[1.18,1,1,42],[1.16,0.82,0.86,25],[1.05,1,0.59,13],[1.03,0.71,0,44],0,0,[1.02,1,0,49],0,0],"over":[[32,76.21,47.82,14.96],[33,7.23,78.26,14.96],[34,78.88,8.26,11.44],[35,7.66,5.4,14.08],[36,47.36,23.85,11.44],[37,13.62,87.98,8.36],[38,44.83,34.58,14.96],[39,10.4,46.63,9.5],[40,67.83,60.66,14.96],[54,51.06,62.78,14.08],[55,48,4.84,11.44],[56,43.52,88.75,14.96],[57,7.1,28.32,13.2],[58,31.8,69.21,13.2],[59,72.72,78.37,14.96],[65,71.2,27.53,16,81],[66,19.68,17.01,16],[68,83,30.09,17],[69,7.5,62.05,15]],"r":[0.846,1.333,1.333,1.417,1.35,1,1.244,1.778,1.5,1.777,1.796,1.25,1.333,1.5,1.333,1.333,1.333,1.333,1.5,1.333,1,1,1.333,0.75,0.854,1.333,1.285,0.984,0.667,1,0.698,1.249,0.326,0.375,0.621,0.463,0.597,0.966,0.695,1.536,1.125,1.333,1.25,1.25,1.218,1.25,1.258,0.746,1.028,1.194,1.25,1.333,1.669,1,0.919,1.005,0.319,0.226,0.325,0.483,1.778,0.701,1.298,1.238,1.49,1.165,0.929,0.726,0.7256,0.75],"no":1};
/* 四個集合：tasks、goals、vision、meta。先改畫面再存；存不進去會提示 */
const store={tasks:new Map(),goals:new Map(),vision:new Map(),meta:new Map(),mode:"wait",onChange(){},onNote(){}};
{
const NAMES=["tasks","goals","vision","meta"],LS="y27-planner",chain={},pending=new Map();let db=null,open;const ready=new Promise(r=>open=r);
/* 沒有雲端資料庫時存在這台裝置的 IndexedDB，照片也放得下 */
const idb=()=>new Promise((r,x)=>{const q=indexedDB.open(LS,1);q.onupgradeneeded=()=>q.result.createObjectStore("kv");q.onsuccess=()=>r(q.result);q.onerror=()=>x(q.error)});
const kv=async(m,f)=>{const d=await idb();return new Promise((r,x)=>{const t=d.transaction("kv",m),q=f(t.objectStore("kv"));t.oncomplete=()=>{d.close();r(q.result)};t.onerror=t.onabort=()=>{d.close();x(t.error)}})};
/* iPhone 的 app 從背景回來時，資料庫偶爾會一時打不開，所以讀寫都多試幾次 */
const again=async f=>{for(let n=0;;n++)try{return await f()}catch(e){if(n>=4)throw e;await new Promise(r=>setTimeout(r,200*2**n))}};
/* 第二道保險，只在手機網站用：一按下去就先同步記一筆（wait），真的存好才劃掉；另外留一份文字副本（copy），資料庫整個空掉時拿來補。照片太大，不進副本 */
const ls=(k,v)=>{if(!window.Y27_APP)return null;try{if(v===undefined)return JSON.parse(localStorage.getItem(LS+k));localStorage.setItem(LS+k,JSON.stringify(v))}catch{}return null};
const wait=(p,data,del)=>{if(!window.Y27_APP||data?.p?.length>2e5)return;const w=ls("-wait")||{};if(del)delete w[p];else w[p]={d:data||null};ls("-wait",w)};
const copy=()=>ls("-copy",{at:Date.now(),...Object.fromEntries(NAMES.map(n=>[n,[...store[n]].filter(e=>!e[1].p)]))});
store.savedAt=()=>ls("-copy")?.at||0;
/* 照片一張存一格（vision/編號），加一張不必重寫全部。rev 每寫一次加一，回到前景時用來看別的視窗有沒有改過 */
const PIC="vision/",RANGE=()=>IDBKeyRange.bound(PIC,PIC+"\uffff");let rev=0;
const bumpRev=s=>{const q=s.get("rev");q.onsuccess=()=>{const n=(q.result||0)+1;s.put(n,"rev");if(rev===n-1)rev=n}};
/* 舊版把照片全放在 vision 一包：同一筆交易裡拆開，中途失敗就整個不算，照片不會掉 */
const split=()=>kv("readwrite",s=>{const q=s.get("vision");q.onsuccess=()=>{const a=q.result;if(!a?.length)return;a.forEach(([id,v])=>{const e=s.getKey(PIC+id);e.onsuccess=()=>{if(e.result===undefined)s.put(v,PIC+id)}});s.delete("vision");bumpRev(s)};return q});
/* 只改這一筆：先讀出裝置上現有的，改完再放回去。就算畫面上的資料是舊的或沒讀到，也不會蓋掉其他紀錄 */
const local=async(col,id,data)=>{try{await again(()=>kv("readwrite",s=>{bumpRev(s);if(col==="vision")return data?s.put(data,PIC+id):s.delete(PIC+id);const q=s.get(col);q.onsuccess=()=>{const m=new Map(q.result||[]);data?m.set(id,data):m.delete(id);s.put([...m],col)};return q}));if(pending.get(col+"/"+id)?.data===data){wait(col+"/"+id,null,true);copy()}if(pending.size<2)store.onNote("")}catch{store.onNote("That change didn’t save. Close the app, open it again and retry.")}};
/* 從裝置讀進畫面；還沒存完的那幾筆以畫面為準 */
const pull=async()=>{const got=[];await again(split);rev=await again(()=>kv("readonly",s=>s.get("rev")))||0;for(const n of NAMES)if(n==="vision"){let K;const V=await again(()=>kv("readonly",s=>{const q=s.getAllKeys(RANGE());q.onsuccess=()=>K=q.result;return s.getAll(RANGE())}));got.push(V.map((v,i)=>[K[i].slice(PIC.length),v]))}else got.push(await again(()=>kv("readonly",s=>s.get(n)))||[]);NAMES.forEach((n,i)=>{const m=new Map(got[i]);for(const[p,t]of pending){const[c,...r]=p.split("/"),id=r.join("/");if(c===n)t.data?m.set(id,t.data):m.delete(id)}store[n]=m})};
/* 備份：整包讀出或寫入 */
store.dump=()=>({app:LS,v:1,...Object.fromEntries(NAMES.map(n=>[n,[...store[n]]]))});
store.load=o=>{if(!o||o.app!==LS||!NAMES.every(n=>Array.isArray(o[n])&&o[n].every(e=>Array.isArray(e)&&typeof e[0]==="string"&&/^[\w-]+$/.test(e[0])&&e[1]&&typeof e[1]==="object")))throw Error("format");NAMES.forEach(n=>o[n].forEach(([k,v])=>{const e=store[n].get(k);store.save(n,k,n==="vision"&&!v.p&&!v.a&&e&&(e.p||e.a)?e:v)}))};
/* data 為 null 代表刪除 */
store.save=(col,id,data)=>{const p=col+"/"+id;if(data)store[col].set(id,data);else store[col].delete(id);const tag={data};pending.set(p,tag);wait(p,data);store.onChange();
 chain[p]=(chain[p]||Promise.resolve()).then(()=>ready).then(async()=>{if(pending.get(p)!==tag)return;if(!db){await local(col,id,tag.data);if(pending.get(p)===tag)pending.delete(p);return}
  for(let n=0;;n++)try{data?await db.doc(p).set(data):await db.doc(p).delete();if(pending.get(p)===tag)pending.delete(p);store.onNote("");return}catch(e){if(n>=2){store.onNote("Your last change didn’t save. Check your connection and try again, or reload.");return}await new Promise(r=>setTimeout(r,800*2**n))}})};
(async()=>{const slow=setTimeout(()=>store.onNote("Still connecting. Changes will save once you’re online."),10000);
 try{db=window.claude&&claude.use?await claude.use("db"):null}catch{db=null}
 if(!db){clearTimeout(slow);let bad=false;try{await pull()}catch{bad=true}store.bad=bad;
  const old=ls("-copy"),w=ls("-wait")||{},lost=!bad&&old&&NAMES.every(n=>!store[n].size)?old:null;store.mode="local";if(bad)store.onNote("Couldn’t read your saved data. It’s still on this device. Close the app and open it again.");else if(!window.Y27_APP)store.onNote("Saved only in this browser for now.");open();if(!bad&&!old&&NAMES.some(n=>store[n].size))copy();if(lost)NAMES.forEach(n=>(lost[n]||[]).forEach(([k,v])=>store.save(n,k,v)));Object.entries(w).forEach(([p,x])=>{const i=p.indexOf("/");if(!pending.has(p)||lost)store.save(p.slice(0,i),p.slice(i+1),x.d)});store.onChange();window.Y27Sync?.start();
  /* 回到前景時重讀一次，另一個視窗改過的也會跟上 */
  document.addEventListener("visibilitychange",async()=>{if(document.hidden||pending.size)return;try{if(!bad&&(await kv("readonly",s=>s.get("rev"))||0)===rev)return;await pull();if(bad){bad=store.bad=false;store.onNote("")}store.onChange()}catch{}});return}
 store.mode="db";open();let left=NAMES.length;
 NAMES.forEach(n=>{let first=true;db.collection(n).onSnapshot(s=>{const m=new Map(s.docs.map(d=>[d.id,d.data()]));for(const[p,t]of pending){const[c,id]=p.split("/");if(c===n)t.data?m.set(id,t.data):m.delete(id)}store[n]=m;if(first){first=false;if(!--left){clearTimeout(slow);store.onNote("")}}store.onChange()},()=>store.onNote("Couldn’t load your saved data. Reload to try again."))})})();
}
