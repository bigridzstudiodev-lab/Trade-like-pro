import crypto from "crypto";
import admin from "firebase-admin";
if(!admin.apps.length) admin.initializeApp({credential:admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT))});
const db=admin.firestore();
export default async function handler(req,res){
 res.setHeader("Access-Control-Allow-Origin","*");res.setHeader("Access-Control-Allow-Headers","Content-Type");
 if(req.method==="OPTIONS")return res.status(200).end();
 if(req.method!=="POST")return res.status(405).json({error:"POST only"});
 const {email,code,purpose="verify"}=req.body||{},clean=String(email||"").toLowerCase();
 const ref=db.collection("otpCodes").doc(clean+"_"+purpose),snap=await ref.get();
 if(!snap.exists)return res.status(400).json({verified:false,error:"No code found. Resend code."});
 const d=snap.data();if(Date.now()>d.expiresAt)return res.status(400).json({verified:false,error:"Code expired. Resend code."});
 if(d.attempts>=5)return res.status(429).json({verified:false,error:"Too many attempts. Resend code."});
 await ref.update({attempts:d.attempts+1});
 const hash=crypto.createHash("sha256").update(clean+purpose+String(code)).digest("hex");
 if(hash!==d.codeHash)return res.status(400).json({verified:false,error:"Wrong code."});
 await ref.delete();return res.json({verified:true});
}
