export default function handler(req,res){
 const {SUPABASE_URL:url,SUPABASE_PUBLISHABLE_KEY:key}=process.env
 const enabled=/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url)&&/^sb_publishable_[\w-]+$/.test(key)
 return res.status(200).json(enabled?{url,key}:{})
}
