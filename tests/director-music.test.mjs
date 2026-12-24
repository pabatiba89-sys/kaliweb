import test from 'node:test';
import assert from 'node:assert/strict';
import {musicBrief,musicFromMessage,musicMessage,genres} from '../src/directorMusic.js';
import {MUSIC_STYLES} from '../src/musicStyles.js';
import {flowInstruction} from '../src/directorFlows.js';

test('music choices follow the studio catalog and round-trip through history',()=>{
  assert.equal(genres.flatMap(g=>g.items).length,MUSIC_STYLES.length);
  for(const style of MUSIC_STYLES){
    const options={song:'lyrics',style:style.key,mood:'怀旧',tempo:'中速',instrument:'木吉他'};
    const message=musicMessage('原始需求',options);
    assert.ok(message.startsWith('原始需求\n\n'));
    assert.ok(message.endsWith('曲风='+style.label+'，情绪=怀旧，速度=中速，主奏乐器=木吉他'));
    assert.deepEqual(musicFromMessage(message),options);
  }
});
test('automatic settings do not force a genre or instruments',()=>{
  assert.equal(musicBrief({song:'instrumental'}),'方式=纯音乐');
  assert.equal(musicFromMessage('普通消息'),null);
  assert.match(flowInstruction('music',{song:'instrumental',instruction:''}),/纯音乐不要人声/);
});
