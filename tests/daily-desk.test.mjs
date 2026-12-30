import test from 'node:test';
import assert from 'node:assert/strict';
import {deskDay,deskSources,deskPicks,parseDesk} from '../src/dailyDesk.js';
const date='2026-12-30';
test('Shanghai rollover and source selection',()=>{
  assert.equal(deskDay(Date.parse('2026-12-29T16:00:00Z')),date);
  const pool=deskSources(['新一代人工智能产品','新一代人工智能产品','外贸订单迎来新变化','消费品牌开设门店','内容创作者谈发布会','跨境游持续升温的新消息','今日智能体新产品'].map((title,i)=>({source:'媒体'+(i%3),title,url:'javascript:alert(1)',publishedAt:i===6?'2026-12-29':date})),date);
  assert.equal(pool.length,4);assert.ok(pool.every(x=>!x.url));
  const cards=deskPicks(pool,date,'外贸');
  assert.equal(cards.length,3);
  assert.match(cards[0].source.title,/外贸/);
  assert.equal(new Set(cards.map(x=>x.source?.source)).size,3);
});
test('offline samples and AI response validation',()=>{
  const cards=deskPicks([],date);
  assert.equal(cards.length,3);assert.ok(cards.every(x=>!x.source));
  const data=cards.map((x,i)=>({...x,sourceIndex:i,source:{url:'fake'}}));
  assert.throws(()=>parseDesk('[]',[]));
  const results=parseDesk(JSON.stringify(data),[{title:'test'}]);
  assert.equal(results[0].source.title,'test');assert.ok(!results[1].source);
});
