import express from 'express';
import {randomBytes,scryptSync,timingSafeEqual,randomUUID} from 'node:crypto';
import jwt from 'jsonwebtoken';
import {User,Session,Event,Audit} from '../../shared/models/index.js';
import {authenticate,need,fail} from '../../shared/middleware/auth.js';
const router=express.Router();
const safe=u=>({id:u._id,email:u.email,name:u.name,role:u.role,bio:u.bio,venueSettings:u.venueSettings||{}});
const eventView=e=>({id:e._id,owner:e.owner,title:e.title,date:e.date,time:e.time,count:e.count,mins:e.mins,venue:e.venue,category:e.category,reserved:e.slots.filter(s=>s.name!=='').length});
const log=(u,action,target)=>Audit.create({actor:u.email,action,target,created:new Date().toISOString()});
function hash(p,s=randomBytes(16).toString('hex')){return s+':'+scryptSync(p,s,64).toString('hex');}
function verify(p,h){const a=Buffer.from(hash(p,h.split(':')[0])),b=Buffer.from(h);return a.length===b.length&&timingSafeEqual(a,b);}
const handle=fn=>(req,res,next)=>Promise.resolve(fn(req,res)).then(data=>res.json(data)).catch(next);
router.use((req,res,next)=>{authenticate(req).then(u=>{req.user=u;next()}).catch(next)});
router.post(['/auth/signup','/auth/login'],handle(async req=>{
 const b=req.body||{},email=String(b.email||'').trim().toLowerCase(),password=String(b.password||'');
 if(!/^\S+@\S+\.\S+$/.test(email)||password.length<8||password.length>200)fail(400,'Valid email and password of 8–200 characters required');
 let user=await User.findOne({email}).lean();
 if(req.path.endsWith('signup')){if(user)fail(409,'Email already registered');if(!['Performer','Host'].includes(b.role))fail(400,'Invalid role');user=await User.create({_id:randomUUID(),email,name:String(b.name||email.split('@')[0]).trim().slice(0,100)||email.split('@')[0],role:b.role,password:hash(password)});}
 else if(!user||user.suspended||!verify(password,user.password))fail(401,'Incorrect email or password');
 const sid=randomUUID();await Session.create({_id:sid,user_id:user._id,expires:new Date(Date.now()+86400000)});
 const token=jwt.sign({sid},process.env.JWT_SECRET,{subject:user._id,expiresIn:'24h',algorithm:'HS256'});await log(user,'Sign in','account');return {token,user:safe(user)};
}));
router.post('/auth/logout',handle(async req=>{need(req.user);await Session.deleteOne({_id:req.sessionId});return {ok:true};}));

router.post('/auth/password',handle(async req=>{const u=need(req.user),b=req.body||{},current=String(b.currentPassword||''),next=String(b.newPassword||'');if(current.length>200||!verify(current,u.password))fail(400,'Current password is incorrect');if(next.length<8||next.length>200)fail(400,'New password must be 8–200 characters');if(current===next)fail(400,'Choose a different password');const updated=await User.updateOne({_id:u._id,password:u.password},{$set:{password:hash(next)}});if(!updated.modifiedCount)fail(409,'Password changed elsewhere; try again');await Session.deleteMany({user_id:u._id,_id:{$ne:req.sessionId}});await log(u,'Password changed','account');return {ok:true};}));
export default router;
