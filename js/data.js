/* 年度目標的預設內容 [大字, 小標, 完整目標, 類別, 月份, 次數]，和資料存取 */
const GOALS=Array.from({length:25},(_,i)=>[String(i+1),"Add goal","",["Work","Language","World","Money","Life"][i/5|0],12]);
/* Vision 拼貼：cols 上中下三段的欄，fit 放大和錯位，over 貼紙和字卡 [哪張, 左, 上, 寬]，r 預設高寬比 */
const BOARD={"yr":[14.0,37.19,72],"cols":[[[0,1,2],[3,4,5],[6,7],[8,9],[10,11]],[[12,13],[14,15],[16,17],[18,19]],[[20,21,22],[23,24,25],[26,27,28],[29,30,31]]],"fit":[[1.17,0,0,16],[1.07,0,0,19],[1.07,0,0.58,29],[1.32,0.09,0,2],[1.12,0.15,0.01,11],[1.07,0,0.77,24],[1.0,0,0,23],[1.03,0,0.92,30],[1.32,0.03,0,31],[1.0,0.46,1,28],[1.0,1,0,32],[1.18,1,0.28,17],[1.25,0,0.45,22],[1.32,0,1,15],[1.32,0.48,1,7],[1.32,0.19,0.8,10],[1.11,0.45,1,12],[1.32,1,0.43,5],[1.17,1,0.61,14],[1.14,1,1,3],[1.25,0,0.02,1],[1.11,0,0.93,4],[1.0,0,1,20],[1.19,0.03,0.8,9],[1.0,0,0,6],[1.31,0,1,25],[1.04,0.9,1,21],[1.11,0.34,0.41,18],[1.0,0.14,1,26],[1.08,1,1,13],[1.11,1,0.79,8],[1.14,1,1,27]],"over":[[32,1.5,17.58,21],[33,77.5,11.99,21],[34,67.4,71.48,15],[35,58.4,83.71,19],[36,39.8,11.53,15],[37,1.5,38.33,10.5],[38,78.5,54.44,20],[39,19.1,86.17,16],[40,6.1,54.17,25]],"r":[0.698,1.249,0.667,1.333,0.984,0.846,1.5,1.35,1.0,1.796,1.333,1.244,1.333,1.5,1.333,1.333,1.333,1.333,1.5,1.333,1.778,1.0,1.0,0.75,1.777,0.854,1.417,1.333,1.25,1.333,1.285,1.0,0.325,0.375,0.62,0.463,0.596,0.966,0.695,1.536,1.125]};
/* 四個集合：tasks、goals、vision、meta。先改畫面再存；存不進去會提示 */
const store={tasks:new Map(),goals:new Map(),vision:new Map(),meta:new Map(),mode:"wait",onChange(){},onNote(){}};
{
const NAMES=["tasks","goals","vision","meta"],LS="y27-planner",chain={},pending=new Map();let db=null,open;const ready=new Promise(r=>open=r);
/* 沒有雲端資料庫時存在這台裝置的 IndexedDB，照片也放得下 */
const idb=()=>new Promise((r,x)=>{const q=indexedDB.open(LS,1);q.onupgradeneeded=()=>q.result.createObjectStore("kv");q.onsuccess=()=>r(q.result);q.onerror=()=>x(q.error)});
const kv=async(m,f)=>{const d=await idb();return new Promise((r,x)=>{const t=d.transaction("kv",m),q=f(t.objectStore("kv"));t.oncomplete=()=>{d.close();r(q.result)};t.onerror=t.onabort=()=>{d.close();x(t.error)}})};
const local=async col=>{try{await kv("readwrite",s=>s.put([...store[col]],col));if(pending.size<2)store.onNote("")}catch{store.onNote("This browser can’t save data. Changes will be lost when you close the page.")}};
/* 備份：整包讀出或寫入 */
store.dump=()=>({app:LS,v:1,...Object.fromEntries(NAMES.map(n=>[n,[...store[n]]]))});
store.load=o=>{if(!o||o.app!==LS||!NAMES.every(n=>Array.isArray(o[n])&&o[n].every(e=>Array.isArray(e)&&typeof e[0]==="string"&&/^[\w-]+$/.test(e[0])&&e[1]&&typeof e[1]==="object")))throw Error("format");NAMES.forEach(n=>o[n].forEach(([k,v])=>{const e=store[n].get(k);store.save(n,k,n==="vision"&&!v.p&&!v.a&&e&&(e.p||e.a)?e:v)}))};
/* data 為 null 代表刪除 */
store.save=(col,id,data)=>{const p=col+"/"+id;if(data)store[col].set(id,data);else store[col].delete(id);const tag={data};pending.set(p,tag);store.onChange();
 chain[p]=(chain[p]||Promise.resolve()).then(()=>ready).then(async()=>{if(pending.get(p)!==tag)return;if(!db){await local(col);if(pending.get(p)===tag)pending.delete(p);return}
  for(let n=0;;n++)try{data?await db.doc(p).set(data):await db.doc(p).delete();if(pending.get(p)===tag)pending.delete(p);store.onNote("");return}catch(e){if(n>=2){store.onNote("Your last change didn’t save. Check your connection and try again, or reload.");return}await new Promise(r=>setTimeout(r,800*2**n))}})};
(async()=>{const slow=setTimeout(()=>store.onNote("Still connecting. Changes will save once you’re online."),10000);
 try{db=window.claude&&claude.use?await claude.use("db"):null}catch{db=null}
 if(!db){clearTimeout(slow);try{for(const n of NAMES)(await kv("readonly",s=>s.get(n))||[]).forEach(([k,v])=>{if(!pending.has(n+"/"+k))store[n].set(k,v)})}catch{}store.mode="local";if(!window.Y27_APP)store.onNote("Saved only in this browser for now.");open();store.onChange();return}
 store.mode="db";open();let left=NAMES.length;
 NAMES.forEach(n=>{let first=true;db.collection(n).onSnapshot(s=>{const m=new Map(s.docs.map(d=>[d.id,d.data()]));for(const[p,t]of pending){const[c,id]=p.split("/");if(c===n)t.data?m.set(id,t.data):m.delete(id)}store[n]=m;if(first){first=false;if(!--left){clearTimeout(slow);store.onNote("")}}store.onChange()},()=>store.onNote("Couldn’t load your saved data. Reload to try again."))})})();
}
