// Run: node tests/unmapped.test.js  — mocked Drive/Sheets APIs, fake data only.
const fs = require("fs"), vm = require("vm"), assert = require("assert");
const html = fs.readFileSync(__dirname + "/../index.html", "utf8");
const code = html.split(/<script>\n/)[1].split("</script>")[0];
const el = () => new Proxy(function(){}, { get:(t,k)=> k==="classList" ? {add(){},remove(){},toggle(){}} : k==="style"||k==="dataset" ? {} : k==="querySelectorAll" ? ()=>[] : t[k] ?? (typeof k==="string" ? ()=>el() : undefined), set:(t,k,v)=>{t[k]=v;return true;}, apply:()=>el() });
const els = {}; let cfg, writes = [], confirms = [];
const ctx = { window:{CFG:{CLIENT_ID:"x",SHEET_ID:"S",TAB:"T"}}, console, sessionStorage:{getItem(){return null},setItem(){},removeItem(){}},
  document:{getElementById:id=>els[id]??(els[id]=el()), querySelector:()=>null}, setInterval:()=>0, clearInterval(){}, setTimeout, URLSearchParams, crypto:require("crypto").webcrypto,
  confirm:m=>{confirms.push(m); return true;},
  fetch: async (url, o={}) => {
    const m = o.method||"GET", res = b => ({status:200, ok:true, json:async()=>b});
    if (/values\/T!H\d+$/.test(url)) return res({values:[["k"]]});
    if (/values:batchUpdate/.test(url)) { writes.push(...JSON.parse(o.body).data.map(d=>d.range)); return res({}); }
    if (/alt=media/.test(url)) return res(cfg);
    if (m==="PATCH") { cfg = JSON.parse(o.body); return res({}); }
    if (/\/files\?/.test(url)) return res({files:[{id:"X"}]});
    throw new Error("unexpected "+m+" "+url);
  } };
vm.createContext(ctx);
vm.runInContext(code + "\n;this.api={parseUnmapped,withCardName,unmappedRows,assignCard,setup(){members=[{name:'Pat',cardNames:[]},{name:'Sam',cardNames:[]}];token='t';SID='S';API='https://x';$('period').value='P1';rows=[" +
 "{row:2,key:'k',razon:{text:''},split:{},period:'P1',fuente:'AMEX',titular:'ZED  QUX',owner:'Joint'},{row:3,key:'k',razon:{text:''},split:{},period:'P1',fuente:'AMEX',titular:'ZED QUX',owner:'Sam'},{row:4,key:'k',razon:{text:''},split:{},period:'P1',fuente:'AMEX',titular:'OTHER',owner:'Joint'},{row:5,key:'k',razon:{text:''},split:{},period:'P0',fuente:'AMEX',titular:'ZED QUX',owner:'Joint'},{row:6,key:'k',razon:{text:''},split:{},period:'P1',fuente:'Costco (Citi)',titular:'ZED QUX',owner:'Joint'}]}};", ctx);
const A = ctx.api, now = Date.now(), mem = [{name:"Pat", cardNames:["Known One"]}];
const st = (t, age=0) => ({modified: now-age, text:t});
(async () => {
  assert.deepEqual([...A.parseUnmapped(st("ok\nUnmapped cardholders: ZED QUX, Known  one, Ann Bee"), now, mem)], ["ZED QUX","Ann Bee"]);
  assert.deepEqual([...A.parseUnmapped(st("Imported 3 rows"), now, mem)], []);
  assert.deepEqual([...A.parseUnmapped(st("Unmapped cardholders: ZED QUX", 25*3600e3), now, mem)], []);   // stale
  assert.deepEqual([...A.parseUnmapped(null, now, mem)], []);
  A.setup(); cfg = {spreadsheetId:"S", other:{a:1}, members:[{name:"Pat",email:"p@example.com",cardNames:[]},{name:"Sam",email:"",cardNames:["S1"]}]};
  const n = JSON.parse(JSON.stringify(A.withCardName(cfg, "Sam", "  ZED   QUX ")));
  assert.deepEqual(n.members[1].cardNames, ["S1","ZED QUX"]); assert.deepEqual(n.other, {a:1}); assert.equal(n.members[0].email, "p@example.com");
  assert.deepEqual([...A.unmappedRows("ZED QUX")].map(r=>r.row), [2]);
  await A.assignCard("ZED QUX", "Sam");
  assert.deepEqual(cfg.members[1].cardNames, ["S1","ZED QUX"]); assert.deepEqual(cfg.other, {a:1});
  assert(/update the 1 rows/.test(confirms[0])); assert.deepEqual(writes.sort(), ["T!C2","T!G2"]);
  console.log("ok");
})().catch(e => { console.error(e); process.exit(1); });
