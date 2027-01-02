import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const ALLOWED_ORIGINS=new Set(["https://onebuddy.cv","https://www.onebuddy.cv","https://one-7na.pages.dev","https://arbaj-k.github.io"]);
function cors(req:Request){const origin=req.headers.get("Origin")||"";const headers:Record<string,string>={"Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};if(ALLOWED_ORIGINS.has(origin))headers["Access-Control-Allow-Origin"]=origin;return headers}
function json(req:Request,data:unknown,status=200){return new Response(JSON.stringify(data),{status,headers:{...cors(req),"Content-Type":"application/json","Cache-Control":"no-store"}})}
async function hash(value:string){const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));return [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,"0")).join("")}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS"){const origin=req.headers.get("Origin")||"";if(origin&&!ALLOWED_ORIGINS.has(origin))return new Response("Forbidden",{status:403});return new Response("ok",{headers:cors(req)})}
 if(req.method!=="POST")return json(req,{error:"POST required"},405);
 try{
  const raw=await req.text();if(raw.length>2048)return json(req,{error:"Request too large"},413);
  const body=JSON.parse(raw),token=typeof body?.token==="string"?body.token:"";
  if(!/^[a-f0-9]{96}$/.test(token))return json(req,{error:"This share link is invalid"},400);
  const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(!url||!key)throw new Error("Shared list service is not configured");
  const admin=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const tokenHash=await hash(token);
  const {data:link,error:linkError}=await admin.from("one_shared_quick_list_links").select("list_id,expires_at,revoked_at").eq("token_hash",tokenHash).maybeSingle();
  if(linkError)throw linkError;
  if(!link||link.revoked_at||(link.expires_at&&new Date(link.expires_at).getTime()<=Date.now()))return json(req,{data:null},200);
  const [{data:list,error:listError},{data:items,error:itemsError}]=await Promise.all([
   admin.from("one_shared_quick_lists").select("id,title").eq("id",link.list_id).maybeSingle(),
   admin.from("one_shared_quick_list_items").select("id,title,category,is_done,sort_order").eq("list_id",link.list_id).order("sort_order").order("created_at").limit(500)
  ]);
  if(listError)throw listError;if(itemsError)throw itemsError;
  if(!list)return json(req,{data:null},200);
  return json(req,{data:{list,items:items||[]}});
 }catch(error){return json(req,{error:error instanceof Error?error.message:"Could not open this shared list"},500)}
});