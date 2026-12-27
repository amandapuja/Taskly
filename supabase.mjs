let instance
export async function database(){
 if(instance)return instance
 const {url,key}=await fetch('/api/config').then(r=>r.json())
 if(!url||!key)throw Error('Supabase belum dikonfigurasi. Gunakan Puter atau profil lokal.')
 const {createClient}=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.8/+esm')
 const client=createClient(url,key,{auth:{storage:sessionStorage,detectSessionInUrl:false}})
 const table=()=>client.from('taskly_workspaces')
 let uid
 instance={
  auth:{
   isSignedIn:()=>true,
   async getUser(){
    const {data,error}=await client.auth.getUser()
    if(error||!data.user)throw Error('Silakan masuk ulang ke Supabase.')
    uid=data.user.id
    return {uuid:'sb-'+uid,username:data.user.email.split('@')[0]}
   },
   signOut:()=>client.auth.signOut({scope:'local'}),
   async login(email,password,create){
    const {data,error}=create?await client.auth.signUp({email,password}):await client.auth.signInWithPassword({email,password})
    if(error)throw error
    if(!data.session)throw Error('Periksa email untuk konfirmasi lalu masuk di tab ini.')
   }
  },
  kv:{
   async get(){
    const {data,error}=await table().select('rev,data').eq('user_id',uid).maybeSingle()
    if(error)throw Error('Periksa tabel dan akses Supabase.')
    return data
   },
   async set(bucket,row,expected){
    const query=expected?table().update(row).eq('user_id',uid).eq('rev',expected):table().insert({...row,user_id:uid})
    const {data,error}=await query.select('rev').single()
    if(error||data?.rev!==row.rev)throw Error('Gagal menyimpan. Periksa koneksi dan versi cloud.')
    return true
   }
  }
 }
 return instance
}
