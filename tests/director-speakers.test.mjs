import test from 'node:test';
import assert from 'node:assert/strict';
import {nickname,saveSpeaker,restoreSpeakers} from '../src/directorSpeakers.js';

test('prefer nickname, never substitute phone or login email',()=>{
  assert.equal(nickname({name:'姓名',user_info:{nickName:'啸岳'}}),'啸岳');
  assert.equal(nickname({nickname:'  老岳 '}),'老岳');
  assert.equal(nickname({phone:'123',email:'example@example.com'}),'');
});
test('turn names survive switching sets, remain scoped, and support server metadata',()=>{
  const store=new Map();
  const before=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)
  }});
  try{
    const rows=Array.from({length:3},()=>[{role:'user'},{role:'assistant'}]).flat();
    const names=(scope,id,rounds)=>restoreSpeakers(rows,scope,id,rounds).filter(r=>r.role==='assistant').map(r=>r.speaker);
    for(const [i,name] of ['老陆',null,'刘老师'].entries()){
      saveSpeaker('a',{conversation_id:8,round_no:i+1},name?{name,instructions:'private'}:null);
    }
    assert.deepEqual(names('a',8),['老陆','系统','刘老师']);
    assert.deepEqual(names('b',8),['系统','系统','系统']);
    assert.deepEqual(names('a',9),['系统','系统','系统']);
    assert.equal(names('a',8,[{round_no:1,instruction_set_name:'历史署名'}])[0],'历史署名');
    assert.ok(![...store.values()].join('').includes('private'));
  }finally{
    if(before)Object.defineProperty(globalThis,'localStorage',before);
    else delete globalThis.localStorage;
  }
});
