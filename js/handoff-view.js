/* Renders a client handoff page into an element. Used by handoff.html and by the dashboard's preview.
   All text is inserted with textContent, and links are only made clickable when they start with http(s). */
function renderHandoff(root,h){
 const mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
 const ok=u=>/^https?:\/\//i.test(u||"");
 const link=(u,label,cls)=>{const a=mk("a",cls,label);a.href=u;a.target="_blank";a.rel="noopener noreferrer";return a};
 root.replaceChildren();
 const card=mk("article","hcard");
 card.append(mk("p","hkicker","Project handoff"),mk("h1","",h.project||"Your project"));
 if(h.message)card.append(mk("p","hmsg",h.message));
 if(ok(h.liveUrl)){const s=mk("section","hsec");s.append(mk("h2","","Your live website"),link(h.liveUrl,"Open "+h.liveUrl.replace(/^https?:\/\//i,"").replace(/\/$/,""),"hbtn"));card.append(s)}
 if((h.links||[]).some(l=>ok(l.url))){const s=mk("section","hsec");s.append(mk("h2","","Files and links"));const ul=mk("ul","hlist");
  h.links.filter(l=>ok(l.url)).forEach(l=>{const li=mk("li");li.append(link(l.url,l.title||l.url,"hl"));ul.append(li)});s.append(ul);card.append(s)}
 if((h.checked||[]).length){const s=mk("section","hsec");s.append(mk("h2","","Checked before delivery"));const ul=mk("ul","hlist chk");h.checked.forEach(t=>ul.append(mk("li","",t)));s.append(ul);card.append(s)}
 const f=mk("section","hsec");f.append(mk("h2","","Questions?"));
 const p=mk("p","");p.append("Reply to our email or contact us at ");if(h.contactEmail)p.append(link("mailto:"+h.contactEmail,h.contactEmail,"hl"));p.append(".");f.append(p);
 if(h.expiresAt)f.append(mk("p","hnote","This page is available until "+new Date(h.expiresAt).toLocaleDateString(undefined,{day:"numeric",month:"long",year:"numeric"})+"."));
 card.append(f);root.append(card)}
