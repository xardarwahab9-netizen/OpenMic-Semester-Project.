import http from 'node:http';
import dotenv from 'dotenv';
import {fileURLToPath} from 'node:url';
dotenv.config({path:fileURLToPath(new URL('../.env',import.meta.url))});
export const ports={auth:Number(process.env.AUTH_SERVICE_PORT||3002),user:Number(process.env.USER_SERVICE_PORT||3003),event:Number(process.env.EVENT_SERVICE_PORT||3004),booking:Number(process.env.BOOKING_SERVICE_PORT||3005),notification:Number(process.env.NOTIFICATION_SERVICE_PORT||3006)};
import {route} from './routing.js';

const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
export function createGateway(){return http.createServer(async(req,res)=>{const path=new URL(req.url,'http://localhost').pathname;
 if(path==='/api/health'){const checks=await Promise.all(Object.entries(ports).map(async([name,port])=>{try{const r=await fetch(`http://127.0.0.1:${port}/health`,{signal:AbortSignal.timeout(2000)});return [name,r.ok?'ok':'unavailable'];}catch{return [name,'unavailable'];}}));const services=Object.fromEntries(checks),ok=checks.every(([,v])=>v==='ok');return json(res,ok?200:503,{status:ok?'ok':'starting',database:'MongoDB',services});}
 const service=route(path);if(!service)return json(res,404,{error:'Endpoint not found'});
 const upstream=http.request({hostname:'127.0.0.1',port:ports[service],path:req.url,method:req.method,headers:{...req.headers,host:'127.0.0.1:'+ports[service]}},r=>{res.writeHead(r.statusCode,{...r.headers,'Cache-Control':'no-store'});r.pipe(res);});
 upstream.setTimeout(15000,()=>upstream.destroy(new Error('timeout')));upstream.on('error',()=>{if(!res.headersSent)json(res,503,{error:service+' service unavailable'});else res.destroy();});req.on('aborted',()=>upstream.destroy());req.pipe(upstream);
 });}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])createGateway().listen(Number(process.env.PORT||3001),'127.0.0.1',()=>console.log('API Gateway ready on '+(process.env.PORT||3001)));
