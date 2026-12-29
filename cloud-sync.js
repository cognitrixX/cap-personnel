(function(root,factory){
 const api=factory(typeof module==="object"&&module.exports?require("./sync-core.js"):root.CapSync,
                   typeof module==="object"&&module.exports?require("./supabase-store.js"):root.CapSupabaseStore);
 if(typeof module==="object"&&module.exports)module.exports=api;
 else root.CapCloud=api;
})(globalThis,function(sync,storage){
 // Le client est fourni par la connexion de l'application.
 function create({client,userId,emptyData,getLocal,setLocal,loadBase,saveBase,onStatus=()=>{}}){
  const store=storage.createStore(client,emptyData,userId);
  const copy=x=>JSON.parse(JSON.stringify(x));
  let running=null,again=false,timer=null,stopped=false,paused=false,retry=0;
  function queue(delay){
   if(stopped||paused)return;
   clearTimeout(timer);timer=setTimeout(run,delay);
  }
  async function run(){
   if(stopped||paused)return;
   clearTimeout(timer);timer=null;
   if(running){again=true;return running}
   running=(async()=>{
    try{
     onStatus("Synchronisation en cours");
     const snapshot=copy(getLocal()),base=loadBase()||copy(emptyData);
     const result=await sync.synchronize(base,snapshot,store);
     if(!result.uploaded){paused=true;onStatus("Conflit : synchronisation suspendue");return}
     // Préserver toute modification effectuée pendant la requête.
     const reconciliation=sync.merge(snapshot,getLocal(),result.data);
     if(reconciliation.conflicts.length){paused=true;onStatus("Conflit local : synchronisation suspendue");return}
     saveBase(result.base);
     setLocal(reconciliation.data);
     retry=0;
     onStatus("Synchronisé");
     if(JSON.stringify(reconciliation.data)!==JSON.stringify(result.data))again=true;
    }catch(e){
     onStatus("Synchronisation indisponible : "+e.message);
     retry=Math.min(retry+1,6);
     queue(Math.min(60000,1000*2**(retry-1)));
    }
   })();
   try{await running}finally{running=null;if(again&&!stopped){again=false;schedule()}}
  }
  function schedule(){queue(800)}
  // À appeler après résolution explicite du conflit ou retour du réseau.
  function resume(){if(stopped)return;paused=false;retry=0;return run()}
  function stop(){stopped=true;clearTimeout(timer)}
  return {run,schedule,resume,stop};
 }
 return {create};
});
