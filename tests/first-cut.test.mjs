import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCut,sampleCut} from '../src/firstCut.js';
import {videoDraft} from '../src/interview.js';
test('each of eight script choices passes a separate title and three spoken sections',()=>{
  const cut=parseCut(JSON.stringify(sampleCut));
  for(let n=0;n<8;n++){
    const script=cut.pairs.map((pair,i)=>pair[(n>>i)&1]).join('\n');
    const draft=videoDraft({...cut,script});
    assert.equal(draft.script,script);
    assert.equal(draft.title,cut.title);
    assert.equal(draft.productionType,'oral');
  }
});
test('invalid suggestions cannot replace a complete draft',()=>{
  for(const pairs of [[],null,[['bad']],sampleCut.pairs.map(()=>['a','a'])]){
    assert.throws(()=>parseCut(JSON.stringify({...sampleCut,pairs})));
  }
});
