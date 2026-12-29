const modules = {
 home:["Accueil","⌂"], projects:["Projets","▣"], tasks:["Tâches","✓"], study:["Études","▤"], books:["Lectures","▥"], business:["Business plans","▧"], finance:["Finances","◈"], calendar:["Agenda","▦"], habits:["Habitudes","◉"], settings:["Données & installation","⚙"]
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
const blank=()=>({version:1,business:[],projects:[],tasks:[],study:[],books:[],finance:[],calendar:[],habits:[]});
let db=blank(), page="home", editing=null, query="", deferred;
try {const saved=JSON.parse(localStorage.getItem(key));if(saved) db=validate(saved)}catch(e){console.error(e)}
function validate(x){if(!x||x.version!==1)throw Error("Format de sauvegarde inconnu");let out=blank();for(const k of Object.keys(configs)){if(x[k]===undefined&&k==="business")continue;if(!Array.isArray(x[k]))throw Error("Données invalides");out[k]=x[k].filter(v=>v&&typeof v.name==="string").map(v=>({...v,id:String(v.id||uid())}));}return out}
function uid(){return globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2)}
function save(){try{localStorage.setItem(key,JSON.stringify(db));return true}catch(e){alert("Stockage indisponible. Exportez une sauvegarde avant de quitter.");return false}}
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const today=()=>{let d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")};
const fmt=s=>s?new Date(s.length===10?s+"T12:00":s).toLocaleString("fr-FR",s.length===10?{dateStyle:"medium"}:{dateStyle:"medium",timeStyle:"short"}):"";
function toast(s){$("toast").textContent=s;$("toast").style.display="block";clearTimeout(toast.timer);toast.timer=setTimeout(()=>$("toast").style.display="none",2500)}
function go(p){page=p;query="";render()}
function render(){ $("title").textContent=modules[page][0];$("nav").innerHTML=Object.entries(modules).map(([k,[n,icon]])=>'<button data-go="'+k+'" class="'+(page===k?"active":"")+'">'+icon+'　'+n+'</button>').join("");
if(page==="home")return home();
if(page==="settings")return settings();
let desc={business:"Construisez votre modèle économique et votre stratégie.",projects:"Pilotez vos objectifs et vos plans d’action.",tasks:"Suivez les actions à réaliser et leurs échéances.",study:"Organisez cours, examens et travaux.",books:"Gardez une trace de vos lectures.",finance:"Suivez vos flux et vos financements par devise.",calendar:"Planifiez vos rendez-vous et exportez-les vers Outlook.",habits:"Cochez vos habitudes chaque jour."};
$("content").innerHTML='<p class="muted">'+desc[page]+'</p><div class="toolbar"><button data-add>+ Ajouter</button><input id="search" placeholder="Rechercher…" value="'+esc(query)+'">'+(page==="calendar"?'<button class="secondary" data-ics>Exporter vers Outlook (.ics)</button><button class="secondary" data-ics-import>Importer un .ics</button>':'')+'</div><div id="summary"></div><div id="items" class="list"></div>';
if(page==="calendar" && location.origin==="http://127.0.0.1:8765") {
  const sync=document.createElement("button");sync.className="secondary";sync.textContent="Synchroniser Outlook classique";
  document.querySelector(".toolbar").append(sync);sync.onclick=syncOutlook;
}
$("search").oninput=e=>{query=e.target.value;items()};items();
}
function home(){let pending=db.tasks.filter(x=>x.status!=="Terminé");let upcoming=[...pending,...db.projects.filter(x=>x.status!=="Terminé"),...db.study.filter(x=>x.status!=="Terminé"),...db.calendar].filter(x=>(x.date||x.start||"").slice(0,10)>=today()).sort((a,b)=>(a.date||a.start).localeCompare(b.date||b.start)).slice(0,6);
$("content").innerHTML='<div class="hero"><div class="eyebrow">MOT DU JOUR</div><p class="quote">Une belle personnalité s\u0027accompagne toujours d\u0027un cœur battant au rythme de la bonté et de la sympathie envers une humanité en difficulté.</p></div><h2>Vue d’ensemble</h2><div class="grid">'+[["projects","Projets actifs",db.projects.filter(x=>x.status!=="Terminé").length],["tasks","Tâches restantes",pending.length],["study","Études en cours",db.study.filter(x=>x.status!=="Terminé").length],["books","Lectures en cours",db.books.filter(x=>x.status==="En cours").length]].map(([p,n,v])=>'<div class="card"><div class="muted">'+n+'</div><div class="stat">'+v+'</div><button class="secondary" data-go="'+p+'">Ouvrir</button></div>').join("")+'</div><div class="row"><h2>Prochaines échéances</h2><button class="secondary" data-go="calendar">Agenda</button></div>'+(upcoming.length?'<div class="list">'+upcoming.map(x=>'<div class="item"><strong>'+esc(x.name)+'</strong><div class="muted">'+fmt(x.date||x.start)+'</div></div>').join("")+'</div>':'<div class="empty">Aucune échéance à venir. Ajoutez une tâche ou un événement.</div>')+'<div class="section"><h2>Accès rapide</h2><div class="actions">'+["finance","habits","settings"].map(p=>'<button class="secondary" data-go="'+p+'">'+modules[p][0]+'</button>').join("")+'</div></div>';
}
function items(){let arr=db[page].filter(x=>JSON.stringify(x).toLowerCase().includes(query.toLowerCase()));if(page==="calendar")arr.sort((a,b)=>(a.start||"").localeCompare(b.start||""));
if(page==="finance"){let totals={};for(let x of arr){let c=x.currency||"EUR";totals[c]=(totals[c]||0)+(["Revenu","Financement prévu"].includes(x.type)?1:-1)*Number(x.amount||0)}$("summary").innerHTML='<div class="grid">'+Object.entries(totals).map(([c,n])=>'<div class="card"><div class="muted">Solde indicatif '+esc(c)+'</div><div class="stat">'+n.toLocaleString("fr-FR")+'</div></div>').join("")+'</div>'}
$("items").innerHTML=arr.length?arr.map(x=>'<article class="item"><div class="row"><h3>'+esc(x.name)+'</h3>'+(x.status?'<span class="pill">'+esc(x.status)+'</span>':'')+'</div><div class="muted">'+[x.type,x.author,x.amount!==undefined? x.amount+" "+(x.currency||""):"",fmt(x.date||x.start),x.end?"Fin : "+fmt(x.end):""].filter(Boolean).map(esc).join(" · ")+'</div>'+(x.notes?'<p>'+esc(x.notes)+'</p>':'')+ (page==="business"?[["market","Marché"],["offer","Offre"],["budget","Financement"],["strategy","Stratégie"]].filter(([k])=>x[k]).map(([k,l])=>'<p><strong>'+l+'</strong><br>'+esc(x[k])+'</p>').join(""):"")+'<div class="actions">'+(page==="habits"?'<button data-check="'+esc(x.id)+'">'+(Array.isArray(x.days)&&x.days.includes(today())?"✓ Fait aujourd’hui":"Cocher aujourd’hui")+'</button>':'')+'<button class="secondary" data-edit="'+esc(x.id)+'">Modifier</button><button class="danger" data-delete="'+esc(x.id)+'">Supprimer</button></div></article>').join(""):'<div class="empty">Aucun élément. Ajoutez votre premier élément.</div>';
}
function openEditor(id){editing=id||null;let x=db[page].find(v=>v.id===id)||{};$("formtitle").textContent=editing?"Modifier":"Ajouter · "+modules[page][0];$("fields").innerHTML=configs[page].fields.map(([k,label,type,required])=>{let v=x[k]??(type==="number"?"":type==="date"?today():"");let attr=' id="f_'+k+'" name="'+k+'" '+(required?"required":"");return '<label for="f_'+k+'">'+label+'</label>'+(Array.isArray(type)?'<select'+attr+'>'+type.map(t=>'<option '+(t===v?"selected":"")+'>'+esc(t)+'</option>').join("")+'</select>':type==="textarea"?'<textarea'+attr+'>'+esc(v)+'</textarea>':'<input'+attr+' type="'+type+'" '+(type==="number"?'min="0" step="any"':'')+' value="'+esc(v)+'">')}).join("");$("editor").showModal()}
$("form").onsubmit=e=>{e.preventDefault();let vals=Object.fromEntries(new FormData(e.target));if(page==="calendar"&&vals.end<=vals.start){alert("La fin doit suivre le début.");return}if(vals.name)vals.name=vals.name.trim();if(!vals.name)return;let old=db[page].find(x=>x.id===editing);if(old){Object.assign(old,vals);if(page==="calendar")old.dirty=true;}else db[page].push({...vals,id:uid(),...(page==="calendar"?{dirty:true}:{})});save();$("editor").close();render();toast("Enregistré")};
$("cancel").onclick=()=>$("editor").close();
document.addEventListener("click",e=>{let b=e.target.closest("button");if(!b)return;let d=b.dataset;if(d.go)go(d.go);else if("add" in d)openEditor();else if(d.edit)openEditor(d.edit);else if(d.delete&&confirm("Supprimer cet élément ?")){db[page]=db[page].filter(x=>x.id!==d.delete);save();render()}else if(d.check){let x=db.habits.find(v=>v.id===d.check);x.days=Array.isArray(x.days)?x.days:[];x.days=x.days.includes(today())?x.days.filter(t=>t!==today()):[...x.days,today()];save();items()}else if("backup" in d)download("cap-personnel-"+today()+".json",JSON.stringify(db,null,2),"application/json");else if("restore" in d)$("restore").click();else if("ics" in d)exportIcs();else if("icsImport" in d)importCalendar();});
function download(name,data,mime){let u=URL.createObjectURL(new Blob([data],{type:mime}));let a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function settings(){$("content").innerHTML='<div class="grid"><div class="card"><h2>Sauvegarde</h2><p>Exportez toutes vos données dans un fichier JSON. Sur un autre appareil, ouvrez Cap Personnel puis restaurez ce fichier.</p><div class="actions"><button data-backup>Exporter</button><button class="secondary" data-restore>Restaurer</button></div></div><div class="card"><h2>Installation</h2><p>Sur PC, lancez le serveur fourni avec le dossier. Sur Android, ouvrez l’application depuis une adresse HTTPS et utilisez « Ajouter à l’écran d’accueil » dans le navigateur.</p><p class="muted">Les données restent dans ce navigateur. Les sauvegardes ne sont pas synchronisées automatiquement.</p></div></div><div class="card"><h2>Calendrier Outlook</h2><p>Dans Agenda, importez ou exportez un fichier .ics. Les modifications ultérieures dans Outlook ne sont pas synchronisées automatiquement.</p></div>'}
$("restore").onchange=async e=>{let f=e.target.files[0];if(!f)return;try{let next=validate(JSON.parse(await f.text()));if(confirm("Remplacer les données actuelles par cette sauvegarde ?")){db=next;save();go("home");toast("Sauvegarde restaurée")}}catch(err){alert("Sauvegarde invalide : "+err.message)}e.target.value=""};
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
render();



