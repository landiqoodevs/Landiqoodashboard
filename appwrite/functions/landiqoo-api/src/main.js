/* Landiqoo API: one Appwrite Function with two jobs.
   action "handoff": PUBLIC. Returns a client handoff page by its secret token (checks expiry).
   action "email":   ADMIN ONLY. Sends the delivery email through your SMTP account.
   Secrets live in the function's variables in the Appwrite Console, never in the website code. */
const EMAIL_RE=/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;
const TOKEN_RE=/^[A-Za-z0-9]{16,40}$/;

export async function handle(ctx,deps={}){
 const {req,res}=ctx,env=deps.env||process.env,doFetch=deps.fetch||fetch;
 let body;try{body=req.bodyJson??JSON.parse(req.bodyText||"{}")}catch(e){return res.json({ok:false,error:"Bad request"},400)}
 if(!body||typeof body!=="object")return res.json({ok:false,error:"Bad request"},400);

 if(body.action==="handoff"){
  if(!TOKEN_RE.test(body.token||""))return res.json({ok:false,error:"not_found"},404);
  const endpoint=(env.APPWRITE_ENDPOINT||env.APPWRITE_FUNCTION_API_ENDPOINT||"").replace(/\/$/,""),project=env.APPWRITE_PROJECT_ID||env.APPWRITE_FUNCTION_PROJECT_ID;
  if(!endpoint||!project||!env.APPWRITE_API_KEY||!env.DATABASE_ID||!env.HANDOFFS_COLLECTION_ID)return res.json({ok:false,error:"Function is not configured"},500);
  const r=await doFetch(`${endpoint}/databases/${env.DATABASE_ID}/collections/${env.HANDOFFS_COLLECTION_ID}/documents/${body.token}`,{headers:{"X-Appwrite-Project":project,"X-Appwrite-Key":env.APPWRITE_API_KEY}});
  if(r.status===404)return res.json({ok:false,error:"not_found"},404);
  if(!r.ok)return res.json({ok:false,error:"Could not load the handoff page"},502);
  let h;try{h=JSON.parse((await r.json()).data)}catch(e){return res.json({ok:false,error:"not_found"},404)}
  if(h.expiresAt&&new Date(h.expiresAt+(h.expiresAt.length===10?"T23:59:59":""))<new Date())return res.json({ok:false,error:"expired"},410);
  const pick=({project,liveUrl,message,links,checked,contactEmail,expiresAt})=>({project,liveUrl,message,links,checked,contactEmail,expiresAt});
  return res.json({ok:true,handoff:pick(h)});
 }

 if(body.action==="email"){
  const uid=req.headers["x-appwrite-user-id"];
  if(!uid||!env.ADMIN_USER_ID||uid!==env.ADMIN_USER_ID)return res.json({ok:false,error:"Not allowed"},403);
  const {to,subject,text}=body;
  if(typeof to!=="string"||!EMAIL_RE.test(to))return res.json({ok:false,error:"Invalid recipient"},400);
  if(typeof subject!=="string"||!subject.trim()||subject.length>200||/[\r\n]/.test(subject))return res.json({ok:false,error:"Invalid subject"},400);
  if(typeof text!=="string"||!text.trim()||text.length>5000)return res.json({ok:false,error:"Invalid message"},400);
  if(!env.SMTP_USER||!env.SMTP_PASS)return res.json({ok:false,error:"Email is not configured on the server"},500);
  try{
   const mailer=deps.mailer||(await import("nodemailer")).default.createTransport({host:env.SMTP_HOST||"smtp.gmail.com",port:Number(env.SMTP_PORT||465),secure:(env.SMTP_PORT||"465")==="465",auth:{user:env.SMTP_USER,pass:env.SMTP_PASS}});
   await mailer.sendMail({from:`Landiqoo <${env.SMTP_USER}>`,to,subject:subject.trim(),text,replyTo:env.SMTP_USER});
   return res.json({ok:true});
  }catch(e){ctx.error&&ctx.error("Email failed: "+e.message);return res.json({ok:false,error:"The email service rejected the message. Check the SMTP settings."},502)}
 }
 return res.json({ok:false,error:"Unknown action"},400);
}
export default async ctx=>handle(ctx);
