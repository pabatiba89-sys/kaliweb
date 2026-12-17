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

import {lifeService, lifeNotes, songBody, tracksOf} from '../src/lifeMusicService.js';
import {mvShotIndex} from '../src/lifeStoryPlan.js';
test('music includes the current interview answer, never sends the voice-over speaker or model',()=>{
  assert.equal(lifeNotes({experience:'童年',questions:['在哪里？'],answer:'海边'}),'童年\n\n在哪里？\n\n海边');
  const draft = {title:'夏天',style:'民谣',lyrics:'旧车站',speaker:'tts',model:'x'};
  const body = songBody(draft);
  assert.equal(body.prompt,draft.lyrics);
  assert.equal(body.model,undefined);
  assert.equal(body.voiceId,undefined);
  assert.equal(songBody({...draft,voiceId:'sing'}).voiceId,'sing');
  assert.throws(()=>songBody({...draft,lyrics:'长'.repeat(5001)}));
});
test('song version and MV job stay paired',async()=>{
  const calls=[];
  const service=lifeService({apiFetch:async(path,options)=>{
    calls.push([path,options]);
    return {ok:true,data:{task_id:'mv/1',status:'succeeded'}};
  },normalizeMusicVideo:value=>value});
  const versions=tracksOf({taskId:'abc',raw:{request:{prompt:'旧歌词'}},tracks:[1,2].map(i=>({id:i,audioId:'music-'+i,audioUrl:'audio'+i}))});
  assert.equal(versions[1].lyrics,'旧歌词');
  const id=await service.video(versions[1],'歌名','作者');
  assert.deepEqual(calls[0][1].body,{taskId:'abc',audioId:'music-2',title:'歌名',author:'作者'});
  await service.lookup(versions[1],id);
  assert.equal(calls[1][0],'/api/music/video/tasks/mv%2F1');
  await service.lookup(versions[1]);
  assert.equal(calls[2][0],'/api/music/video/by-music/music-2');
});
test('MV spans full track and holds last frame at end',()=>{
  assert.deepEqual([0,9.99,10,20,30].map(t=>mvShotIndex(t,30,3)),[0,0,1,2,2]);
});

import {quickPayload,quickResult} from '../src/lifeQuick.js';
test('one photo and one paragraph drive both quick routes',()=>{
  const input={photo:'https://example.org/a.png',text:'在海边'};
  const video=quickPayload({...input,mode:'story'});
  assert.equal(video.first_frame_url,input.photo);
  assert.equal(video.generate_audio,true);
  assert.equal(video.duration,10);
  for(const mode of ['music','mv']){
    const body=quickPayload({...input,mode});
    assert.deepEqual(body.image_urls,[input.photo]);
    assert.equal(body.customMode,false);
    assert.match(body.prompt,/在海边/);
  }
  assert.throws(()=>quickPayload({...input,text:' '}));
});
test('quick MV selects first usable version and polling never submits a job',async()=>{
  const song=async()=>({taskId:'1',status:{key:'success'},tracks:[{audioUrl:'preview'}, {audioId:'two',audioUrl:'b'}]});
  const next=await quickResult({stage:'music',mode:'mv',id:'1'},{song});
  assert.equal(next.stage,'next');
  assert.equal(next.track.audioId,'two');
  const failed=await quickResult({stage:'mv',mode:'mv',id:'2'},{lookup:async()=>({status:{key:'failed'}})});
  assert.equal(failed.stage,'failed');
});
