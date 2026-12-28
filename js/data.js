/* 年度目標的預設內容 [大字, 小標, 完整目標, 類別, 月份, 次數]，和資料存取 */
const GOALS=Array.from({length:25},(_,i)=>[String(i+1),"Add goal","",["Work","Language","World","Money","Life"][i/5|0],12]);
const BOARD=["2027",...Array(8).fill("Add photo")];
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
store.load=o=>{if(!o||o.app!==LS||!NAMES.every(n=>Array.isArray(o[n])&&o[n].every(e=>Array.isArray(e)&&typeof e[0]==="string"&&/^[\w-]+$/.test(e[0])&&e[1]&&typeof e[1]==="object")))throw Error("format");NAMES.forEach(n=>o[n].forEach(([k,v])=>store.save(n,k,v)))};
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
