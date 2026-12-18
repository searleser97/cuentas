// Run: node tests/realtotals.test.js — fake data only.
const fs = require("fs"), vm = require("vm"), assert = require("assert");
const html = fs.readFileSync(__dirname + "/../index.html", "utf8");
const code = html.split(/<script>\n/)[1].split("</script>")[0];
const el = () => new Proxy(function(){}, { get:(t,k)=> k==="classList" ? {add(){},remove(){},toggle(){}} : k==="style"||k==="dataset" ? {} : k==="querySelectorAll" ? ()=>[] : t[k] ?? (typeof k==="string" ? ()=>el() : undefined), set:(t,k,v)=>{t[k]=v;return true;}, apply:()=>el() });
const els = {};
const ctx = { window:{CFG:{CLIENT_ID:"x",SHEET_ID:"S",TAB:"T"}}, console, sessionStorage:{getItem(){return null},setItem(){},removeItem(){}},
  document:{getElementById:id=>els[id]??(els[id]=el()), querySelector:()=>null, addEventListener(){}}, setInterval:()=>0, clearInterval(){}, setTimeout, URLSearchParams, crypto:require("crypto").webcrypto, fetch:async()=>{throw new Error("no network")} };
vm.createContext(ctx); vm.runInContext(code + "\n;this.realTotals=realTotals;", ctx);
const rt = (a,j) => [...ctx.realTotals(a,j)], sum = a => Math.round(a.reduce((x,y)=>x+y,0)*100);
assert.deepEqual(rt([4258.92,2754.19],2819.60), [5668.72,4163.99]);
assert.equal(sum(rt([4258.92,2754.19],2819.60)), Math.round((4258.92+2754.19+2819.60)*100));
assert.deepEqual(rt([10,20],0.01), [10.01,20]);
assert.deepEqual(rt([10,20,30],1), [10.34,20.33,30.33]);
assert.deepEqual(rt([10,20,30],100), [43.34,53.33,63.33]);
assert.deepEqual(rt([5],7.77), [12.77]);
assert.deepEqual(rt([10,20],0), [10,20]);
assert.deepEqual(rt([-10,20],-0.01), [-10.01,20]);
assert.deepEqual(rt([-10,20],-5), [-12.5,17.5]);
assert.deepEqual(rt([],5), []);
console.log("ok");
