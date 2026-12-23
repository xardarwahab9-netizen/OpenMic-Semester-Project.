import express from 'express';
import {randomBytes,scryptSync,timingSafeEqual,randomUUID} from 'node:crypto';
import jwt from 'jsonwebtoken';
import {User,Session,Event,Audit} from '../../shared/models/index.js';
import {authenticate,need,fail} from '../../shared/middleware/auth.js';
const router=express.Router();
const safe=u=>({id:u._id,email:u.email,name:u.name,role:u.role,bio:u.bio});
const eventView=e=>({id:e._id,owner:e.owner,title:e.title,date:e.date,time:e.time,count:e.count,mins:e.mins,venue:e.venue,category:e.category,status:e.status||'published',waiting:e.waitlist.length,reserved:e.slots.filter(s=>s.name!=='').length});
const log=(u,action,target)=>Audit.create({actor:u.email,action,target,created:new Date().toISOString()});
function hash(p,s=randomBytes(16).toString('hex')){return s+':'+scryptSync(p,s,64).toString('hex');}
function verify(p,h){const a=Buffer.from(hash(p,h.split(':')[0])),b=Buffer.from(h);return a.length===b.length&&timingSafeEqual(a,b);}
const handle=fn=>(req,res,next)=>Promise.resolve(fn(req,res)).then(data=>res.json(data)).catch(next);
router.use((req,res,next)=>{authenticate(req).then(u=>{req.user=u;next()}).catch(next)});
const visible=()=>process.env.OPENMIC_DEMO==='0'?{owner:{$ne:'demo'}}:{};
router.get('/events',handle(async req=> (await Event.find({...visible(),$or:[{status:{$ne:'draft'}},{owner:req.user?._id||'__none'}]}).lean()).map(eventView)));
router.post('/events',handle(async req=>{const u=need(req.user,'Host'),b=req.body||{};if(typeof b.title!=='string'||!b.title.trim()||!b.date||!b.time||!Number.isInteger(b.count)||b.count<1||b.count>100||!Number.isInteger(b.mins)||b.mins<1||b.mins>120)fail(400,'Invalid event details');const e=await Event.create({_id:randomUUID(),owner:u._id,title:b.title,date:b.date,time:b.time,count:b.count,mins:b.mins,venue:b.venue||'The Blue Note Café',category:b.category||'Music',status:b.status==='draft'?'draft':'published',slots:Array.from({length:b.count},(_,i)=>({number:i+1})),waitlist:[]});await log(u,'Create event',e._id);return eventView(e);}));

router.patch('/events/:id',handle(async req=>{const u=need(req.user,'Host'),b=req.body||{},e=await Event.findOne({_id:req.params.id,owner:u._id});if(!e)fail(404,'Event not found');for(const k of ['title','venue','date','time','category'])if(b[k]!==undefined){if(typeof b[k]!=='string'||!b[k].trim()||b[k].length>200)fail(400,'Invalid '+k);if(k==='date'&&!/^\d{4}-\d{2}-\d{2}$/.test(b[k]))fail(400,'Invalid date');if(k==='time'&&!/^\d{2}:\d{2}$/.test(b[k]))fail(400,'Invalid time');e[k]=b[k].trim();}if(b.status!==undefined){if(!['draft','published','live','ended'].includes(b.status))fail(400,'Invalid status');const allowed={draft:['published'],published:['live'],live:['ended'],ended:[]};if(b.status!==e.status&&!allowed[e.status||'published'].includes(b.status))fail(409,'Invalid status transition');e.status=b.status;}await e.save();await log(u,'Update event',e._id);return eventView(e);}));
export default router;
