// Development launcher: each service runs as a separate Node.js process.
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import dotenv from 'dotenv';
dotenv.config({path:fileURLToPath(new URL('./.env',import.meta.url))});
const names=['auth-service','user-service','event-service','booking-service','notification-service'];
const scripts=[...names.map(n=>`services/${n}/server.js`),'api-gateway/server.js'];
let stopping=false;const children=[];
function stop(code=0){if(stopping)return;stopping=true;for(const child of children)child.kill();process.exitCode=code;}
for(const script of scripts){const child=spawn(process.execPath,[fileURLToPath(new URL(script,import.meta.url))],{stdio:'inherit',env:process.env});children.push(child);child.on('error',()=>stop(1));child.on('exit',(code)=>{if(!stopping){console.error(script+' exited');stop(code||1);}});}
for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>stop());
