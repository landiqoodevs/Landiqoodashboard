/* Data layer. One interface, two backends:
   - Appwrite (when ../js/config.js is filled in): real login, shared database, secure emails.
   - Local demo (otherwise): data lives only in THIS browser. Good for trying the dashboard. */
const STATUSES=["Enquiry","Planning","Design","Build","Review","Delivered"];
const PROJECT_TYPES=["Business Landing Page","Personal Website","Portfolio Website","Website Redesign","E-commerce concept","Other"];
const rid=n=>{const a=new Uint8Array(n);crypto.getRandomValues(a);return [...a].map(x=>x.toString(16).padStart(2,"0")).join("").slice(0,n)};
const defaultChecklist=()=>["Live URL loads over HTTPS","Checked on phone, tablet and desktop","Forms and links tested","Content and contact details confirmed by the client","Client approved the final version","Hosting and domain access handed over (if applicable)"].map(t=>({t,done:false}));
const blankProject=()=>({name:"",client:"",clientEmail:"",type:PROJECT_TYPES[0],status:"Enquiry",progress:0,start:"",due:"",liveUrl:"",repoUrl:"",notes:"",checklist:defaultChecklist(),delivery:null,
 portfolio:{show:false,key:"",tag:"Client project",category:"",description:"",note:"",order:99,imageUrl:"",imageAuto:true},createdAt:new Date().toISOString()});
const slug=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,40)||"project";
const pubData=p=>({key:p.portfolio.key||slug(p.name),title:p.name,tag:p.portfolio.tag,category:p.portfolio.category||"Website project",description:p.portfolio.description,note:p.portfolio.note,liveUrl:p.liveUrl||"",order:p.portfolio.order||99,imageUrl:/^https:\/\//i.test(p.portfolio.imageUrl||"")?p.portfolio.imageUrl:""});
const MAX_DATA=19000;

/* ---------- Local demo backend ---------- */
function localStore(){
 const K="lq-dash-v1";
 const load=()=>{try{return JSON.parse(localStorage.getItem(K))}catch(e){return null}};
 const save=d=>localStorage.setItem(K,JSON.stringify(d));
 let db=load();
 if(!db){db={projects:[],handoffs:{},portfolio:{}};
  [["Drisha Beauty Parlor","drisha","Client project","Beauty parlor and academy",1],["Studio Kaju","studio-kaju","Project","Website project",2],["Compact Media","compact-media","Project","Website project",3],["BaGGistrie","baggistrie","Concept","E-commerce redesign",4],["Sanjana: Creator Portfolio","sanjana","Concept","Beauty and lifestyle creator",5]].forEach(([n,k,t,c,o])=>{
   const p=blankProject();Object.assign(p,{id:rid(12),name:n,status:"Review",progress:80,notes:"Sample entry. Set the real status, dates and links."});Object.assign(p.portfolio,{show:true,key:k,tag:t,category:c,order:o});db.projects.push(p)});save(db)}
 const wait=v=>Promise.resolve(JSON.parse(JSON.stringify(v)));
 return{mode:"local",
  init:async()=>({email:"Local demo mode"}),login:async()=>({email:"Local demo mode"}),logout:async()=>{},
  listProjects:()=>wait(db.projects),
  async saveProject(p){const c=JSON.parse(JSON.stringify(p));if(JSON.stringify(c).length>MAX_DATA)throw new Error("Too much text in this project. Shorten the notes.");
   if(!c.id){c.id=rid(12);db.projects.push(c)}else db.projects=db.projects.map(x=>x.id===c.id?c:x);save(db);return wait(c)},
  async deleteProject(id){db.projects=db.projects.filter(x=>x.id!==id);delete db.portfolio[id];save(db)},
  async publishPortfolio(p){db.portfolio[p.id]=pubData(p);save(db)},async unpublishPortfolio(id){delete db.portfolio[id];save(db)},
  async saveHandoff(token,c){db.handoffs[token]=c;save(db)},async deleteHandoff(token){delete db.handoffs[token];save(db)},
  async sendEmail(){return{ok:false,error:"Automatic email needs the Appwrite connection. Use “Open in my email app” instead."}},
  async importAll(list){list.forEach(p=>{const {id,...c}=p;db.projects.push({...c,id:rid(12)})});save(db)},
  async test(){return{ok:true,message:"Local demo mode: "+db.projects.length+" projects stored in this browser only."}}}
}

/* ---------- Appwrite backend (plain REST, no SDK) ---------- */
function appwriteStore(){
 const base=LQ.endpoint.replace(/\/$/,""),DB=LQ.databaseId;
 async function aw(method,path,body){
  const headers={"X-Appwrite-Project":LQ.projectId};if(body!==undefined)headers["Content-Type"]="application/json";
  const fb=localStorage.getItem("cookieFallback");if(fb)headers["X-Fallback-Cookies"]=fb;
  const r=await fetch(base+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),credentials:"include"});
  const nf=r.headers.get("X-Fallback-Cookies");if(nf)localStorage.setItem("cookieFallback",nf);
  const j=await r.json().catch(()=>({}));
  if(!r.ok){const e=new Error(j.message||("Request failed ("+r.status+")"));e.code=r.status;throw e}return j}
 const docs=c=>`/databases/${DB}/collections/${c}/documents`;
 const q=(...x)=>x.map(o=>"queries[]="+encodeURIComponent(JSON.stringify(o))).join("&");
 const fromDoc=d=>({...JSON.parse(d.data||"{}"),id:d.$id});
 async function run(payload){const e=await aw("POST",`/functions/${LQ.functionId}/executions`,{body:JSON.stringify(payload),async:false,method:"POST",path:"/"});
  let out={};try{out=JSON.parse(e.responseBody||"{}")}catch(x){}
  if(e.status==="failed"||e.responseStatusCode>=500)throw new Error(out.error||"The server function failed. Check its logs in Appwrite.");return out}
 const upsert=async(col,id,data,perms)=>{try{return await aw("PATCH",`${docs(col)}/${id}`,{data})}catch(e){if(e.code!==404)throw e;return aw("POST",docs(col),{documentId:id,data,...(perms?{permissions:perms}:{})})}};
 return{mode:"appwrite",
  async init(){try{return await aw("GET","/account")}catch(e){return null}},
  async login(email,password){await aw("POST","/account/sessions/email",{email,password});return aw("GET","/account")},
  async logout(){try{await aw("DELETE","/account/sessions/current")}catch(e){}localStorage.removeItem("cookieFallback")},
  async listProjects(){const j=await aw("GET",docs(LQ.projectsCollectionId)+"?"+q({method:"limit",values:[200]}));return j.documents.map(fromDoc)},
  async saveProject(p){const {id,...rest}=p;const data=JSON.stringify(rest);if(data.length>MAX_DATA)throw new Error("Too much text in this project. Shorten the notes.");
   const row={name:rest.name.slice(0,200),status:rest.status,data};
   const d=id?await aw("PATCH",`${docs(LQ.projectsCollectionId)}/${id}`,{data:row}):await aw("POST",docs(LQ.projectsCollectionId),{documentId:"unique()",data:row});return fromDoc(d)},
  async deleteProject(id){await aw("DELETE",`${docs(LQ.projectsCollectionId)}/${id}`);try{await aw("DELETE",`${docs(LQ.portfolioCollectionId)}/${id}`)}catch(e){if(e.code!==404)throw e}},
  async publishPortfolio(p){await upsert(LQ.portfolioCollectionId,p.id,{data:JSON.stringify(pubData(p))},['read("any")'])},
  async unpublishPortfolio(id){try{await aw("DELETE",`${docs(LQ.portfolioCollectionId)}/${id}`)}catch(e){if(e.code!==404)throw e}},
  async saveHandoff(token,c){await upsert(LQ.handoffsCollectionId,token,{data:JSON.stringify(c)})},
  async deleteHandoff(token){try{await aw("DELETE",`${docs(LQ.handoffsCollectionId)}/${token}`)}catch(e){if(e.code!==404)throw e}},
  async sendEmail(m){if(!LQ.functionId)return{ok:false,error:"No function is configured yet (functionId in js/config.js)."};try{return await run({action:"email",...m})}catch(e){return{ok:false,error:e.message}}},
  async importAll(list){for(const p of list){const {id,...c}=p;await this.saveProject(c)}},
  async test(){const l=await this.listProjects();return{ok:true,message:"Connected to Appwrite. "+l.length+" project(s) found."+(LQ.functionId?"":" Function not configured yet.")}}}
}
const Store=LQ_ON?appwriteStore():localStore();
