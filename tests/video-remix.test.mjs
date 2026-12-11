import test from 'node:test';
import assert from 'node:assert/strict';
import { parseVideoShare, remixTranscript, remixVideoDraft, mergeRemixHistory, remixStage } from '../src/videoRemix.js';
test('extracts a single supported share URL without accepting lookalike hosts', () => {
 for (const [text, platform] of [['分享 https://v.douyin.com/abc/。','douyin'],['https://v.kuaishou.com/abc','kuaishou'],['https://vm.tiktok.com/test/','tiktok'],['https://youtu.be/abc?t=2','youtube'],['https://www.youtube.com/shorts/abc','youtube']]) assert.equal(parseVideoShare(text).platform, platform);
 for (const text of ['https://douyin.com.evil.test/x','https://localhost/a','https://evil.test@douyin.com/a','https://douyin.com:8443/a','file:///tmp/video.mp4','https://youtu.be/a https://youtu.be/b','no video']) assert.throws(() => parseVideoShare(text));
});
test('uses actual transcripts or recognized words, never titles or descriptions', () => {
 assert.equal(remixTranscript({ title:'A catchy title', description:'A description' }), '');
 assert.equal(remixTranscript({ text:'spoken words', subtitle:[] }), 'spoken words');
 assert.equal(remixTranscript({ subtitle:[{ text:'你' },null,{ text:'好' }] }), '你好');
 assert.equal(remixTranscript({ text:'<!doctype html><body>error</body>' }), '');
});
test('hands reviewed text to normal avatar creation without provider identities or automatic submission', () => {
 const draft = remixVideoDraft(' 我的观点。正文 ', '新标题');
 assert.equal(draft.productionType,'oral'); assert.equal(draft.script,'我的观点。正文');
 assert.equal(draft.content,draft.script); assert.equal(draft.title,'新标题');
 for (const field of ['virtualmanId','speakerId','autoGenerate','autoSubmit','id']) assert.equal(draft[field],undefined);
 assert.throws(() => remixVideoDraft('')); assert.throws(() => remixVideoDraft('a'.repeat(3601)));
});

test('cloud refresh retains unsaved edits and pending retry identities without mixing local uploads', () => {
 const saved = [
  {id:'pending',kind:'link',sourceKey:'https://youtu.be/a:en-US',text:'',status:'processing'},
  {id:'edited',kind:'link',dirty:true,text:'My unsaved correction',title:'',status:'succeeded'},
  {id:'upload',kind:'upload',text:'Local audio transcript',status:'succeeded'}
 ];
 const remote = [
  {task_id:'pending',source_url:'https://youtu.be/a',status:'failed',error_msg:'Unavailable',stage:'failed'},
  {task_id:'edited',status:'succeeded',edited_text:'Old cloud correction',edited_title:'Old title',transcript:'Original'}
 ];
 const records=mergeRemixHistory(remote,saved);
 assert.equal(records[0].sourceKey,saved[0].sourceKey);
 assert.equal(records[0].status,'failed');assert.equal(records[0].errorMsg,'Unavailable');
 assert.equal(records[1].text,'My unsaved correction');assert.equal(records[1].title,'');
 assert.equal(records[1].original,'Original');assert.equal(records[1].dirty,true);
 assert.equal(records[2].kind,'upload');assert.equal(saved[0].status,'processing');
});
test('a saved empty script stays empty after cloud refresh and progress follows terminal status', () => {
 const [record]=mergeRemixHistory([{task_id:'empty',edited_text:'',edited_title:'',transcript:'Original words',title:'Original title',status:'succeeded'}],[]);
 assert.equal(record.text,'');assert.equal(record.title,'');assert.equal(record.original,'Original words');
 assert.equal(remixStage({status:'processing',stage:'queued'}),'等待处理');
 assert.equal(remixStage({status:'processing',stage:'recognizing'}),'正在识别字幕…');
 assert.equal(remixStage({status:'failed',stage:'recognizing'}),'提取失败');
 assert.equal(remixStage({status:'succeeded',stage:'claimed'}),'提取完成');
});

test('an older cloud snapshot does not discard a newly submitted pending task or unsynced script', () => {
 const pending={id:'new',kind:'link',status:'processing',text:''};
 const dirty={id:'dirty',kind:'link',status:'succeeded',text:'Unsynced script',dirty:true};
 assert.deepEqual(mergeRemixHistory([], [pending,dirty]),[pending,dirty]);
});

test('web step reader handles heartbeats and split transcript events without treating disconnect as completion', async () => {
 const { readRemixStep }=await import('../src/videoRemix.js');
 const encoder=new TextEncoder();let heartbeats=0;
 const chunks=[': connected\r','\n\r\n: heartbeat\n\n','event: res','ult\ndata: {"task_id":"remix-1","status":"succeeded","transcript":"','真实口播"}\n\n'];
 const response=new Response(new ReadableStream({start(controller){for(const chunk of chunks)controller.enqueue(encoder.encode(chunk));controller.close();}}),{headers:{'content-type':'text/event-stream'}});
 const data=await readRemixStep(response,()=>heartbeats++);
 assert.equal(data.transcript,'真实口播');assert.equal(heartbeats,chunks.length);
 await assert.rejects(()=>readRemixStep(new Response(': heartbeat\n\n',{headers:{'content-type':'text/event-stream'}})));
 await assert.rejects(()=>readRemixStep(new Response('event: error\ndata: {"message":"Try history"}\n\n',{headers:{'content-type':'text/event-stream'}})),/Try history/);
});
test('web step reader accepts an already completed task and rejects HTTP errors', async()=>{
 const { readRemixStep }=await import('../src/videoRemix.js');
 assert.equal((await readRemixStep(Response.json({code:200,data:{task_id:'done',status:'succeeded'}}))).task_id,'done');
 await assert.rejects(()=>readRemixStep(Response.json({msg:'Not your task'},{status:404})),/Not your task/);
});

test('hashtags are split from the title and carried into the avatar draft without altering speech', async () => {
 const {remixDraftFields, normalizeRemixTopics}=await import('../src/videoRemix.js');
 const fields=remixDraftFields({title:'下一个风口，是实体店+AI！ #AI #智能体 #AI #商业认知',text:'口播原文'});
 assert.equal(fields.title,'下一个风口，是实体店+AI！');
 assert.equal(fields.topic,'#AI #智能体 #商业认知');
 const draft=remixVideoDraft(fields.text,fields.title,fields.topic);
 assert.equal(draft.topic,fields.topic);assert.equal(draft.script,'口播原文');
 assert.equal(normalizeRemixTopics('AI，智能体 #AI'),'#AI #智能体');
 assert.equal(remixDraftFields({title:'标题 #AI',topic:''}).topic,'');
 const [record]=mergeRemixHistory([{task_id:'topic',title:'标题 #AI',status:'succeeded',transcript:'原文'}],[{id:'topic',kind:'link',topic:'#我的话题',text:'原文'}]);
 assert.equal(record.topic,'#我的话题');
});
