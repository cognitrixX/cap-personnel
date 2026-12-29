(function(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 else root.CapSync=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 const collections=["business","projects","tasks","study","books","finance","calendar","habits"];
 const clone=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x));
 const stable=x=>x===undefined?"undefined":Array.isArray(x)?"["+x.map(stable).join(",")+"]":x&&typeof x==="object"?"{"+Object.keys(x).sort().map(k=>JSON.stringify(k)+":"+stable(x[k])).join(",")+"}":JSON.stringify(x);
 const same=(a,b)=>stable(a)===stable(b);
 function index(rows){
  const map=new Map();
  for(const row of rows||[]){
   if(!row||typeof row.id!=="string"||!row.id||map.has(row.id))throw Error("Identifiant absent ou dupliqué");
   map.set(row.id,row);
  }
  return map;
 }
 function merge(base,local,remote){
  const data=clone(local),conflicts=[];
  for(const key of collections){
   const b=index(base[key]),l=index(local[key]),r=index(remote[key]);
   const rows=[];
   for(const id of new Set([...b.keys(),...l.keys(),...r.keys()])){
    const before=b.get(id),ours=l.get(id),theirs=r.get(id);
    let value;
    if(same(ours,theirs))value=ours;
    else if(same(ours,before))value=theirs;
    else if(same(theirs,before))value=ours;
    else {conflicts.push({collection:key,id,base:clone(before),local:clone(ours),remote:clone(theirs)});value=ours}
    if(value!==undefined)rows.push(clone(value));
   }
   data[key]=rows;
  }
  const bp=base.profile,lp=local.profile,rp=remote.profile;
  if(same(lp,bp))data.profile=clone(rp);
  else if(!same(rp,bp)&&!same(lp,rp))conflicts.push({collection:"profile",base:clone(bp),local:clone(lp),remote:clone(rp)});
  return {data,conflicts};
 }
 // Le transport fournit read() -> {data, revision} et write(data, revision).
 // write doit refuser une révision dépassée. Aucun envoi en cas de conflit.
 async function synchronize(base,local,transport){
  const remote=await transport.read();
  const merged=merge(base,local,remote.data);
  if(merged.conflicts.length)return {...merged,revision:remote.revision,uploaded:false};
  const saved=await transport.write(merged.data,remote.revision);
  return {...merged,revision:saved.revision,uploaded:true,base:clone(merged.data)};
 }
 return {collections,merge,synchronize};
});
