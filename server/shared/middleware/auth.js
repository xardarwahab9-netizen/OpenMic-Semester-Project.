import jwt from 'jsonwebtoken';
import {Session,User} from '../models/index.js';
export function fail(status,message){throw Object.assign(new Error(message),{status});}
export function need(u,role){if(!u)fail(401,'Please sign in first');if(role&&u.role!==role)fail(403,'Permission denied');return u;}
export async function authenticate(req){
 const token=(req.headers.authorization||'').replace(/^Bearer /,'');
 if(!token)return null;
 let payload;try{payload=jwt.verify(token,process.env.JWT_SECRET,{algorithms:['HS256']});}catch{return null;}
 const session=await Session.findOne({_id:payload.sid,user_id:payload.sub,expires:{$gt:new Date()}}).lean();
 if(!session)return null;req.sessionId=session._id;const user=await User.findById(session.user_id).lean();return user&&!user.suspended?user:null;
}
