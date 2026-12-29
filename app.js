const modules = {
 home:["Accueil","⌂"], projects:["Projets","▣"], tasks:["Tâches","✓"], study:["Études","▤"], books:["Lectures","▥"], business:["Business plans","▧"], finance:["Finances","◈"], calendar:["Agenda","▦"], habits:["Habitudes","◉"], profile:["Personnalisation","◉"], settings:["Données & installation","⚙"]
};
const configs = {
 business:{fields:[["name","Nom du business plan","text",true],["status","Avancement",["Idée","Étude","En préparation","Lancé","En pause"]],["market","Marché et clientèle","textarea"],["offer","Offre et modèle économique","textarea"],["budget","Besoins et sources de financement","textarea"],["strategy","Stratégie et prochaines étapes","textarea"]]},
 projects:{fields:[["name","Nom du projet","text",true],["type","Domaine",["Personnel","Académique","Business"]],["status","Statut",["À démarrer","En cours","En pause","Terminé"]],["date","Échéance","date"],["notes","Objectifs et plan d’action","textarea"]]},
 tasks:{fields:[["name","Tâche","text",true],["type","Domaine",["Personnel","Académique","Business"]],["status","Statut",["À faire","En cours","Terminé"]],["date","Échéance","date"],["notes","Notes","textarea"]]},
 study:{fields:[["name","Cours ou activité","text",true],["type","Catégorie",["Cours","Examen","Devoir","Mémoire","Autre"]],["status","Statut",["À faire","En cours","Terminé"]],["date","Échéance","date"],["notes","Notes","textarea"]]},
 books:{fields:[["name","Titre","text",true],["author","Auteur","text"],["status","Statut",["À lire","En cours","Lu"]],["date","Date cible","date"],["notes","Notes de lecture","textarea"]]},
 finance:{fields:[["name","Libellé","text",true],["type","Type",["Financement prévu","Revenu","Dépense","Investissement"]],["amount","Montant","number"],["currency","Devise",["EUR","USD","XOF","XAF","CAD","GBP","MAD","Autre"]],["date","Date","date"],["notes","Source ou détails","textarea"]]},
 calendar:{fields:[["name","Événement","text",true],["type","Domaine",["Personnel","Académique","Business"]],["start","Début","datetime-local",true],["end","Fin","datetime-local",true],["notes","Lieu et notes","textarea"]]},
 habits:{fields:[["name","Habitude","text",true],["notes","Description","textarea"]]}
};
const key="cap-personnel-v1";
const blank=()=>({version:1,profile:{name:"",focus:"Études et projets",theme:"forest",widgets:["projects","tasks","study","books"]},business:[],projects:[],tasks:[],study:[],books:[],finance:[],calendar:[],habits:[]});
let cloudController=null, cloudUserId=null, supabaseClient=null, authSession=null;
let db=blank(), page="home", editing=null, query="", deferred, importMode="restore";
try {const saved=JSON.parse(localStorage.getItem(key));if(saved) db=validate(saved)}catch(e){console.error(e)}
function validate(x){if(!x||x.version!==1)throw Error("Format de sauvegarde inconnu");let out=blank();out.profile=profileValues(x.profile);for(const k of Object.keys(configs)){if(x[k]===undefined&&k==="business")continue;if(!Array.isArray(x[k]))throw Error("Données invalides");out[k]=x[k].filter(v=>v&&typeof v.name==="string").map(v=>({...v,id:String(v.id||uid())}));}return out}
function profileValues(p){
 const defaults={name:"",focus:"Études et projets",theme:"forest",widgets:["projects","tasks","study","books"]};
 if(!p||typeof p!=="object")return defaults;
 return {name:String(p.name||"").slice(0,60),focus:String(p.focus||"").slice(0,100),theme:["forest","ocean","plum"].includes(p.theme)?p.theme:"forest",widgets:Array.isArray(p.widgets)?[...new Set(p.widgets.filter(k=>["projects","tasks","study","books","business","finance","habits","calendar"].includes(k)))]:defaults.widgets};
}
function applyProfile(){
 document.documentElement.dataset.theme=db.profile.theme;
}
function uid(){return globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2)}
function save(){try{localStorage.setItem(key,JSON.stringify(db));if(cloudController)cloudController.schedule();return true}catch(e){alert("Stockage indisponible. Exportez une sauvegarde avant de quitter.");return false}}
// À appeler lorsque l'application dispose d'un client Supabase connecté.
// Les données de référence restent propres à ce navigateur.
function startCapCloud(client,userId){
 if(!globalThis.CapCloud)throw Error("Module de synchronisation indisponible");
 if(cloudController&&cloudUserId===userId)return cloudController.run();
 if(cloudController)cloudController.stop();
 cloudUserId=userId;
 cloudController=CapCloud.create({
  client,userId,emptyData:blank(),getLocal:()=>db,
  setLocal:data=>{db=validate(data);localStorage.setItem(key,JSON.stringify(db));render()},
  loadBase:()=>{try{return JSON.parse(localStorage.getItem(key+"-cloud-base"))}catch{return null}},
  saveBase:data=>localStorage.setItem(key+"-cloud-base",JSON.stringify(data)),
  onStatus:message=>{const el=document.getElementById("cloud-status");if(el)el.textContent=message;const detail=document.getElementById("cloud-detail");if(detail)detail.textContent=message}
 });
 return cloudController.run();
}
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const today=()=>{let d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")};
const fmt=s=>s?new Date(s.length===10?s+"T12:00":s).toLocaleString("fr-FR",s.length===10?{dateStyle:"medium"}:{dateStyle:"medium",timeStyle:"short"}):"";
function toast(s){$("toast").textContent=s;$("toast").style.display="block";clearTimeout(toast.timer);toast.timer=setTimeout(()=>$("toast").style.display="none",2500)}
function go(p){if($("more-menu").open)$("more-menu").close();page=p;query="";render();window.scrollTo(0,0)}
function render(){ applyProfile();mobileNav(); $("title").textContent=modules[page][0];$("nav").innerHTML=Object.entries(modules).map(([k,[n,icon]])=>'<button data-go="'+k+'" class="'+(page===k?"active":"")+'">'+icon+'　'+n+'</button>').join("");
if(page==="home")return home();
if(page==="settings")return settings();
if(page==="profile")return profilePage();
let desc={business:"Construisez votre modèle économique et votre stratégie.",projects:"Pilotez vos objectifs et vos plans d’action.",tasks:"Suivez les actions à réaliser et leurs échéances.",study:"Organisez cours, examens et travaux.",books:"Gardez une trace de vos lectures.",finance:"Suivez vos flux et vos financements par devise.",calendar:"Planifiez vos rendez-vous et exportez-les vers Outlook.",habits:"Cochez vos habitudes chaque jour."};
$("content").innerHTML='<p class="muted">'+desc[page]+'</p><div class="toolbar"><button data-add>+ Ajouter</button><input id="search" placeholder="Rechercher…" value="'+esc(query)+'">'+(page==="calendar"?'<button class="secondary" data-ics>Exporter vers Outlook (.ics)</button><button class="secondary" data-ics-import>Importer un .ics</button>':'')+'</div><div id="summary"></div><div id="items" class="list"></div>';
if(page==="calendar" && location.origin==="http://127.0.0.1:8765") {
  const sync=document.createElement("button");sync.className="secondary";sync.textContent="Synchroniser Outlook classique";
  document.querySelector(".toolbar").append(sync);sync.onclick=syncOutlook;
}
$("search").oninput=e=>{query=e.target.value;items()};items();
}
function home(){let pending=db.tasks.filter(x=>x.status!=="Terminé");let upcoming=[...pending,...db.projects.filter(x=>x.status!=="Terminé"),...db.study.filter(x=>x.status!=="Terminé"),...db.calendar].filter(x=>(x.date||x.start||"").slice(0,10)>=today()).sort((a,b)=>(a.date||a.start).localeCompare(b.date||b.start)).slice(0,6);
$("content").innerHTML='<div class="welcome"><div class="eyebrow">TABLEAU DE BORD</div><h2>'+(db.profile.name?"Bonjour, "+esc(db.profile.name):"Bienvenue dans votre espace")+'</h2><p class="muted">'+esc(db.profile.focus)+'</p></div><div class="hero"><div class="eyebrow">MOT DU JOUR</div><p class="quote">Une belle personnalité s\u0027accompagne toujours d\u0027un cœur battant au rythme de la bonté et de la sympathie envers une humanité en difficulté.</p></div><h2>Vue d’ensemble</h2><div class="grid">'+db.profile.widgets.map(p=>[p,modules[p][0],p==="projects"?db.projects.filter(x=>x.status!=="Terminé").length:p==="tasks"?pending.length:p==="study"?db.study.filter(x=>x.status!=="Terminé").length:p==="books"?db.books.length:db[p].length]).map(([p,n,v])=>'<div class="card"><div class="muted">'+n+'</div><div class="stat">'+v+'</div><button class="secondary" data-go="'+p+'">Ouvrir</button></div>').join("")+'</div><div class="row"><h2>Prochaines échéances</h2><button class="secondary" data-go="calendar">Agenda</button></div>'+(upcoming.length?'<div class="list">'+upcoming.map(x=>'<div class="item"><strong>'+esc(x.name)+'</strong><div class="muted">'+fmt(x.date||x.start)+'</div></div>').join("")+'</div>':'<div class="empty">Aucune échéance à venir. Ajoutez une tâche ou un événement.</div>')+'<div class="section"><h2>Accès rapide</h2><div class="actions">'+["business","finance","habits","profile","settings"].map(p=>'<button class="secondary" data-go="'+p+'">'+modules[p][0]+'</button>').join("")+'</div></div>';
}
function mobileNav(){
 const primary=["home","tasks","calendar","projects"];
 $("mobile-nav").innerHTML=primary.map(k=>'<button data-go="'+k+'" class="'+(page===k?"active":"")+'"><span>'+modules[k][1]+'</span>'+modules[k][0]+'</button>').join("")+'<button id="open-more" class="'+(!primary.includes(page)?"active":"")+'"><span>•••</span>Plus</button>';
 $("more-links").innerHTML=Object.entries(modules).filter(([k])=>!primary.includes(k)).map(([k,[n,i]])=>'<button data-go="'+k+'">'+i+'　'+n+'</button>').join("");
 $("open-more").onclick=()=>$("more-menu").showModal();
}
$("close-more").onclick=()=>$("more-menu").close();
function profilePage(){
 const choices=["projects","tasks","study","books","business","finance","habits","calendar"];
 $("content").innerHTML='<div class="card profile-card"><h2>Votre espace</h2><p class="muted">Personnalisez l’accueil de ce navigateur.</p><form id="profile-form"><label for="profile-name">Votre nom ou surnom</label><input id="profile-name" maxlength="60" value="'+esc(db.profile.name)+'"><label for="profile-focus">Votre priorité actuelle</label><input id="profile-focus" maxlength="100" value="'+esc(db.profile.focus)+'"><label for="profile-theme">Thème</label><select id="profile-theme">'+[["forest","Forêt"],["ocean","Océan"],["plum","Prune"]].map(([v,n])=>'<option value="'+v+'" '+(db.profile.theme===v?"selected":"")+'>'+n+'</option>').join("")+'</select><h3 class="section">Cartes de l’accueil</h3><p class="muted">Choisissez les modules et leur ordre.</p><div id="widget-options">'+[...db.profile.widgets,...choices.filter(k=>!db.profile.widgets.includes(k))].map(k=>'<div class="widget-option"><label><input type="checkbox" name="widget" value="'+k+'" '+(db.profile.widgets.includes(k)?"checked":"")+'> '+modules[k][0]+'</label><button type="button" class="secondary" data-move="-1" aria-label="Monter">↑</button><button type="button" class="secondary" data-move="1" aria-label="Descendre">↓</button></div>').join("")+'</div><div class="actions"><button>Enregistrer les préférences</button></div></form></div><p class="muted section">Ce profil est enregistré sur cet appareil. Il ne constitue pas un compte en ligne.</p>';
 $("profile-form").onsubmit=e=>{e.preventDefault();db.profile=profileValues({name:$("profile-name").value.trim(),focus:$("profile-focus").value.trim(),theme:$("profile-theme").value,widgets:[...document.querySelectorAll('#widget-options input:checked')].map(x=>x.value)});save();applyProfile();toast("Préférences enregistrées")};
}
document.addEventListener("click",e=>{
 let b=e.target.closest("[data-move]");if(!b)return;
 let row=b.closest(".widget-option"),parent=row.parentElement;
 if(b.dataset.move==="-1"&&row.previousElementSibling)parent.insertBefore(row,row.previousElementSibling);
 if(b.dataset.move==="1"&&row.nextElementSibling)parent.insertBefore(row.nextElementSibling,row);
});
function items(){let arr=db[page].filter(x=>JSON.stringify(x).toLowerCase().includes(query.toLowerCase()));if(page==="calendar")arr.sort((a,b)=>(a.start||"").localeCompare(b.start||""));
if(page==="finance"){let totals={};for(let x of arr){let c=x.currency||"EUR";totals[c]=(totals[c]||0)+(["Revenu","Financement prévu"].includes(x.type)?1:-1)*Number(x.amount||0)}$("summary").innerHTML='<div class="grid">'+Object.entries(totals).map(([c,n])=>'<div class="card"><div class="muted">Solde indicatif '+esc(c)+'</div><div class="stat">'+n.toLocaleString("fr-FR")+'</div></div>').join("")+'</div>'}
$("items").innerHTML=arr.length?arr.map(x=>'<article class="item"><div class="row"><h3>'+esc(x.name)+'</h3>'+(x.status?'<span class="pill">'+esc(x.status)+'</span>':'')+'</div><div class="muted">'+[x.type,x.author,x.amount!==undefined? x.amount+" "+(x.currency||""):"",fmt(x.date||x.start),x.end?"Fin : "+fmt(x.end):""].filter(Boolean).map(esc).join(" · ")+'</div>'+(x.notes?'<p>'+esc(x.notes)+'</p>':'')+ (page==="business"?[["market","Marché"],["offer","Offre"],["budget","Financement"],["strategy","Stratégie"]].filter(([k])=>x[k]).map(([k,l])=>'<p><strong>'+l+'</strong><br>'+esc(x[k])+'</p>').join(""):"")+'<div class="actions">'+(page==="habits"?'<button data-check="'+esc(x.id)+'">'+(Array.isArray(x.days)&&x.days.includes(today())?"✓ Fait aujourd’hui":"Cocher aujourd’hui")+'</button>':'')+'<button class="secondary" data-edit="'+esc(x.id)+'">Modifier</button><button class="danger" data-delete="'+esc(x.id)+'">Supprimer</button></div></article>').join(""):'<div class="empty">Aucun élément. Ajoutez votre premier élément.</div>';
}
function openEditor(id){editing=id||null;let x=db[page].find(v=>v.id===id)||{};$("formtitle").textContent=editing?"Modifier":"Ajouter · "+modules[page][0];$("fields").innerHTML=configs[page].fields.map(([k,label,type,required])=>{let v=x[k]??(type==="number"?"":type==="date"?today():"");let attr=' id="f_'+k+'" name="'+k+'" '+(required?"required":"");return '<label for="f_'+k+'">'+label+'</label>'+(Array.isArray(type)?'<select'+attr+'>'+type.map(t=>'<option '+(t===v?"selected":"")+'>'+esc(t)+'</option>').join("")+'</select>':type==="textarea"?'<textarea'+attr+'>'+esc(v)+'</textarea>':'<input'+attr+' type="'+type+'" '+(type==="number"?'min="0" step="any"':'')+' value="'+esc(v)+'">')}).join("");$("editor").showModal()}
$("form").onsubmit=e=>{e.preventDefault();let vals=Object.fromEntries(new FormData(e.target));if(page==="calendar"&&vals.end<=vals.start){alert("La fin doit suivre le début.");return}if(vals.name)vals.name=vals.name.trim();if(!vals.name)return;let old=db[page].find(x=>x.id===editing);if(old){Object.assign(old,vals);if(page==="calendar")old.dirty=true;}else db[page].push({...vals,id:uid(),...(page==="calendar"?{dirty:true}:{})});save();$("editor").close();render();toast("Enregistré")};
$("cancel").onclick=()=>$("editor").close();
document.addEventListener("click",e=>{let b=e.target.closest("button");if(!b)return;let d=b.dataset;if(d.go)go(d.go);else if("add" in d)openEditor();else if(d.edit)openEditor(d.edit);else if(d.delete&&confirm("Supprimer cet élément ?")){db[page]=db[page].filter(x=>x.id!==d.delete);save();render()}else if(d.check){let x=db.habits.find(v=>v.id===d.check);x.days=Array.isArray(x.days)?x.days:[];x.days=x.days.includes(today())?x.days.filter(t=>t!==today()):[...x.days,today()];save();items()}else if("backup" in d)download("cap-personnel-"+today()+".json",JSON.stringify(db,null,2),"application/json");else if("restore" in d){importMode="restore";$("restore").click()}else if("merge" in d){importMode="merge";$("restore").click()}else if("ics" in d)exportIcs();else if("icsImport" in d)importCalendar();});
function mergeBackup(current,incoming){
 const result=validate(current), other=validate(incoming);let conflicts=0;
 const stable=v=>Array.isArray(v)?"["+v.map(stable).join(",")+"]":v&&typeof v==="object"?"{"+Object.keys(v).sort().map(k=>JSON.stringify(k)+":"+stable(v[k])).join(",")+"}":JSON.stringify(v);
 for(const k of Object.keys(configs)){
  const byId=new Map(result[k].map(x=>[x.id,x]));
  for(const item of other[k]){
   const existing=byId.get(item.id);
   if(!existing){result[k].push(item);byId.set(item.id,item)}
   else if(stable(existing)!==stable(item)){
    const copy={...item,id:uid()};result[k].push(copy);byId.set(copy.id,copy);conflicts++;
   }
  }
 }
 return {data:result,conflicts};
}
function download(name,data,mime){let u=URL.createObjectURL(new Blob([data],{type:mime}));let a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function settings(){
 const configured=!!(window.CAP_SUPABASE_CONFIG?.url&&window.CAP_SUPABASE_CONFIG?.publishableKey&&!window.CAP_SUPABASE_CONFIG.url.includes("VOTRE_")&&!window.CAP_SUPABASE_CONFIG.publishableKey.includes("VOTRE_")&&supabaseClient);
 const account=authSession?.user;
 $("content").innerHTML='<div class="card"><h2>Synchronisation entre appareils</h2><p>Connectez-vous avec votre compte personnel pour retrouver les mêmes données sur votre PC et votre téléphone.</p><p id="auth-message" class="muted">'+(configured?(account?'Connecté : '+esc(account.email||'compte personnel'):'Non connecté.'):'Configuration Supabase à compléter dans supabase-config.js.')+'</p>'+(account?'<div class="actions"><button id="cloud-logout" class="secondary">Se déconnecter</button></div>':('<form id="cloud-login"><label for="cloud-email">Adresse e-mail</label><input id="cloud-email" type="email" autocomplete="username" required><label for="cloud-password">Mot de passe</label><input id="cloud-password" type="password" autocomplete="current-password" required><div class="actions"><button type="submit" '+(configured?'':'disabled')+'>Se connecter</button></div></form>'))+'<p class="muted">État : <span id="cloud-detail">'+(account?'Connexion en cours…':'En attente de connexion')+'</span></p></div><div class="grid"><div class="card"><h2>Sauvegarde</h2><p>Exportez toutes vos données dans un fichier JSON. Sur un autre appareil, restaurez le JSON ou fusionnez-le avec les données présentes.</p><div class="actions"><button data-backup>Exporter</button><button class="secondary" data-restore>Restaurer</button><button class="secondary" data-merge>Fusionner une sauvegarde</button></div></div><div class="card"><h2>Installation</h2><p>Sur PC, lancez le serveur fourni avec le dossier. Sur Android, ouvrez l’application depuis une adresse HTTPS et utilisez « Ajouter à l’écran d’accueil ».</p><p class="muted">Une connexion Internet est nécessaire pour synchroniser. Les données restent également conservées localement.</p></div></div><div class="card"><h2>Calendrier Outlook</h2><p>Dans Agenda, importez ou exportez un fichier .ics. Les modifications ultérieures dans Outlook ne sont pas synchronisées automatiquement.</p></div>';
 const login=$("cloud-login");
 if(login)login.onsubmit=async e=>{e.preventDefault();const msg=$("auth-message");msg.textContent="Connexion en cours…";try{const {error}=await supabaseClient.auth.signInWithPassword({email:$("cloud-email").value.trim(),password:$("cloud-password").value});if(error)throw error;msg.textContent="Connexion réussie."}catch(err){msg.textContent="Connexion impossible : "+err.message}};
 const logout=$("cloud-logout");
 if(logout)logout.onclick=async()=>{logout.disabled=true;const {error}=await supabaseClient.auth.signOut();if(error){logout.disabled=false;alert("Déconnexion impossible : "+error.message)}};
}
$("restore").onchange=async e=>{let f=e.target.files[0];if(!f)return;try{let next=validate(JSON.parse(await f.text()));
if(importMode==="merge"){
 if(confirm("Fusionner cette sauvegarde avec les données présentes ? Les versions différentes seront conservées séparément.")){
  const merged=mergeBackup(db,next);db=merged.data;save();go("home");toast("Fusion terminée · "+merged.conflicts+" version(s) différente(s) conservée(s)");
 }
}else if(confirm("Remplacer les données actuelles par cette sauvegarde ?")){db=next;save();go("home");toast("Sauvegarde restaurée")}}catch(err){alert("Sauvegarde invalide : "+err.message)}e.target.value=""};
async function syncOutlook(){
 if(!confirm("Synchroniser les rendez-vous avec le calendrier Outlook classique de ce PC ? Les nouveaux rendez-vous et modifications locales seront envoyés à Outlook. Faites une sauvegarde avant la première synchronisation."))return;
 try{
  const bytes=new TextEncoder().encode(JSON.stringify({events:db.calendar.map(x=>({...x,dirty:!!x.dirty||!x.outlookId}))}));
  let binary="";for(const b of bytes)binary+=String.fromCharCode(b);
  const r=await fetch("./outlook-sync",{method:"POST",headers:{"Content-Type":"text/plain"},body:btoa(binary)});
  const data=await r.json();if(!r.ok)throw Error(data.error||"Outlook indisponible");
  for(const link of data.links||[]){const x=db.calendar.find(v=>v.id===link.id);if(x)Object.assign(x,link,{dirty:false})}
  for(const event of data.events||[]){
   const x=db.calendar.find(v=>v.outlookId===event.outlookId);
   if(x)Object.assign(x,event,{dirty:false});
   else db.calendar.push({...event,id:uid(),type:"Personnel",dirty:false});
  }
  save();render();toast("Synchronisation Outlook terminée");
 }catch(e){alert("Synchronisation interrompue : "+e.message+". Vérifiez qu’Outlook classique est configuré. Des rendez-vous ont pu être enregistrés avant l’erreur.")}
}
function icsEscape(s){return String(s||"").replace(/\\/g,"\\\\").replace(/\n/g,"\\n").replace(/;/g,"\\;").replace(/,/g,"\\,")}
function stamp(s){return new Date(s).toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"")}
function exportIcs(){let lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Cap Personnel//FR"];for(let x of db.calendar){if(!x.start||!x.end)continue;try{lines.push("BEGIN:VEVENT","UID:"+x.id+"@cappersonnel.local","DTSTAMP:"+stamp(new Date()),"DTSTART:"+stamp(x.start),"DTEND:"+stamp(x.end),"SUMMARY:"+icsEscape(x.name),"DESCRIPTION:"+icsEscape(x.notes),"END:VEVENT")}catch{}}lines.push("END:VCALENDAR");download("cap-personnel.ics",lines.join("\r\n"),"text/calendar");}
let calInput=document.createElement("input");calInput.type="file";calInput.accept=".ics,text/calendar";calInput.hidden=true;document.body.append(calInput);
function importCalendar(){calInput.click()}
function parseIcsDate(s){let m=/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?/.exec(s||"");if(!m)return "";let d=new Date(m[1]+"-"+m[2]+"-"+m[3]+"T"+(m[4]||"00")+":"+(m[5]||"00")+":"+(m[6]||"00")+(m[7]||""));if(isNaN(d))return "";return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)}
function unescapeIcs(s){return (s||"").replace(/\\n/gi,"\n").replace(/\\([,;\\])/g,"$1")}
calInput.onchange=async()=>{let f=calInput.files[0];if(!f)return;let raw=(await f.text()).replace(/\r?\n[ \t]/g,"");let added=[];for(let block of raw.split("BEGIN:VEVENT").slice(1)){let lines=block.split(/\r?\n/);let get=k=>{let l=lines.find(v=>v.startsWith(k+":")||v.startsWith(k+";"));return l?l.slice(l.indexOf(":")+1):""};let start=parseIcsDate(get("DTSTART")),end=parseIcsDate(get("DTEND"));if(!start)continue;if(!end)end=new Date(new Date(start).getTime()+3600000);if(end instanceof Date)end=new Date(end.getTime()-end.getTimezoneOffset()*60000).toISOString().slice(0,16);let id=get("UID")||uid();if(!db.calendar.some(x=>x.id===id)&&!added.some(x=>x.id===id))added.push({id,name:unescapeIcs(get("SUMMARY"))||"Événement",start,end,type:"Personnel",notes:unescapeIcs(get("DESCRIPTION"))})}if(added.length){db.calendar.push(...added);save();render()}toast(added.length+" événement(s) importé(s)");calInput.value=""};
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferred=e;$("install").hidden=false});
$("install").onclick=async()=>{if(deferred){await deferred.prompt();deferred=null;$("install").hidden=true}};
if("serviceWorker" in navigator&&location.protocol!=="file:")navigator.serviceWorker.register("./sw.js").catch(console.error);
async function initializeSupabase(){
 const cfg=window.CAP_SUPABASE_CONFIG;
 if(!cfg?.url||!cfg?.publishableKey||cfg.url.includes("VOTRE_")||cfg.publishableKey.includes("VOTRE_"))return;
 if(!window.supabase?.createClient){const el=$("cloud-status");if(el)el.textContent="Client Supabase indisponible (vérifiez Internet).";return}
 try{
  supabaseClient=window.supabase.createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  const {data,error}=await supabaseClient.auth.getSession();if(error)throw error;
  authSession=data.session;
  if(authSession)startCapCloud(supabaseClient,authSession.user.id).catch(e=>console.error(e));
  const {data:listener}=supabaseClient.auth.onAuthStateChange((event,session)=>{
   authSession=session;
   if(event==="SIGNED_OUT"){if(cloudController)cloudController.stop();cloudController=null;cloudUserId=null;const el=$("cloud-status");if(el)el.textContent="Déconnecté"}
   else if(session&&!cloudController){startCapCloud(supabaseClient,session.user.id).catch(e=>{console.error(e);const el=$("cloud-status");if(el)el.textContent="Erreur de synchronisation : "+e.message})}
   if(page==="settings")settings();
  });
 }catch(e){console.error(e);const el=$("cloud-status");if(el)el.textContent="Supabase indisponible : "+e.message}
}
render();
initializeSupabase();



