import test from 'node:test';
import assert from 'node:assert/strict';
import {candidates,knowledgeContent,readShelf,replaceShelf,shelf} from '../src/knowledge.js';
const items=candidates({story:'一个客户',lesson:'先确认范围'},[{answer:'原话保密'}]);
test('interview candidates always require both confirmation and permission',()=>{
  assert.equal(items.length,2);
  for(const flags of [{},{confirmed:true},{allowed:true}]){
    assert.throws(()=>knowledgeContent([{...items[0],...flags}],[items[0].id],''));
  }
});
test('only selected text is sent, never source transcripts or unrelated notes',()=>{
  const approved=items.map(i=>({...i,confirmed:true,allowed:true}));
  const content=knowledgeContent(approved,[items[1].id],'选题');
  assert.deepEqual(JSON.parse(content),{topic:'选题',references:[{type:'核心观点',text:'先确认范围',scene:''}]});
  assert.throws(()=>knowledgeContent(approved,[],''));
  assert.throws(()=>knowledgeContent(approved,[items[1].id],'a'.repeat(12001)));
});
test('account isolation, withdrawal and stale tab protection',()=>{
  const db=new Map();
  globalThis.localStorage={getItem:key=>db.get(key)??null,setItem:(key,value)=>db.set(key,value)};
  assert.throws(()=>readShelf(''));
  const old=replaceShelf('a',[],[{...items[0],confirmed:true,allowed:true}]);
  assert.deepEqual(readShelf('b'),[]);
  replaceShelf('a',old,items);
  assert.throws(()=>replaceShelf('a',old,old));
  assert.throws(()=>knowledgeContent(readShelf('a'),[items[0].id],''));
  db.set(shelf('a'),'{');
  assert.throws(()=>replaceShelf('a',[],items));
});
