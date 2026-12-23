import test from 'node:test';
import assert from 'node:assert/strict';
import {currentPlan} from '../src/directorAgent.js';
import {buildSettings} from '../src/directorFlows.js';
import {modelSelection,resolveSelection,selectionInstruction} from '../src/directorSelection.js';

const original='数字人选择啸岳，多个就选第一个； 声音用啸岳， 其他随机';
const tag=x=>'<资产选择>'+JSON.stringify(x)+'</资产选择>';
const batch=modelSelection(tag({action:'select',human:'啸岳',voice:'啸岳',random:true}));
const load=async (k,{page})=>{
  if(k==='voice'&&page===1)return {items:[{id:4,title:'别人'}],more:true,cursor:'next'};
  return {items:[1,2].map(id=>({id,title:'啸岳'+id,audioUrl:'demo'}))};
};
test('multiple selections follow library order, voice on page 2, randomized defaults',async()=>{
  assert.deepEqual(batch.names,{human:'啸岳',voice:'啸岳'});
  const {next,issues}=await resolveSelection(load,batch,buildSettings('oral'),{},()=>0.99);
  assert.deepEqual(issues,[]);
  assert.deepEqual([next.human.id,next.voice.id,next.videoTemplate.id,next.music.id],[1,1,2,2]);
  assert.equal(next.material,undefined);
});
test('never substitute a random voice or old voice for missing requested name',async()=>{
  const {next,issues}=await resolveSelection((k,q)=>k==='voice'?{items:[]}:load(k,q),batch,buildSettings('oral',{music:'off'}),{voice:{id:3}});
  assert.equal(next.voice,undefined);
  assert.equal(next.music.audioUrl,'demo');
  assert.equal(issues[0].key,'voice');
});
test('model chooses a filtered ordinal using real metadata',async()=>{
  const intent=modelSelection(tag({action:'select',voice:{by:'tag',query:'女',index:2}}));
  const result=await resolveSelection(async()=>({items:['male','female','女声'].map((meta,i)=>({id:i+1,meta}))}),intent,buildSettings('oral'),{});
  assert.equal(result.next.voice.id,3);
});
test('only whitelisted typed actions and complete tags can execute',()=>{
  for(const value of [{url:'x'},{human:'x',submit:true},{action:'pay'},{action:'list',kind:'unknown'},
    {action:'pick',index:0},{voice:{index:-1}},{mode:'mix',human:'x'},{random:'true'},{human:{query:'a',id:3}}])
    assert.equal(modelSelection(tag(value)),null);
  assert.equal(modelSelection(tag({voice:'test'})+tag({voice:'other'})),null);
  assert.equal(modelSelection('<资产选择>{'),null);
  assert.equal(modelSelection(tag({action:'review'})).action,'review');
  assert.equal(modelSelection(tag({action:'list',kind:'music'})).kind,'music');
});
test('context references need no repeated literal and cannot expose asset records',()=>{
  const reply=tag({action:'select',human:'啸岳',voice:'啸岳',random:true});
  const source='还是让刚才那位来，其余你看着办';
  assert.equal(currentPlan([{role:'assistant',content:'<制作稿 类型="oral">口播</制作稿>'},{role:'user',content:source},{role:'assistant',content:reply}]).script,'口播');
  const prompt=selectionInstruction({mode:'oral',assets:{voice:{url:'secret-url'}},picker:{kind:'human'},hasScript:true});
  assert.doesNotMatch(prompt,/secret-url/);
  assert.match(prompt,/openList/);
});
test('model request is independent of literal wording and length',async()=>{
  const {sendDirector}=await import('../src/directorLab.js');
  const restore=global.fetch;
  try{
    for(const content of [original,'Have the same person narrate it too','按前面说的办'.repeat(120)]){
      let reply='';
      global.fetch=async(url,req)=>{
        const {messages}=JSON.parse(req.body);
        assert.equal(messages[1].content,content);
        assert.match(messages[0].content,/资产选择/);
        const frames=[{choices:[{delta:{content:tag({voice:'啸岳'})}}]},{type:'metadata',conversation_id:1}];
        return new Response(frames.map(x=>'data: '+JSON.stringify(x)+'\n\n').join('')+'data: [DONE]\n\n',{headers:{'Content-Type':'text/event-stream'}});
      };
      await sendDirector({content,token:'mock',instruction:selectionInstruction({assets:{}}),onText:s=>reply+=s,onSaved:()=>{}});
      assert.equal(modelSelection(reply).names.voice,'啸岳');
    }
  }finally{global.fetch=restore;}
});
test('selected human can provide the voice name privately and review fills required gaps',async()=>{
  const action=modelSelection(tag({action:'review',voice:{from:'human'}}));
  const {next}=await resolveSelection(load,action,buildSettings('oral'),{human:{title:'啸岳',id:9}});
  assert.equal(next.human.id,9);
  assert.equal(next.voice.id,1);
  assert.equal(next.videoTemplate.id,1);
  assert.equal(modelSelection(tag({voice:{from:'url'}})),null);
});
