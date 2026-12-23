import dotenv from 'dotenv';
import {fileURLToPath} from 'node:url';
import express from 'express';
import mongoose from 'mongoose';
import {connectDB} from './config/db.js';
import {User,Session,Event,Audit} from './models/index.js';
import {seedDemo} from './data/seed.js';
dotenv.config({path:fileURLToPath(new URL('../.env',import.meta.url))});
export async function startService(name,defaultPort,router){
 const key=name.toUpperCase().replaceAll('-','_')+'_PORT';
 const port=Number(process.env[key]||defaultPort);
 const app=express();app.use(express.json({limit:'100kb'}));
 app.get('/health',(req,res)=>res.status(mongoose.connection.readyState===1?200:503).json({service:name,status:mongoose.connection.readyState===1?'ok':'unavailable'}));
 app.use('/api',router);app.use((req,res)=>res.status(404).json({error:'Endpoint not found'}));
 app.use((err,req,res,next)=>{const status=err.code===11000?409:err.status||500;if(status>=500)console.error(err.message);res.status(status).json({error:err.code===11000?'Email already registered':status<500?err.message:'Internal server error'});});
 try{if(!process.env.JWT_SECRET||process.env.JWT_SECRET.length<32||process.env.JWT_SECRET.startsWith('replace-'))throw new Error('Set JWT_SECRET in server/.env');
 await connectDB();await Promise.all([User.init(),Session.init(),Event.init(),Audit.init()]);if(name==='event-service')await seedDemo();
 const server=app.listen(port,'127.0.0.1',()=>console.log(`${name}: http://127.0.0.1:${port}`));
 for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>server.close(async()=>{await mongoose.disconnect();process.exit(0)}));
 }catch(err){console.error(name+' startup failed:',err.message);await mongoose.disconnect();process.exit(1);}
}
