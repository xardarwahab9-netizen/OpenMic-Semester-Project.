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
// In-app notifications derived from the authenticated user's existing activity records.
router.get('/notifications',handle(async req=>{const u=need(req.user);const rows=await Audit.find({actor:u.email}).sort({created:-1}).limit(50).lean();return rows.map(r=>({id:String(r._id),message:r.action,target:r.target,created:r.created}));}));

export default router;
