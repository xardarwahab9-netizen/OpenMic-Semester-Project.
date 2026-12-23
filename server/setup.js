import {existsSync,writeFileSync} from 'node:fs';import {randomBytes} from 'node:crypto';
if(!existsSync('.env')){writeFileSync('.env','MONGODB_URI=mongodb://127.0.0.1:27017/openmic\nPORT=3001\nOPENMIC_DEMO=1\nJWT_SECRET='+randomBytes(32).toString('hex')+'\n');console.log('Created .env; set your MongoDB Atlas URI.');}else console.log('.env already exists; unchanged.');
