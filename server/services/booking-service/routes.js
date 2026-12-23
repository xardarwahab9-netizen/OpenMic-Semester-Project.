import express from 'express';
import {randomBytes,scryptSync,timingSafeEqual,randomUUID} from 'node:crypto';
import jwt from 'jsonwebtoken';
import {User,Session,Event,Audit} from '../../shared/models/index.js';
import {authenticate,need,fail} from '../../shared/middleware/auth.js';
const router=express.Router();
const safe=u=>({id:u._id,email:u.email,name:u.name,role:u.role,bio:u.bio});
const eventView=e=>({id:e._id,owner:e.owner,title:e.title,date:e.date,time:e.time,count:e.count,mins:e.mins,venue:e.venue,category:e.category,reserved:e.slots.filter(s=>s.name!=='').length});
const log=(u,action,target)=>Audit.create({actor:u.email,action,target,created:new Date().toISOString()});
function hash(p,s=randomBytes(16).toString('hex')){return s+':'+scryptSync(p,s,64).toString('hex');}
function verify(p,h){const a=Buffer.from(hash(p,h.split(':')[0])),b=Buffer.from(h);return a.length===b.length&&timingSafeEqual(a,b);}
const handle=fn=>(req,res,next)=>Promise.resolve(fn(req,res)).then(data=>res.json(data)).catch(next);
router.use((req,res,next)=>{authenticate(req).then(u=>{req.user=u;next()}).catch(next)});
const visible=()=>process.env.OPENMIC_DEMO==='0'?{owner:{$ne:'demo'}}:{};
router.get('/my-slots',handle(async req=>{const u=need(req.user),es=await Event.find({...visible(),$or:[{'slots.user_id':u._id},{'waitlist.user_id':u._id}]}).lean();return {reservations:es.flatMap(e=>e.slots.filter(s=>s.user_id===u._id).map(s=>({event_id:e._id,number:s.number,checked:s.checked}))),waitlist:es.filter(e=>e.waitlist.some(w=>w.user_id===u._id)).map(e=>({event_id:e._id}))};}));
router.all('/events/:id/:action',handle(async req=>{
 const {id,action}=req.params,m=req.method,u=req.user,b=req.body||{};
 const e=await Event.findOne({_id:id,...visible()}).lean();if(!e)fail(404,'Event not found');
 if(e.status==='draft'&&e.owner!==u?._id)fail(404,'Event not found');
 const owner=()=>{need(u,'Host');if(e.owner!==u._id)fail(403,'Not your event');};
 if(action==='performers'&&m==='GET'){owner();return e.slots.filter(s=>s.user_id).map(s=>({number:s.number,name:s.name,act:s.act,checked:!!s.checked}));}
 if(action==='slots'&&m==='GET')return e.slots.map(s=>({id:s.number,name:s.name,act:s.act,checked:s.checked}));
 if(action==='reservation'&&m==='POST'){
 need(u,'Performer');if(['draft','ended'].includes(e.status))fail(409,'Event is not open for booking');if(!Number.isInteger(b.number))fail(400,'Invalid slot number');
 // Single-document atomic update prevents concurrent double booking and duplicate user reservations.
 const r=await Event.updateOne({_id:id,status:{$nin:['draft','ended']},'slots.user_id':{$ne:u._id},slots:{$elemMatch:{number:b.number,name:''}}},{$set:{'slots.$[s].user_id':u._id,'slots.$[s].name':u.name,'slots.$[s].act':String(b.act||'Music')},$pull:{waitlist:{user_id:u._id}}},{arrayFilters:[{'s.number':b.number,'s.name':''}]});
 if(!r.modifiedCount)fail(409,'Slot unavailable or you already have a reservation');await log(u,'Reserve slot',id);return {ok:true};}
 if(action==='reservation'&&m==='DELETE'){need(u,'Performer');await Event.updateOne({_id:id},{$set:{'slots.$[s].user_id':null,'slots.$[s].name':'','slots.$[s].act':'','slots.$[s].checked':0}},{arrayFilters:[{'s.user_id':u._id}]});await log(u,'Cancel reservation',id);return {ok:true};}
 if(action==='waitlist'&&m==='POST'){need(u,'Performer');if(['draft','ended'].includes(e.status))fail(409,'Event is not open for booking');await Event.updateOne({_id:id,'waitlist.user_id':{$ne:u._id},'slots.user_id':{$ne:u._id}},{$push:{waitlist:{user_id:u._id,created:Date.now()}}});return {ok:true};}
 if(action==='waitlist'&&m==='DELETE'){need(u,'Performer');await Event.updateOne({_id:id},{$pull:{waitlist:{user_id:u._id}}});return {ok:true};}
 if(action==='waitlist'&&m==='GET'){owner();const users=await User.find({_id:{$in:e.waitlist.map(w=>w.user_id)}}).lean();return e.waitlist.sort((a,b)=>a.created-b.created).map(w=>users.find(u=>u._id===w.user_id)).filter(Boolean).map(u=>({id:u._id,name:u.name}));}
 if(action==='checkin'&&m==='POST'){owner();const r=await Event.updateOne({_id:id,slots:{$elemMatch:{number:b.number,name:{$ne:''}}}},{$set:{'slots.$.checked':b.checked===false?0:1}});if(!r.matchedCount)fail(404,'Booked slot not found');await log(u,'Check in',id);return {ok:true};}
 fail(405,'Method not allowed');
}));

export default router;
