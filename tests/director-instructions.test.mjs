import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareInstructions,instructionMatches} from '../src/directorInstructions.js';
import {sendDirector} from '../src/directorLab.js';
const request='调用老陆的指令集，进行创作';
const list=[{id:'1',name:'老陆·平民商学院',instructions:'从真实案例切入，算一笔账'},{id:'2',name:'别的创作助手',instructions:'无关内容'}];
const tools={instructionSets:async()=>list,instructionText:async item=>item.instructions};
test('abbreviated reference loads actual instructions into the current chat request',async()=>{
  const result=await prepareInstructions(tools,request);
  assert.deepEqual(result.item,{id:'1',name:list[0].name});
  const old=global.fetch;
  try{
    global.fetch=async(url,req)=>{
      assert.equal(url,'/api/chat');
      const body=JSON.parse(req.body);
      assert.equal(body.conversation_id,12);
      assert.match(body.messages[0].content,/算一笔账/);
      assert.doesNotMatch(body.messages[0].content,/无关内容/);
      assert.equal(body.messages[1].content,request);
      return new Response('data: {"type":"metadata","conversation_id":12}\n\ndata: [DONE]\n\n',{headers:{'content-type':'text/event-stream'}});
    };
    await sendDirector({id:12,token:'mock',content:request,instruction:result.instruction,onSaved:()=>{}});
  }finally{global.fetch=old;}
});
test('ambiguous and missing references do not invent a persona',async()=>{
  const second={id:'3',name:'老陆商业评论'};
  assert.equal(instructionMatches(request,[...list,second]).length,2);
  assert.equal(instructionMatches(request,[...list,{id:'4',name:'老陆'}])[0].id,'4');
  assert.equal((await prepareInstructions(tools,'调用小许的指令集，进行创作')).options.length,2);
  await assert.rejects(prepareInstructions({...tools,instructionText:async()=>''},request),/未发送/);
});
test('follow-ups refresh the selected resource and fresh chats are isolated',async()=>{
  const {item}=await prepareInstructions(tools,request);
  assert.match((await prepareInstructions(tools,'改短',item)).instruction,/算一笔账/);
  assert.equal((await prepareInstructions({},'改短')).instruction,'');
  assert.equal((await prepareInstructions({},'取消指令集',item)).clear,true);
  await assert.rejects(prepareInstructions({...tools,instructionSets:async()=>[]},'改短',item),/不可用/);
});
test('default set enters only the first system message, refreshed on new and continuing turns',async()=>{
  const old=global.fetch;
  const sent=[];
  const active={id:'1',name:'默认助手'};
  let revision=0;
  const catalog={...tools,instructionSets:async()=>[{...active,instructions:'保持原格式\n第'+(++revision)+'版'}]};
  try{
    global.fetch=async(_,req)=>{
      sent.push(JSON.parse(req.body));
      return new Response('data: {"type":"metadata","conversation_id":32}\n\ndata: [DONE]\n\n',{headers:{'content-type':'text/event-stream'}});
    };
    for(const [id,content] of [[null,'写一段口播'],[32,'继续按默认指令集改短']]){
      const {instruction}=await prepareInstructions(catalog,content,active);
      await sendDirector({token:'mock',id,content,instruction,onText:()=>{},onSaved:()=>{}});
    }
    for(const [i,body] of sent.entries()){
      assert.deepEqual(body.messages.map(x=>x.role),['system','user']);
      assert.ok(body.messages[0].content.includes('保持原格式\n第'+(i+1)+'版'));
      assert.doesNotMatch(body.messages[1].content,/保持原格式/);
    }
    assert.equal(sent.length,2);
    assert.equal(sent[1].conversation_id,32);
  }finally{global.fetch=old;}
});
test('short instruction references bind the requested author before drafting a policy topic',async()=>{
  const question='根据老陆的指令，进行创作，主题是 AI 法案';
  const other={id:'2',name:'其他助手'};
  const result=await prepareInstructions(tools,question,other);
  assert.equal(result.item.id,'1');
  assert.match(result.instruction,/算一笔账/);
  assert.match(result.instruction,/不展示需求问卷/);
  for(const prefix of ['按','按照','依据','参考','用']){
    assert.equal(instructionMatches(prefix+'老陆的指令，主题是 AI 法案',list)[0].id,'1');
  }
  const extra={id:'3',name:'老陆商业评论'};
  const duplicate={...tools,instructionSets:async()=>[...list,extra]};
  assert.equal((await prepareInstructions(duplicate,question,result.item)).item.id,'1');
  assert.equal((await prepareInstructions(duplicate,question,null)).options.length,2);
  assert.equal((await prepareInstructions(tools,'介绍一下芯片指令架构')).item,null);
});
