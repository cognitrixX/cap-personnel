(function(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 else root.CapSupabaseStore=api;
})(globalThis,function(){
 // Une ligne unique (id=1) par espace personnel, protégée par RLS.
 function createStore(client,emptyData,userId){
  const table="cap_personnel",id=1;
  const copy=x=>JSON.parse(JSON.stringify(x));
  function failure(error){throw Error(error?.message||"Échange Supabase impossible")}
  if(!client||!userId)throw Error("Connexion Supabase et utilisateur requis");
  return {
   async read(){
    const {data,error}=await client.from(table)
     .select("id,user_id,data,revision")
     .eq("id",id).eq("user_id",userId).maybeSingle();
    if(error)failure(error);
    return {data:copy(data?.data??emptyData),revision:data?Number(data.revision):null};
   },
   async write(data,revision){
    let result;
    if(revision===null){
     result=await client.from(table)
      .insert({id,user_id:userId,data:copy(data),revision:1})
      .select("id,user_id,revision").single();
    }else{
     result=await client.from(table)
      .update({data:copy(data),revision:Number(revision)+1})
      .eq("id",id).eq("user_id",userId).eq("revision",Number(revision))
      .select("id,user_id,revision").maybeSingle();
    }
    if(result.error)failure(result.error);
    if(!result.data)throw Error("Les données ont changé sur un autre appareil. Relancez la synchronisation.");
    return {revision:Number(result.data.revision)};
   }
  };
 }
 return {createStore};
});
