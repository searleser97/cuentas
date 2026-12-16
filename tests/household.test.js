// Run: node tests/household.test.js  — mocked Drive API, fake data only.
const fs = require("fs"), vm = require("vm"), assert = require("assert");
const html = fs.readFileSync(__dirname + "/../index.html", "utf8");
const code = html.split(/<script>\n/)[1].split("</script>")[0];
const el = () => new Proxy(function(){}, { get:(t,k)=> k==="classList" ? {add(){},remove(){},toggle(){}} : k==="style"||k==="dataset" ? {} : k==="querySelectorAll" ? ()=>[] : t[k] ?? (typeof k==="string" ? ()=>el() : undefined), set:(t,k,v)=>{t[k]=v;return true;}, apply:()=>el() });
const els = {};
let calls = [], perms = [], cfg = null, confirms = [], answer = true, deny = false;
const ctx = { window:{CFG:{CLIENT_ID:"x",SHEET_ID:"SHEET1",TAB:"T"}}, console, sessionStorage:{getItem(){return null},setItem(){},removeItem(){}},
  document:{getElementById:id=>els[id]??(els[id]=el()), querySelector:()=>null}, setInterval:()=>0, clearInterval(){}, setTimeout, URLSearchParams, crypto:require("crypto").webcrypto,
  confirm:m=>{confirms.push(m); return answer;},
  fetch: async (url, o={}) => {
    const m = (o.method||"GET"), res = (st, body) => ({status:st, ok:st<400, json:async()=>body});
    calls.push(m+" "+url);
    if (/\/permissions/.test(url)) {
      if (deny) return res(403, {error:{message:"nope"}});
      const f = /files\/([^/]+)\/permissions/.exec(url)[1];
      if (m==="POST") { const p={id:"p"+(perms.length+1)+Math.random(), f, emailAddress:JSON.parse(o.body).emailAddress}; assert.equal(JSON.parse(o.body).role,"writer"); assert(/sendNotificationEmail=true/.test(url)); perms.push(p); return res(200,{id:p.id}); }
      if (m==="DELETE") { perms = perms.filter(p => !url.includes("/"+p.id)); return {status:204, ok:true}; }
      return res(200,{permissions:perms.filter(p=>p.f===f).map(p=>({id:p.id,emailAddress:p.emailAddress}))});
    }
    if (/\/values\/T!G2:G/.test(url)) return res(200,{values:[["Pat"],["Joint"],["Split"],["Pat"],["Sam"],[""]]});
    if (/alt=media/.test(url)) return res(200, cfg);
    if (m==="PATCH") { cfg = JSON.parse(o.body); return res(200,{}); }
    if (/\/files\?/.test(url) && m==="GET") return res(200,{files:[{id: /mimeType/.test(decodeURIComponent(url)) && /folder/.test(decodeURIComponent(url)) ? "FOLDER" : "CFG"}]});
    throw new Error("unexpected "+m+" "+url);
  } };
vm.createContext(ctx); vm.runInContext(code + "\n;this.api={addMember,removeMember,editMember,loadHousehold,get members(){return members}, get OWN(){return OWN}, setSID(v){SID=v}, setTok(){token='t'}, shares};", ctx);
const A = ctx.api; A.setSID("SHEET1"); A.setTok();
(async () => {
  cfg = {spreadsheetId:"SHEET1", other:1};
  await A.loadHousehold(); assert.deepEqual(JSON.parse(JSON.stringify(A.members)), [{name:"Pat",email:"",cardNames:[]},{name:"Sam",email:"",cardNames:[]}]); assert.equal(cfg.other, 1); assert.equal(perms.length, 0);   // seeded from sheet owners, nothing shared
  let r = await A.addMember("Alex","alex@example.com",["A. Example"]);
  assert(r.ok); assert.equal(perms.length, 2); assert.deepEqual(perms.map(p=>p.f).sort(), ["FOLDER","SHEET1"]);
  assert(confirms[0].includes("alex@example.com") && /Editor/.test(confirms[0]));
  assert.equal(cfg.members[2].email, "alex@example.com"); assert.equal(cfg.other, 1);
  r = await A.addMember("Alex2","ALEX@example.com",[]); assert(r.error); assert.equal(perms.length, 2);   // duplicate email
  r = await A.addMember("Alex","b@example.com",[]); assert(r.error);                                       // duplicate name
  r = await A.addMember("Bo","bo@example.com",[]); assert(r.ok); assert.equal(perms.length, 4);
  assert.deepEqual(Array.from(A.OWN), ["Pat","Sam","Alex","Bo","Joint"]);
  answer = false; r = await A.removeMember("Bo"); assert(r.error); assert.equal(perms.length, 4); answer = true;   // declined confirm
  r = await A.removeMember("Bo"); assert(r.ok); assert.equal(perms.length, 2); assert.deepEqual(Array.from(A.OWN), ["Pat","Sam","Alex","Joint"]);
  deny = true; r = await A.addMember("Cy","cy@example.com",[]).catch(e=>({thrown:e.message})); assert(/only the owner/.test(r.thrown)); assert.equal(A.members.length, 3); deny = false;
  r = await A.addMember("NoMail","",[]); assert(r.ok); assert.equal(perms.length, 2);   // no email: nothing shared
  console.log("ok");
})().catch(e => { console.error(e); process.exit(1); });
