import test from 'node:test';
import assert from 'node:assert/strict';
import {customerTopics} from '../src/customerTopics.js';

test('customer question previews use three separate goals and measurable follow-up',()=>{
  assert.deepEqual(customerTopics(' ？'),[]);
  const ideas=customerTopics('贵在哪里？','口播视频','包含两次改稿');
  assert.equal(ideas.length,3);
  for(const key of ['stage','title','metric','cta'])assert.equal(new Set(ideas.map(x=>x[key])).size,3);
  for(const idea of ideas){
    assert.match(idea.title,/口播视频/);
    assert.match(idea.brief,/包含两次改稿/);
    assert.match(idea.brief,/贵在哪里/);
    assert.ok(idea.brief.includes(idea.cta));
  }
});
test('questions about timing, trust, choosing and other topics produce different outlines',()=>{
  assert.match(customerTopics('多久完成')[0].title,/快/);
  assert.match(customerTopics('效果如何')[0].title,/条件/);
  assert.match(customerTopics('怎么选')[1].title,/场景/);
  assert.match(customerTopics('下雨怎么办')[2].title,/下雨/);
});
