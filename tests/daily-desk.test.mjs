import test from 'node:test';
import assert from 'node:assert/strict';
import {deskDay,deskSources,deskCandidates,parseDesk,verifiedEdition} from '../src/dailyDesk.js';
const date='2026-12-30';
const ai=Array.from({length:3},(_,i)=>({label:'目标'+i,title:'选题'+i,script:'模型返回的正文'.repeat(6)+i,why:'相关理由',topic:'#话题',follow:'追问',sourceIndex:i}));
test('sources are current, deduplicated and not restricted to prewritten verticals',()=>{
  assert.equal(deskDay(Date.parse('2026-12-29T16:00:00Z')),date);
  const pool=deskSources(['园林设计新展览','园林设计新展览','外贸订单迎来新变化','陶艺工作室开放','本周刺绣作品展','本周书画作品展'].map((title,i)=>({source:'媒体'+(i%3),title,url:'javascript:alert(1)',publishedAt:i===5?'2026-12-29':date})),date);
  assert.equal(pool.length,4);assert.ok(pool.every(x=>!x.url));
  const batch=deskCandidates(pool,'陶艺');
  assert.match(batch[0].title,/陶艺/);
  assert.equal(new Set(batch.slice(0,3).map(x=>x.source)).size,3);
  assert.deepEqual(deskCandidates([],''),[]);
});
test('only model output selects a story and references supplied sources',()=>{
  const data=ai.map(x=>({...x,source:{url:'fake'}}));
  const cards=parseDesk(JSON.stringify(data),[{title:'test'}]);
  assert.equal(cards[0].source.title,'test');assert.ok(!cards[1].source);
  assert.equal(cards[2].label,ai[2].label);assert.equal(cards[2].script,ai[2].script);
  for(const invalid of ['[]','bad',JSON.stringify([ai[0],ai[1],ai[0]])])assert.throws(()=>parseDesk(invalid,[]));
});
test('old sample caches cannot enter the AI workspace',()=>{
  assert.equal(verifiedEdition({cards:ai}),null);
  assert.equal(verifiedEdition({cards:ai,ai:true}),null);
  assert.equal(verifiedEdition({cards:ai,ai:true,conversationId:20}).conversationId,20);
});
