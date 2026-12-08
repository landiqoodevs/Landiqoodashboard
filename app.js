const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const h=(t,a={},...k)=>{const e=document.createElement(t);for(const[x,v]of Object.entries(a)){if(v==null||v===false)continue;if(x==="class")e.className=v;else if(x.startsWith("on"))e.addEventListener(x.slice(2),v);else if(x==="value")e.value=v;else e.setAttribute(x,v===true?"":v)}k.flat(Infinity).forEach(c=>e.append(c instanceof Node?c:document.createTextNode(c??"")));return e};
let tt;const toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(tt);tt=setTimeout(()=>t.classList.remove("on"),3200)};
const okUrl=u=>/^https?:\/\//i.test(u||"");
const fmt=d=>d?new Date(d).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"}):"";
const daysTo=d=>d?Math.ceil((new Date(d+"T23:59:59")-new Date())/864e5):null;
const addDays=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)};
let projects=[],view="overview",flt="All",qry="";
const pageUrl=p=>new URL(p,location.href).href;
/* Card images: a screenshot of the live website, fetched once from Microlink when you add the link, then stored as an image address. Visitors never trigger a capture. */
const mlKey=()=>{try{return localStorage.getItem("lq-mlkey")||""}catch(e){return""}};
async function fetchShot(url){
 const q=new URLSearchParams({url,screenshot:"true",meta:"false"}),key=mlKey(),ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),30000);
 try{const r=await fetch("https://api.microlink.io/?"+q,{headers:key?{"x-api-key":key}:{},signal:ctl.signal});
  const j=await r.json().catch(()=>({}));
  if(j.status==="success"&&j.data&&j.data.screenshot&&/^https:\/\//.test(j.data.screenshot.url||""))return j.data.screenshot.url;
  throw new Error(j.message||(r.status===429?"the free daily limit was reached":"no screenshot was returned"))}
 catch(e){throw new Error(e.name==="AbortError"?"the request timed out":e.message)}finally{clearTimeout(to)}}
const download=(name,text,type="application/json")=>{const a=h("a",{href:URL.createObjectURL(new Blob([text],{type})),download:name});document.body.append(a);a.click();a.remove()};
const handoffUrl=t=>(LQ.siteUrl?LQ.siteUrl.replace(/\/?$/,"/")+"handoff.html":new URL("../handoff.html",location.href).href)+"?t="+t;

/* ---------- boot + login ---------- */
const demoOK=()=>!!LQ.allowDemo||/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)||new URLSearchParams(location.search).has("demo");
async function boot(){
 const local=Store.mode==="local";
 if(local&&!demoOK()){$("#boot").hidden=true;$("#login").hidden=false;$("#lcreds").hidden=true;$("#lbtn").hidden=true;$("#lerr").textContent="";$("#lmode").textContent="This dashboard is not connected to its database yet. Follow appwrite/SETUP.md, then fill in js/config.js.";return}
$("#lmode").textContent=local?"Local demo mode: your data stays in this browser only. Connect Appwrite to make it real.":"Sign in with your admin account.";
 $("#lcreds").hidden=local;$("#lbtn").textContent=local?"Open demo dashboard":"Sign in";
 let u=null;try{u=await Store.init()}catch(e){}
 $("#boot").hidden=true;if(u)return enter(u);$("#login").hidden=false}
$("#lf").addEventListener("submit",async e=>{e.preventDefault();const b=$("#lbtn"),er=$("#lerr");er.textContent="";
 if(Store.mode!=="local"&&(!$("#le").value||!$("#lp").value)){er.textContent="Enter your email and password.";return}
 b.disabled=true;b.textContent="Signing in…";
 try{const u=await Store.login($("#le").value.trim(),$("#lp").value);$("#lp").value="";await enter(u)}
 catch(x){er.textContent=x.code===401?"Those details did not match. Please try again.":"Could not sign in: "+x.message}
 b.disabled=false;b.textContent=Store.mode==="local"?"Open demo dashboard":"Sign in"});
async function enter(u){$("#login").hidden=true;$("#app").hidden=false;
 const mb=$("#modeBadge");mb.textContent=Store.mode==="local"?"Local demo":"Connected: "+(u.email||"admin");mb.classList.toggle("warn",Store.mode==="local");
 await refresh();show("overview")}
$("#out").addEventListener("click",async()=>{await Store.logout();location.reload()});
async function refresh(){try{projects=await Store.listProjects()}catch(e){projects=[];toast("Could not load projects: "+e.message)}}
$$(".tabs button").forEach(b=>b.addEventListener("click",()=>show(b.dataset.v)));
function show(v){view=v;$$(".tabs button").forEach(b=>{if(b.dataset.v===v)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
 ["overview","projects","settings"].forEach(x=>$("#v-"+x).hidden=x!==v);({overview:renderOverview,projects:renderProjects,settings:renderSettings})[v]()}

/* ---------- overview ---------- */
function renderOverview(){const r=$("#v-overview");
 const by=s=>projects.filter(p=>p.status===s).length,active=projects.filter(p=>p.status!=="Delivered").length;
 const soon=projects.filter(p=>p.status!=="Delivered"&&p.due&&daysTo(p.due)<=7).sort((a,b)=>a.due.localeCompare(b.due));
 const recent=projects.filter(p=>p.delivery&&p.delivery.deliveredAt).sort((a,b)=>b.delivery.deliveredAt.localeCompare(a.delivery.deliveredAt)).slice(0,5);
 const max=Math.max(1,...STATUSES.map(by));
 r.replaceChildren(
  h("div",{class:"head"},h("div",{},h("h2",{},"Overview"),h("p",{class:"sub"},"Where every project stands right now.")),h("button",{class:"btn pri",type:"button",onclick:()=>openEditor(blankProject())},"+ New project")),
  h("div",{class:"stats"},[["Total projects",projects.length],["In progress",active],["In review",by("Review")],["Delivered",by("Delivered")]].map(([l,n])=>h("div",{class:"stat"},h("b",{},String(n)),h("span",{},l)))),
  h("div",{class:"two"},
   h("div",{class:"panel"},h("h3",{},"Pipeline"),h("div",{class:"pipe"},STATUSES.map(s=>h("div",{},h("span",{},s),h("i",{},h("u",{style:`width:${by(s)/max*100}%`})),h("b",{},String(by(s))))))),
   h("div",{},
    h("div",{class:"panel"},h("h3",{},"Needs attention"),soon.length?h("ul",{class:"list"},soon.map(p=>{const d=daysTo(p.due);return h("li",{},h("span",{},p.name),h("span",{class:"pill "+(d<0?"Review":"")},d<0?`${-d} day${d===-1?"":"s"} overdue`:d===0?"Due today":`Due in ${d} day${d===1?"":"s"}`))})):h("p",{class:"muted"},"Nothing due in the next 7 days.")),
    h("div",{class:"panel"},h("h3",{},"Recently delivered"),recent.length?h("ul",{class:"list"},recent.map(p=>h("li",{},h("span",{},p.name),h("span",{class:"muted"},fmt(p.delivery.deliveredAt))))):h("p",{class:"muted"},"No deliveries recorded yet.")))))}

/* ---------- projects ---------- */
function renderProjects(){const r=$("#v-projects");
 const list=projects.filter(p=>(flt==="All"||p.status===flt)&&(p.name+" "+(p.client||"")).toLowerCase().includes(qry.toLowerCase()));
 const search=h("input",{type:"search",placeholder:"Search projects","aria-label":"Search projects",value:qry});search.addEventListener("input",e=>{qry=e.target.value;renderProjects();const s=$("#v-projects input[type=search]");s.focus();s.setSelectionRange(qry.length,qry.length)});
 r.replaceChildren(h("div",{class:"head"},h("div",{},h("h2",{},"Projects"),h("p",{class:"sub"},"Edit status and progress, then deliver when ready.")),h("button",{class:"btn pri",type:"button",onclick:()=>openEditor(blankProject())},"+ New project")),
  h("div",{class:"filters",role:"group","aria-label":"Filter by status"},["All",...STATUSES].map(s=>h("button",{class:"chip",type:"button","aria-pressed":s===flt,onclick:()=>{flt=s;renderProjects()}},s)),search),
  list.length?h("div",{class:"cards"},list.map(card)):h("div",{class:"empty"},projects.length?"No projects match.":"No projects yet. Add your first one."))}
function card(p){const d=p.status!=="Delivered"&&p.due?daysTo(p.due):null;
 return h("article",{class:"pc"},
  h("div",{},h("h3",{},p.name),h("small",{},[p.client,p.type].filter(Boolean).join(" · ")),p.portfolio&&p.portfolio.show?h("div",{class:"tagp"},"On website portfolio"):null),
  h("div",{},h("span",{class:"pill "+p.status},p.status),h("div",{class:"bar",role:"progressbar","aria-valuenow":p.progress,"aria-valuemin":0,"aria-valuemax":100,"aria-label":p.name+" progress"},h("u",{style:`width:${p.progress}%`}))),
  h("div",{},h("small",{},p.status==="Delivered"&&p.delivery?"Delivered "+fmt(p.delivery.deliveredAt):p.due?"Due "+fmt(p.due)+(d!=null&&d<0?" (overdue)":""):"No due date")),
  h("div",{class:"acts"},h("button",{class:"btn sm",type:"button",onclick:()=>openEditor(JSON.parse(JSON.stringify(p)))},"Edit"),
   p.status==="Delivered"&&p.delivery&&p.delivery.token?h("button",{class:"btn sm",type:"button",onclick:()=>openDeliver(JSON.parse(JSON.stringify(p)))},"Handoff"):h("button",{class:"btn sm pri",type:"button",onclick:()=>openDeliver(JSON.parse(JSON.stringify(p)))},"Deliver")))}

/* ---------- editor ---------- */
function openEditor(p){const d=$("#dEdit"),isNew=!p.id;p.portfolio=p.portfolio||blankProject().portfolio;
 const f=(l,k,type="text",extra={})=>h("label",{class:extra.full?"full":""},l,h(type==="textarea"?"textarea":"input",{type:type==="textarea"?null:type,value:p[k]??"",id:"f-"+k,...(extra.a||{})}));
 const sel=(l,k,opts)=>h("label",{},l,h("select",{id:"f-"+k},opts.map(o=>h("option",{value:o,selected:o===p[k]},o))));
 const pf=(l,k,type="text")=>h("label",{},l,h(type==="textarea"?"textarea":"input",{type:type==="textarea"?null:type,value:p.portfolio[k]??"",id:"pf-"+k}));
 const prog=h("input",{type:"range",min:0,max:100,step:5,value:p.progress,id:"f-progress","aria-label":"Progress"});const pv=h("output",{},p.progress+"%");prog.addEventListener("input",()=>pv.textContent=prog.value+"%");
 const st=sel("Status","status",STATUSES);st.querySelector("select").addEventListener("change",e=>{if(e.target.value==="Delivered"){prog.value=100;pv.textContent="100%"}});
 const show=h("input",{type:"checkbox",id:"pf-show",checked:!!p.portfolio.show});
 let imgAuto=p.portfolio.imageAuto!==false,seq=0;p.portfolio.imageUrl=p.portfolio.imageUrl||"";
 const imgIn=h("input",{type:"url",id:"pf-imageUrl",value:p.portfolio.imageUrl,placeholder:"https://… fetched automatically, or paste your own"});
 const imgSt=h("p",{class:"note",role:"status"},"");const thumb=h("div",{class:"thumb"});
 const drawThumb=()=>{thumb.replaceChildren();const u=imgIn.value.trim();if(/^https:\/\//i.test(u)){const i=h("img",{src:u,alt:"Card image preview"});i.addEventListener("error",()=>thumb.replaceChildren(h("span",{class:"muted"},"Preview unavailable")));thumb.append(i)}else thumb.append(h("span",{class:"muted"},"No image yet"))};
 async function grab(){const el=document.getElementById("f-liveUrl"),u=el?el.value.trim():p.liveUrl;if(!okUrl(u)){imgSt.textContent="Add the live website link first (it must start with http:// or https://).";return}
  const my=++seq;imgSt.textContent="Fetching a screenshot of the live website… this can take up to 30 seconds.";
  try{const s=await fetchShot(u);if(my!==seq)return;imgIn.value=s;imgAuto=true;drawThumb();imgSt.textContent="Card image fetched from the live website."}
  catch(e){if(my!==seq)return;imgSt.textContent="Could not fetch an image: "+e.message+". You can paste an image link instead, or add a free Microlink key in Settings."}}
 imgIn.addEventListener("input",()=>{imgAuto=false;seq++;drawThumb()});
 const imgBlock=h("div",{class:"full"},h("p",{class:"lbl"},"Card image"),h("div",{class:"imgbox"},thumb,h("div",{class:"imgctl"},h("label",{},"Image link",imgIn),h("div",{class:"row"},h("button",{class:"btn sm",type:"button",onclick:grab},"Fetch from live website"),h("button",{class:"btn sm ghost",type:"button",onclick:()=>{imgIn.value="";imgAuto=true;seq++;drawThumb();imgSt.textContent="Image removed."}},"Remove")),imgSt)));
 drawThumb();
 const err=h("p",{class:"err",role:"alert"});
 const form=h("form",{novalidate:true},
  h("div",{class:"dh"},h("h2",{id:"et"},isNew?"New project":"Edit project"),h("button",{class:"x",type:"button","data-close":true,"aria-label":"Close"},"✕")),
  h("div",{class:"db"},
   h("div",{class:"grid2"},f("Project name *","name"),sel("Type","type",PROJECT_TYPES),f("Client name","client"),f("Client email","clientEmail","email"),st,h("label",{},"Progress",h("div",{class:"row"},prog,pv)),f("Start date","start","date"),f("Due date","due","date"),f("Live website URL","liveUrl","url"),f("Repository URL","repoUrl","url"),f("Private notes (only you can see these)","notes","textarea",{full:true})),
   h("fieldset",{},h("legend",{},"Show on the Landiqoo website"),h("label",{class:"row",style:"flex-direction:row;align-items:center"},show,"Show this project in “Our Work”"),
    h("div",{class:"grid2",id:"pfs"},h("label",{},"Label",h("select",{id:"pf-tag"},["Client project","Concept","Project"].map(o=>h("option",{value:o,selected:o===p.portfolio.tag},o)))),pf("Category (e.g. Beauty parlor)","category"),pf("Short description","description","textarea"),pf("Note shown in the popup (e.g. “Independent concept, not affiliated with…”)","note","textarea"),pf("Website order (1 = first)","order","number"),imgBlock),
    h("p",{class:"note"},"Only these public fields are ever shown on the website. Notes, client details and dates stay private.")),err),
  h("div",{class:"df"},!isNew?h("button",{class:"btn danger",type:"button",onclick:async()=>{if(!confirm("Delete “"+p.name+"”? This also removes it from the website portfolio.")) return;try{await Store.deleteProject(p.id);d.close();await refresh();show2();toast("Project deleted")}catch(e){err.textContent=e.message}}},"Delete"):null,h("button",{class:"btn",type:"button","data-close":true},"Cancel"),h("button",{class:"btn pri",type:"submit"},"Save project")));
 $("#f-liveUrl",form).addEventListener("change",e=>{const u=e.target.value.trim();if(okUrl(u)&&(!imgIn.value.trim()||imgAuto))grab()});
 form.addEventListener("submit",async e=>{e.preventDefault();err.textContent="";
  const g=k=>$("#f-"+k,form).value;if(!g("name").trim()){err.textContent="Enter a project name.";$("#f-name",form).focus();return}
  if(g("clientEmail")&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(g("clientEmail"))){err.textContent="That client email does not look valid.";return}
  for(const k of["liveUrl","repoUrl"])if(g(k)&&!okUrl(g(k))){err.textContent="Links must start with http:// or https://";return}
  Object.assign(p,{name:g("name").trim(),type:g("type"),client:g("client").trim(),clientEmail:g("clientEmail").trim(),status:g("status"),progress:+prog.value,start:g("start"),due:g("due"),liveUrl:g("liveUrl").trim(),repoUrl:g("repoUrl").trim(),notes:g("notes")});
  Object.assign(p.portfolio,{show:show.checked,tag:$("#pf-tag",form).value,category:$("#pf-category",form).value.trim(),description:$("#pf-description",form).value.trim(),note:$("#pf-note",form).value.trim(),order:+$("#pf-order",form).value||99,imageUrl:imgIn.value.trim(),imageAuto:imgAuto});
  if(imgIn.value.trim()&&!/^https:\/\//i.test(imgIn.value.trim())){err.textContent="The card image link must start with https://";return}
  if(p.portfolio.show&&!p.portfolio.description){err.textContent="Add a short description for the website, or untick “Show on website”.";return}
  const b=$("button[type=submit]",form);b.disabled=true;b.textContent="Saving…";
  try{if(p.portfolio.show&&okUrl(p.liveUrl)&&!imgIn.value.trim()){await grab();p.portfolio.imageUrl=imgIn.value.trim();p.portfolio.imageAuto=imgAuto}
   const s=await Store.saveProject(p);if(s.portfolio.show)await Store.publishPortfolio(s);else await Store.unpublishPortfolio(s.id);d.close();await refresh();show2();toast("Project saved")}
  catch(x){err.textContent="Could not save: "+x.message}b.disabled=false;b.textContent="Save project"});
 d.replaceChildren(form);d.showModal();$("#f-name",form).focus()}
const show2=()=>show(view);
document.addEventListener("click",e=>{const c=e.target.closest("[data-close]");if(c){const dl=c.closest("dialog");if(dl&&dl.id==="dDel"&&c.dataset.close==="confirm"&&!confirm("Close the delivery wizard? Progress already saved stays saved."))return;if(dl){dl.close();refresh().then(show2)}}});

/* ---------- delivery wizard ---------- */
function openDeliver(p){const d=$("#dDel");let step=1,busy=false,override=false;
 const del=p.delivery=p.delivery||{token:"",links:[],message:"Your website is ready. Everything you need is on this page.",expiresAt:addDays(30),createdAt:"",emailedAt:"",deliveredAt:""};
 const already=p.status==="Delivered"&&del.token;if(already)step=3;
 const persist=async()=>{const s=await Store.saveProject(p);p.id=s.id;return s};
 const content=()=>({project:p.name,liveUrl:p.liveUrl,message:del.message,links:del.links,checked:p.checklist.filter(c=>c.done).map(c=>c.t),contactEmail:LQ.contactEmail,createdAt:del.createdAt,expiresAt:del.expiresAt||""});
 const steps=()=>h("ol",{class:"steps","aria-label":"Delivery steps"},["1 Checklist","2 Links","3 Handoff page","4 Email and deliver"].map((s,i)=>h("li",{class:step===i+1?"on":step>i+1?"done":"","aria-current":step===i+1?"step":null},s)));
 const status=h("p",{class:"err",role:"alert"});
 function body(){
  if(step===1){const all=p.checklist.every(c=>c.done);const add=h("input",{type:"text",placeholder:"Add a checklist item","aria-label":"New checklist item"});
   return h("div",{class:"db"},h("p",{class:"note"},"Confirm each item before delivering."),
    h("div",{},p.checklist.map((c,i)=>h("div",{class:"chkrow"},h("label",{},h("input",{type:"checkbox",checked:c.done,onchange:e=>{c.done=e.target.checked;draw()}}),c.t),h("button",{class:"btn sm ghost",type:"button","aria-label":"Remove "+c.t,onclick:()=>{p.checklist.splice(i,1);draw()}},"Remove")))),
    h("div",{class:"row"},add,h("button",{class:"btn sm",type:"button",onclick:()=>{if(add.value.trim()){p.checklist.push({t:add.value.trim(),done:false});draw()}}},"Add")),
    !all?h("label",{class:"row",style:"flex-direction:row;align-items:center;font-weight:500"},h("input",{type:"checkbox",checked:override,onchange:e=>{override=e.target.checked;draw()}}),"Continue without finishing the checklist"):h("p",{class:"note ok"},"All items confirmed."),status)}
  if(step===2){const t=h("input",{type:"text",placeholder:"Title (e.g. Source files)","aria-label":"Link title"}),u=h("input",{type:"url",placeholder:"https://… share link","aria-label":"Link address"});
   return h("div",{class:"db"},
    okUrl(p.liveUrl)?h("p",{},"Live website: ",h("a",{class:"link",href:p.liveUrl,target:"_blank",rel:"noopener noreferrer"},p.liveUrl)):h("p",{class:"note warn"},"No live website URL on this project yet. Add one with Edit if the site is live."),
    h("p",{class:"note"},"Add the files and links the client needs (source files, brand assets, documents). For large files, upload to your cloud storage first and paste a share link here. Make sure the link’s access settings are right for the client."),
    del.links.length?h("ul",{class:"list"},del.links.map((l,i)=>h("li",{},h("span",{},l.title||l.url),h("button",{class:"btn sm ghost",type:"button","aria-label":"Remove "+(l.title||l.url),onclick:()=>{del.links.splice(i,1);draw()}},"Remove")))):h("p",{class:"muted"},"No extra links added."),
    h("div",{class:"grid2"},h("label",{},"Title",t),h("label",{},"Link",u)),h("div",{},h("button",{class:"btn sm",type:"button",onclick:()=>{if(!t.value.trim()||!okUrl(u.value.trim())){status.textContent="Enter a title and a link that starts with http:// or https://";return}del.links.push({title:t.value.trim(),url:u.value.trim()});draw()}},"Add link")),status)}
  if(step===3){const msg=h("textarea",{"aria-label":"Message on the handoff page",value:del.message,onchange:e=>del.message=e.target.value}),exp=h("input",{type:"date",value:del.expiresAt,"aria-label":"Page available until",onchange:e=>del.expiresAt=e.target.value});
   const link=del.token?handoffUrl(del.token):"";
   return h("div",{class:"db"},h("p",{class:"note"},"This creates a private page for your client with the live link, files and what was checked. Anyone with the link can open it, so share it only with the client."),
    h("label",{},"Message to the client",msg),h("label",{},"Available until",exp),
    h("div",{class:"row"},h("button",{class:"btn pri",type:"button",disabled:busy,onclick:async()=>{busy=true;status.textContent="";try{if(!del.token)del.token=rid(32);del.createdAt=del.createdAt||new Date().toISOString();await Store.saveHandoff(del.token,content());await persist();toast("Handoff page saved")}catch(e){status.textContent="Could not save the handoff page: "+e.message}busy=false;draw()}},del.token?"Update handoff page":"Create handoff page"),
     del.token?h("button",{class:"btn",type:"button",onclick:()=>previewHandoff(content())},"Preview"):null,
     del.token?h("button",{class:"btn danger",type:"button",onclick:async()=>{if(!confirm("Revoke this handoff link? The client will no longer be able to open it."))return;try{await Store.deleteHandoff(del.token);del.token="";del.createdAt="";await persist();draw();toast("Handoff link revoked")}catch(e){status.textContent=e.message}}},"Revoke link"):null),
    del.token?h("div",{class:"note ok"},"Client link: ",h("a",{class:"link",href:link,target:"_blank",rel:"noopener noreferrer"},link),h("div",{},h("button",{class:"btn sm",type:"button",style:"margin-top:8px",onclick:()=>navigator.clipboard.writeText(link).then(()=>toast("Link copied"),()=>toast("Copy failed, select the link manually"))},"Copy link"))):null,status)}
  const link=del.token?handoffUrl(del.token):"",to=h("input",{type:"email",value:p.clientEmail||"","aria-label":"Client email",id:"em-to"}),sub=h("input",{type:"text",value:`Your website is ready: ${p.name}`,id:"em-sub","aria-label":"Subject"});
  const txt=h("textarea",{id:"em-txt","aria-label":"Email message",style:"min-height:200px"});
  txt.value=`Hi ${p.client||"there"},\n\nYour website "${p.name}" is ready.\n\n${okUrl(p.liveUrl)?"Live website: "+p.liveUrl+"\n":""}Everything you need in one place: ${link}${del.expiresAt?"\n(This page is available until "+fmt(del.expiresAt)+".)":""}\n\nIf anything looks off or you have a question, just reply to this email.\n\nThanks,\nLandiqoo`;
  const res=h("p",{class:"note",role:"status",hidden:!del.emailedAt},del.emailedAt?"Email sent on "+fmt(del.emailedAt)+".":"");
  return h("div",{class:"db"},!del.token?h("p",{class:"note warn"},"Create the handoff page in step 3 first so the email can include its link."):null,
   h("div",{class:"grid2"},h("label",{},"To",to),h("label",{},"Subject",sub)),h("label",{},"Message",txt),
   h("div",{class:"row"},h("button",{class:"btn pri",type:"button",disabled:busy||!del.token,onclick:async()=>{status.textContent="";if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to.value)){status.textContent="Enter a valid client email.";return}
     busy=true;res.hidden=false;res.textContent="Sending…";const out=await Store.sendEmail({to:to.value.trim(),subject:sub.value,text:txt.value});busy=false;
     if(out&&out.ok){del.emailedAt=new Date().toISOString();p.clientEmail=p.clientEmail||to.value.trim();try{await persist()}catch(e){}res.textContent="Email sent to "+to.value.trim()+".";toast("Email sent")}else{res.textContent="Email not sent: "+((out&&out.error)||"unknown error")+" You can use “Open in my email app” instead."}},},"Send email"),
    h("a",{class:"btn",href:"#",onclick:e=>{e.preventDefault();location.href="mailto:"+encodeURIComponent(to.value)+"?subject="+encodeURIComponent(sub.value)+"&body="+encodeURIComponent(txt.value)}},"Open in my email app")),res,
   h("div",{class:"note"},"When you are ready, mark the project as delivered. This sets the status to Delivered with today’s date."),status)}
 function draw(){const last=step===4;
  const next=h("button",{class:"btn pri",type:"button",disabled:busy||(step===1&&!(p.checklist.every(c=>c.done)||override))||(step===3&&!del.token),onclick:()=>{step++;draw()}},"Next");
  const fin=h("button",{class:"btn pri",type:"button",disabled:busy,onclick:async()=>{busy=true;try{p.status="Delivered";p.progress=100;del.deliveredAt=new Date().toISOString();await persist();toast("“"+p.name+"” marked as delivered");d.close();await refresh();show2()}catch(e){status.textContent="Could not mark as delivered: "+e.message}busy=false}},already?"Update delivered record":"Mark as delivered");
  d.replaceChildren(h("div",{class:"dh"},h("div",{},h("h2",{id:"dt"},"Deliver: "+p.name),steps()),h("button",{class:"x",type:"button","data-close":"confirm","aria-label":"Close"},"✕")),body(),
   h("div",{class:"df"},step>1?h("button",{class:"btn",type:"button",disabled:busy,onclick:()=>{step--;draw()}},"Back"):null,last?fin:next))}
 d.classList.add("big");draw();d.showModal()}
function previewHandoff(c){const d=$("#dView");const box=h("div",{});d.replaceChildren(h("div",{class:"dh"},h("h2",{},"Client view (preview)"),h("button",{class:"x",type:"button","data-close":true,"aria-label":"Close"},"✕")),h("div",{class:"db",style:"background:#F7F8FC"},box));renderHandoff(box,c);d.showModal()}

/* ---------- settings ---------- */
function renderSettings(){const r=$("#v-settings"),out=h("p",{class:"note",role:"status"},"");
 const check=(ok,t)=>h("li",{},h("span",{},t),h("span",{class:"pill "+(ok?"Delivered":"Review")},ok?"Set":"Missing"));
 r.replaceChildren(h("div",{class:"head"},h("div",{},h("h2",{},"Settings"),h("p",{class:"sub"},"Connection, backup and website sync."))),
  h("div",{class:"panel"},h("h3",{},"Connection"),h("p",{},Store.mode==="local"?"Local demo mode. Your data lives only in this browser and is not shared. Follow appwrite/SETUP.md to connect a real backend.":"Connected to Appwrite."),
   h("ul",{class:"list"},check(!!LQ.endpoint,"Endpoint"),check(!!LQ.projectId,"Project ID"),check(!!LQ.databaseId,"Database ID"),check(!!LQ.projectsCollectionId,"Projects collection"),check(!!LQ.portfolioCollectionId,"Portfolio collection (website)"),check(!!LQ.handoffsCollectionId,"Handoffs collection"),check(!!LQ.functionId,"Function (handoff pages and emails)")),
   h("div",{class:"row",style:"margin-top:12px"},h("button",{class:"btn",type:"button",onclick:async()=>{out.textContent="Testing…";try{out.textContent=(await Store.test()).message}catch(e){out.textContent="Problem: "+e.message}}},"Test connection")),out),
  h("div",{class:"panel"},h("h3",{},"Website portfolio sync"),h("p",{class:"muted"},"Re-publishes every project marked “Show on the Landiqoo website” and removes the others."),
   h("button",{class:"btn",type:"button",onclick:async e=>{const b=e.target;b.disabled=true;try{for(const p of projects){if(p.portfolio&&p.portfolio.show)await Store.publishPortfolio(p);else await Store.unpublishPortfolio(p.id)}toast("Portfolio synced")}catch(x){toast("Sync failed: "+x.message)}b.disabled=false}},"Sync portfolio now")),
  h("div",{class:"panel"},h("h3",{},"Card images (Microlink)"),h("p",{class:"muted"},"When you add a live website link, the dashboard fetches a screenshot for the portfolio card using Microlink. Its free plan allows 25 requests a day with a free key (microlink.io). The key is stored only in this browser, never in your repository."),
   h("div",{class:"row"},h("input",{type:"password",id:"mlk",placeholder:"Microlink API key (optional)","aria-label":"Microlink API key",value:mlKey(),autocomplete:"off",style:"max-width:340px"}),h("button",{class:"btn",type:"button",onclick:()=>{try{const v=$("#mlk").value.trim();v?localStorage.setItem("lq-mlkey",v):localStorage.removeItem("lq-mlkey");toast(v?"Key saved in this browser":"Key removed")}catch(e){toast("Could not save the key")}}},"Save key"))),
  h("div",{class:"panel"},h("h3",{},"Publish without a database"),h("p",{class:"muted"},"Download your website portfolio as a file, then put it in the root of the website repository (next to index.html) and push. The website shows it automatically when no database is connected."),
   h("button",{class:"btn",type:"button",onclick:()=>{const list=projects.filter(p=>p.portfolio&&p.portfolio.show).map(pubData).sort((x,y)=>(x.order||0)-(y.order||0));if(!list.length){toast("No projects are marked “Show on the Landiqoo website”");return}download("portfolio.json",JSON.stringify(list,null,2))}},"Export portfolio.json")),
  h("div",{class:"panel"},h("h3",{},"Backup"),h("p",{class:"muted"},"Download all projects as a file you can keep safe. Free hosting plans may not include automatic backups."),
   h("div",{class:"row"},h("button",{class:"btn",type:"button",onclick:()=>{download("landiqoo-projects-"+new Date().toISOString().slice(0,10)+".json",JSON.stringify({exportedAt:new Date().toISOString(),projects},null,2))}},"Export backup"),
    h("label",{class:"btn",style:"cursor:pointer"},"Import backup (adds projects)",h("input",{type:"file",accept:"application/json",hidden:true,onchange:async e=>{const f=e.target.files[0];if(!f)return;try{const j=JSON.parse(await f.text());if(!Array.isArray(j.projects))throw new Error("This file has no projects list");await Store.importAll(j.projects);await refresh();toast("Imported "+j.projects.length+" project(s)");show2()}catch(x){toast("Import failed: "+x.message)}e.target.value=""}})))));
}
boot();
