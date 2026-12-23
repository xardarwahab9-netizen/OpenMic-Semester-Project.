import mongoose from 'mongoose';
const {Schema}=mongoose;
const options={versionKey:false};
const slot=new Schema({number:Number,name:{type:String,default:''},act:{type:String,default:''},user_id:{type:String,default:null},checked:{type:Number,default:0}},{_id:false});
const waiting=new Schema({user_id:String,created:Number},{_id:false});
export const User=mongoose.model('User',new Schema({_id:String,email:{type:String,unique:true,required:true},name:String,role:{type:String,enum:['Performer','Host','Admin']},password:String,bio:{type:String,default:''},suspended:{type:Boolean,default:false},venueSettings:{type:Object,default:{}}},options));
export const Session=mongoose.model('Session',new Schema({_id:String,user_id:String,expires:{type:Date,index:{expires:0}}},options));
export const Event=mongoose.model('Event',new Schema({_id:String,owner:String,title:String,date:String,time:String,count:Number,mins:Number,venue:String,category:String,status:{type:String,enum:['draft','published','live','ended'],default:'published'},slots:[slot],waitlist:[waiting]},options));
export const Audit=mongoose.model('Audit',new Schema({actor:String,action:String,target:String,created:String},options));
