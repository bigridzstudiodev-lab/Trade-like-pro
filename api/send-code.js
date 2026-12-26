import crypto from "crypto";
import admin from "firebase-admin";
if(!admin.apps.length) admin.initializeApp({credential:admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT))});
const db=admin.firestore();
export default async function handler(req,res){
 res.setHeader("Access-Control-Allow-Origin","*");res.setHeader("Access-Control-Allow-Headers","Content-Type");
 if(req.method==="OPTIONS")return res.status(200).end();
 if(req.method!=="POST")return res.status(405).json({error:"POST only"});
 const {email,name,purpose="verify"}=req.body||{};if(!email)return res.status(400).json({error:"Email required"});
 const clean=email.toLowerCase(),code=String(crypto.randomInt(0,1000000)).padStart(6,"0");
 const hash=crypto.createHash("sha256").update(clean+purpose+code).digest("hex");
 await db.collection("otpCodes").doc(clean+"_"+purpose).set({email:clean,purpose,codeHash:hash,expiresAt:Date.now()+10*60*1000,attempts:0,createdAt:Date.now()});
 const r=await fetch("https://api.brevo.com/v3/smtp/email",{method:"POST",headers:{"api-key":process.env.BREVO_API_KEY,"Content-Type":"application/json",accept:"application/json"},
 body:JSON.stringify({sender:{name:"Trade Like Pro",email:process.env.SENDER_EMAIL},to:[{email:clean,...(name?{name}:{})}],subject:"Your Trade Like Pro Verification Code",htmlContent:`Welcome to Trade Like Pro.<br><br>Your verification code is: <b>${code}</b><br><br>It expires in 10 minutes. Do not share this code with anyone.`})});
 if(!r.ok)return res.status(502).json({error:"Brevo refused to send. Check API key and verified sender.",status:r.status,detail:(await r.text()).slice(0,300)});
 return res.json({sent:true,message:"Code sent. It expires in 10 minutes."});
}
