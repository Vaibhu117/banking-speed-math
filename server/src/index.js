import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { User, Attempt } from "./models.js";
import { TOPICS, generateQuestions } from "./math.js";

const app=express();
const __filename=fileURLToPath(import.meta.url);
const __dirname=path.dirname(__filename);
app.use(cors({origin:process.env.CLIENT_ORIGIN||"http://localhost:5173"}));
app.use(express.json({limit:"30kb"}));
app.use("/api/auth",rateLimit({windowMs:15*60*1000,max:40}));
const auth=(req,res,next)=>{
  const token=req.headers.authorization?.replace("Bearer ","");
  if(!token) return res.status(401).json({message:"Please sign in."});
  try { req.user=jwt.verify(token,process.env.JWT_SECRET); next(); }
  catch { return res.status(401).json({message:"Session expired. Please sign in again."}); }
};
const admin=(req,res,next)=>req.user.role==="admin"?next():res.status(403).json({message:"Admin access required."});
const issueToken=u=>jwt.sign({id:u._id.toString(),name:u.name,role:u.role},process.env.JWT_SECRET,{expiresIn:"7d"});

app.get("/api/health",(_,res)=>res.json({ok:true,service:"Banking Speed Math API"}));
app.get("/api/topics",(_,res)=>res.json(TOPICS));
app.post("/api/auth/register",async(req,res)=>{
  try {
    const {name,email,password}=req.body;
    if(!name||!email||!/^.{8,}$/.test(password||"")) return res.status(400).json({message:"Enter your name, a valid email and a password of at least 8 characters."});
    if(await User.findOne({email:email.toLowerCase()})) return res.status(409).json({message:"An account with this email already exists."});
    const user=await User.create({name,email,passwordHash:await bcrypt.hash(password,12)});
    res.status(201).json({token:issueToken(user),user:{id:user._id,name:user.name,email:user.email,role:user.role,dailyTarget:user.dailyTarget}});
  } catch(e){res.status(500).json({message:"Could not create account."});}
});
app.post("/api/auth/login",async(req,res)=>{
  const user=await User.findOne({email:(req.body.email||"").toLowerCase()});
  if(!user||!await bcrypt.compare(req.body.password||"",user.passwordHash)) return res.status(401).json({message:"Email or password is incorrect."});
  res.json({token:issueToken(user),user:{id:user._id,name:user.name,email:user.email,role:user.role,dailyTarget:user.dailyTarget}});
});
app.get("/api/auth/me",auth,async(req,res)=>{
  const u=await User.findById(req.user.id).select("name email role dailyTarget");
  if(!u)return res.status(404).json({message:"Account not found."});
  res.json({id:u._id,name:u.name,email:u.email,role:u.role,dailyTarget:u.dailyTarget});
});
app.patch("/api/profile/target",auth,async(req,res)=>{
  const dailyTarget=Math.min(200,Math.max(1,Number(req.body.dailyTarget)||20));
  const u=await User.findByIdAndUpdate(req.user.id,{dailyTarget},{new:true});
  res.json({dailyTarget:u.dailyTarget});
});
app.post("/api/quiz/generate",auth,(req,res)=>{
  const {topic,difficulty,count}=req.body;
  if(!TOPICS.includes(topic)) return res.status(400).json({message:"Choose a valid topic."});
  res.json(generateQuestions({topic,difficulty,count}));
});
app.post("/api/attempts",auth,async(req,res)=>{
  const {topic,difficulty,mode,total,correct,wrong,skipped,durationSeconds,score}=req.body;
  if(!TOPICS.includes(topic)||!Number.isFinite(total)||total<1) return res.status(400).json({message:"Invalid result data."});
  const accuracy=total?Math.round(correct/total*100):0;
  const averageSeconds=total?Math.round(durationSeconds/total*10)/10:0;
  const attempt=await Attempt.create({user:req.user.id,topic,difficulty,mode,total,correct,wrong,skipped,score,accuracy,durationSeconds,averageSeconds});
  res.status(201).json(attempt);
});
app.get("/api/dashboard",auth,async(req,res)=>{
  const attempts=await Attempt.find({user:req.user.id}).sort({createdAt:-1}).limit(100);
  const total=attempts.reduce((s,a)=>s+a.total,0), correct=attempts.reduce((s,a)=>s+a.correct,0);
  const topicMap={};
  attempts.forEach(a=>{const t=topicMap[a.topic]||{topic:a.topic,attempts:0,correct:0,total:0};t.attempts++;t.correct+=a.correct;t.total+=a.total;topicMap[a.topic]=t;});
  const topics=Object.values(topicMap).map(t=>({...t,accuracy:t.total?Math.round(t.correct/t.total*100):0})).sort((a,b)=>a.accuracy-b.accuracy);
  const today=new Date();today.setHours(0,0,0,0);
  const todayAttempts=attempts.filter(a=>new Date(a.createdAt)>=today);
  const todayQuestions=todayAttempts.reduce((s,a)=>s+a.total,0);
  res.json({summary:{sessions:attempts.length,questions:total,correct,accuracy:total?Math.round(correct/total*100):0,todayQuestions},topics,recent:attempts.slice(0,8)});
});
app.get("/api/leaderboard",auth,async(req,res)=>{
  const rows=await Attempt.aggregate([{$group:{_id:"$user",questions:{$sum:"$total"},correct:{$sum:"$correct"},sessions:{$sum:1}}},{$sort:{correct:-1,questions:-1}},{$limit:20},{$lookup:{from:"users",localField:"_id",foreignField:"_id",as:"user"}},{$unwind:"$user"},{$project:{name:"$user.name",questions:1,correct:1,sessions:1,accuracy:{$cond:[{$gt:["$questions",0]},{$round:[{$multiply:[{$divide:["$correct","$questions"]},100]},0]},0]}}}]);
  res.json(rows);
});
app.get("/api/admin/overview",auth,admin,async(_,res)=>{
  const [users,attempts,aggregate]=await Promise.all([User.countDocuments(),Attempt.countDocuments(),Attempt.aggregate([{$group:{_id:null,questions:{$sum:"$total"},correct:{$sum:"$correct"}}}])]);
  res.json({users,attempts,questions:aggregate[0]?.questions||0,correct:aggregate[0]?.correct||0});
});
app.get("/api/admin/users",auth,admin,async(_,res)=>{
  const users=await User.find().select("name email role createdAt").sort({createdAt:-1}).limit(100);
  res.json(users);
});
// In production, serve the built Vite app from the same host as the API.
if(process.env.NODE_ENV === "production") {
  const clientDist=path.resolve(__dirname,"../../client/dist");
  app.use(express.static(clientDist));
  app.get("*",(req,res,next)=>{
    if(req.path.startsWith("/api/")) return next();
    res.sendFile(path.join(clientDist,"index.html"));
  });
}
app.use((err,req,res,next)=>{console.error(err);res.status(500).json({message:"Unexpected server error."});});
const port=process.env.PORT||5000;
await mongoose.connect(process.env.MONGODB_URI||"mongodb://127.0.0.1:27017/banking_speed_math");
app.listen(port,()=>console.log(`API listening on ${port}`));