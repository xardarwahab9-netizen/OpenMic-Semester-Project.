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
router.get('/me',handle(async req=>safe(need(req.user))));
router.patch('/me',handle(async req=>{const u=need(req.user),b=req.body||{};return safe(await User.findByIdAndUpdate(u._id,{$set:{name:String(b.name||u.name).slice(0,100),bio:String(b.bio||'').slice(0,2000)}},{new:true}).lean());}));

router.patch('/me/settings',handle(async req=>{const u=need(req.user,'Host'),b=req.body||{};const settings={venue:String(b.venue||'').slice(0,100),address:String(b.address||'').slice(0,300),capacity:Math.min(100000,Math.max(0,Number(b.capacity)||0))};await User.updateOne({_id:u._id},{$set:{venueSettings:settings}});return settings;}));
router.get('/admin/users',handle(async req=>{need(req.user,'Admin');return (await User.find().select('email name role suspended').lean()).map(u=>({id:u._id,email:u.email,name:u.name,role:u.role,suspended:!!u.suspended}));}));
router.patch('/admin/users',handle(async req=>{const admin=need(req.user,'Admin'),b=req.body||{};const target=await User.findById(b.id);if(!target||target.role==='Admin'||target._id===admin._id)fail(403,'Cannot modify this account');if(b.role!==undefined){if(!['Performer','Host'].includes(b.role))fail(400,'Invalid role');target.role=b.role;}if(typeof b.suspended==='boolean')target.suspended=b.suspended;await target.save();await Session.deleteMany({user_id:target._id});await log(admin,'Account updated',target._id);return {ok:true};}));
router.get('/admin/audit',handle(async req=>{need(req.user,'Admin');return Audit.find().sort({created:-1}).limit(200).lean();}));
export default router;
