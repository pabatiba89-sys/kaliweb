import test from 'node:test';
import assert from 'node:assert/strict';
import { planEpisode } from '../src/lifeStoryPlan.js';
const scene = { kind:'video', prompt:'站台', narration:'那年',
  visual:{kind:'video', prompt:'站台', photo:'a', url:'v'},
  voice:{speaker:'me', narration:'那年', url:'s'} };
const states = (patch={}, project={}) => planEpisode({speaker:'me',photo:'a',scenes:[{...scene,...patch}],...project}).map(x=>x.state);
test('only regenerate affected tracks',()=>{
  assert.deepEqual(states(),['ready','ready']);
  for (const s of [states({prompt:'家'}),states({kind:'image'}),states({}, {photo:'b'})]) assert.deepEqual(s,['missing','ready']);
  for (const s of [states({narration:'后来'}),states({}, {speaker:'new'})]) assert.deepEqual(s,['ready','missing']);
});
test('never resubmit unresolved jobs',()=>{
  for(const status of ['submitting','uncertain','processing']) assert.deepEqual(states({visual:{status}}),[status==='processing'?'waiting':'check','ready']);
});

import { shotInputs, castNotes, shotState } from '../src/lifeStoryPlan.js';
const cast = [{id:'father',name:'爸爸',look:'蓝色工装',photo:'portrait',speaker:'fatherVoice'}];
const project = {cast,photo:'a',speaker:'me'};
test('on-screen person and narrator can differ, with independent fallback',()=>{
  const shot = {...scene,person:'father'};
  assert.deepEqual(shotInputs(project,shot), {speaker:'me',photo:'portrait',prompt:'站台\n出镜人物：爸爸 蓝色工装'});
  assert.deepEqual(planEpisode({...project,scenes:[shot,{...scene,narrator:'father'},scene]}).map(j=>j.state),['missing','ready','ready','missing','ready','ready']);
  assert.deepEqual(castNotes(cast),[{id:'father',name:'爸爸',look:'蓝色工装'}]);
});
test('only changed appearance needs a new visual, pending jobs stay visible',()=>{
  const shot = {...scene,person:'father',visual:{...scene.visual,...shotInputs(project,{...scene,person:'father'})}};
  const jobs = planEpisode({...project, scenes:[shot]});
  assert.equal(shotState(jobs),'已就绪');
  assert.equal(shotState(planEpisode({...project,cast:[{...cast[0],look:'白衬衣'}],scenes:[shot]})),'待补齐');
  assert.equal(shotState(planEpisode({...project,scenes:[{...shot,voice:{status:'uncertain'}}]})),'待核对');
});
