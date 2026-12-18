(()=>{"use strict";
const $=s=>document.querySelector(s), KEY="iptv_manager_v1";
const empty=()=>({codes:[],subscribers:[],servers:[]});
let data=load();
function load(){try{const x=JSON.parse(localStorage.getItem(KEY));return x&&Array.isArray(x.codes)&&Array.isArray(x.subscribers)&&Array.isArray(x.servers)?x:empty()}catch{return empty()}}
function save(){localStorage.setItem(KEY,JSON.stringify(data));render()}
function id(){return Date.now().toString(36)+Math.random().toString(36).slice(2,8)}
function safe(v){return String(v??"")}
function cell(tr,value){const td=document.createElement("td");td.textContent=safe(value);tr.append(td);return td}
function button(label,action,idValue){const b=document.createElement("button");b.type="button";b.className="mini";b.textContent=label;b.dataset.action=action;b.dataset.id=idValue;return b}
function dateText(v){return v||"—"}
function render(){
 $("#codesCount").textContent=data.codes.length;$("#subsCount").textContent=data.subscribers.length;$("#serversCount").textContent=data.servers.length;
 const ct=$("#codesTable");ct.replaceChildren();$("#codesEmpty").hidden=!!data.codes.length;
 data.codes.forEach(c=>{const tr=document.createElement("tr");cell(tr,c.code);cell(tr,c.months+" شهر");cell(tr,c.status||"متاح");const td=document.createElement("td");td.append(button("نسخ","copy-code",c.id),button("حذف","delete-code",c.id));tr.append(td);ct.append(tr)});
 const st=$("#subsTable");st.replaceChildren();$("#subsEmpty").hidden=!!data.subscribers.length;
 data.subscribers.forEach(s=>{const tr=document.createElement("tr");cell(tr,s.name);cell(tr,s.phone);cell(tr,s.code);cell(tr,dateText(s.endDate));const td=document.createElement("td");td.append(button("حذف","delete-sub",s.id));tr.append(td);st.append(tr)});
 const vt=$("#serversTable");vt.replaceChildren();$("#serversEmpty").hidden=!!data.servers.length;
 data.servers.forEach(s=>{const tr=document.createElement("tr");cell(tr,s.name);cell(tr,s.url);const td=document.createElement("td");td.append(button("حذف","delete-server",s.id));tr.append(td);vt.append(tr)});
 const sel=$("#serverSelect"),old=sel.value;sel.replaceChildren(new Option("بدون تحديد",""));data.servers.forEach(s=>sel.add(new Option(s.name,s.id)));sel.value=old;
}
function makeCode(){const chars="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";let out="IPTV-";const bytes=new Uint8Array(12);if(globalThis.crypto?.getRandomValues)crypto.getRandomValues(bytes);else for(let i=0;i<bytes.length;i++)bytes[i]=Math.floor(Math.random()*256);for(let i=0;i<bytes.length;i++){out+=chars[bytes[i]%chars.length];if(i===3||i===7)out+="-"}return out}
$("#codeForm").addEventListener("submit",e=>{e.preventDefault();const months=Number(new FormData(e.currentTarget).get("months"));const code=makeCode();const item={id:id(),code,months,status:"متاح",createdAt:new Date().toISOString()};data.codes.unshift(item);save();const box=$("#newCode");box.hidden=false;box.textContent=code+" — انسخه واحفظه";});
$("#subForm").addEventListener("submit",e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget));data.subscribers.unshift({id:id(),name:f.name.trim(),phone:f.phone.trim(),code:f.code.trim(),serverId:f.serverId,startDate:f.startDate,endDate:f.endDate,createdAt:new Date().toISOString()});const match=data.codes.find(c=>c.code===f.code.trim());if(match)match.status="مستخدم";save();e.currentTarget.reset()});
$("#serverForm").addEventListener("submit",e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget));data.servers.unshift({id:id(),name:f.name.trim(),url:f.url.trim()});save();e.currentTarget.reset()});
document.addEventListener("click",async e=>{const b=e.target.closest("button[data-action]");if(!b)return;const {action,id:rid}=b.dataset;if(action==="copy-code"){const c=data.codes.find(x=>x.id===rid);if(c){try{await navigator.clipboard.writeText(c.code);b.textContent="تم النسخ"}catch{prompt("انسخ الكود:",c.code)}}return}if(!confirm("هل تريد حذف هذا السجل؟"))return;if(action==="delete-code")data.codes=data.codes.filter(x=>x.id!==rid);if(action==="delete-sub")data.subscribers=data.subscribers.filter(x=>x.id!==rid);if(action==="delete-server")data.servers=data.servers.filter(x=>x.id!==rid);save()});
function csv(rows){const text=rows.map(r=>r.map(v=>'"'+safe(v).replace(/"/g,'""')+'"').join(",")).join("\n");return "\uFEFF"+text}
function download(name,content,type){const a=document.createElement("a"),url=URL.createObjectURL(new Blob([content],{type}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$("#exportCodes").addEventListener("click",()=>download("iptv-codes.csv",csv([["code","months","status"],...data.codes.map(c=>[c.code,c.months,c.status])]),"text/csv;charset=utf-8"));
$("#exportSubs").addEventListener("click",()=>download("iptv-subscribers.csv",csv([["name","phone","code","startDate","endDate"],...data.subscribers.map(s=>[s.name,s.phone,s.code,s.startDate,s.endDate])]),"text/csv;charset=utf-8"));
$("#backupBtn").addEventListener("click",()=>download("iptv-manager-backup.json",JSON.stringify(data,null,2),"application/json"));
$("#restoreBtn").addEventListener("click",()=>$("#restoreFile").click());
$("#restoreFile").addEventListener("change",async e=>{const file=e.target.files[0];if(!file)return;try{const x=JSON.parse(await file.text());if(!Array.isArray(x.codes)||!Array.isArray(x.subscribers)||!Array.isArray(x.servers))throw Error();data=x;save();alert("تمت الاستعادة")}catch{alert("ملف النسخة الاحتياطية غير صالح")}e.target.value=""});
$("#clearBtn").addEventListener("click",()=>{if(confirm("سيتم حذف جميع البيانات المحفوظة على هذا المتصفح. هل أنت متأكد؟")){data=empty();save();$("#newCode").hidden=true}});
render();
})();