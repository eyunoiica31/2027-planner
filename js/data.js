/* 年度目標的預設內容 [大字, 小標, 完整目標, 類別, 月份, 次數]，和資料存取 */
const GOALS=Array.from({length:25},(_,i)=>[String(i+1),"Add goal","",["Work","Language","World","Money","Life"][i/5|0],12]);
/* Vision 拼貼：cols 上中下三段的欄，fit 放大和錯位，over 貼紙和字卡 [哪張, 左, 上, 寬]，r 預設高寬比 */
const BOARD={"yr":[19,46.9,62],"cols":[[[0,9],[16,10],[28,23,42],[2,51],[19,5,48]],[[17,3],[24,8],[14,1],[25,31],[18,20]],[[11,45],[15,4],[13,43],[7,6],[50,41]],[[21,22],[49,53,29],[52,26],[46,27,30],[47,44,12]]],"fit":[[1.09,0,0,8],[1.23,0.09,0.54,28],[1.06,0.97,0,24],[1.09,0,0,38],[1.08,0.53,0.99,31],[1.05,1,0.63,26],[1.25,0.46,0.76,30],[1.3,0.2,0.57,7],[1.12,0,0.91,19],[1,0,0.84,4],[1.07,0.74,0.25,42],[1.04,0,0,44],[1,1,1,39],[1.23,0.08,0.97,12],[1.3,1,0.88,16],[1.06,0.72,0.84,35],[1,0.34,0,29],[1.19,0,0.65,36],[1.26,1,0.77,9],[1.13,1,0,15],[1.01,1,0,13],[1,0,0,27],[1,0,1,6],[1.14,0,0,22],[1.3,0.74,0,25],[1.21,1,0.56,1],[1.2,1,1,3],[1.1,0.86,0.92,10],[1.18,0.91,0,41],[1.3,0.86,1,2],[1.21,0.84,1,45],[1.15,0.5,0.83,23],0,0,0,0,0,0,0,0,0,[1.1,1,0.67,32],[1.07,0.66,0.93,18],[1.21,0.74,1,17],[1.1,1,0.6,37],[1.05,0,0.13,20],[1.1,0.83,0.63,5],[1.3,1,1,33],[1.16,1,1,14],[1.13,0,1,34],[1.01,1,0,21],[1.03,1,1,43],[1.21,0.87,0,11],[1.2,0.38,1,40],0,0,0,0,0,0],"over":[[32,70.94,24.92,17],[33,31.95,24.53,17],[34,85.5,37.65,13],[35,33.32,60.22,16],[36,73.74,60.01,13],[37,54.32,35.52,9.5],[38,1.5,23.32,17],[39,17.48,81.12,12],[40,44.4,70.47,18],[54,1.5,70.33,16],[55,32.43,8.82,13],[56,5.02,35.81,17],[57,1.5,7.6,15],[58,80.9,88.19,15],[59,73.98,0.68,18]],"r":[0.846,1.333,1.333,1.417,1.35,1,1.244,1.778,1.5,1.777,1.796,1.25,1.333,1.5,1.333,1.333,1.333,1.333,1.5,1.333,1,1,1.333,0.75,0.854,1.333,1.285,0.984,0.667,1,0.698,1.249,0.326,0.375,0.621,0.463,0.597,0.966,0.695,1.536,1.125,1.333,1.25,1.25,1.218,1.25,1.258,0.746,1.028,1.194,1.25,1.333,1.669,1,0.919,1.005,0.319,0.226,0.325,0.483]};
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
