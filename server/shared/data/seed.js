import {Event} from '../models/index.js';
import {events,slots} from './demo.js';
export async function seedDemo(){
 if(process.env.OPENMIC_DEMO==='0')return;
 for(const [i,e] of events.entries()){
 const d=new Date();d.setDate(d.getDate()+i);
 const date=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 await Event.updateOne({_id:'demo-'+(i+1)},{$setOnInsert:{owner:'demo',title:e[0],date,time:['19:30','18:00','21:00','17:00','20:00'][i],count:e[5],mins:5,venue:e[1],category:e[3],slots:Array.from({length:e[5]},(_,j)=>({number:j+1,name:j<e[4]?(slots[j]?.name||'Sample performer '+(j+1)):'',act:j<e[4]?(slots[j]?.act||e[3]):'',user_id:null,checked:0})),waitlist:[]}},{upsert:true});
 }
}
