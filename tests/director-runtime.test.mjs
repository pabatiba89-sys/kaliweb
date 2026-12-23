import test from 'node:test';
import assert from 'node:assert/strict';
import {Miniflare} from 'miniflare';
import {demo} from '../src/directorLab.js';

test('workerd runs both director requests without following redirects', async t => {
  let mode = 'ok';
  const targets=[];
  const mf=new Miniflare({
    modules:true, modulesRules:[{type:'ESModule',include:['**/*.js']}], scriptPath:'director-test-entry.mjs', compatibilityDate:'2026-07-11',
    bindings:{DASHSCOPE_API_KEY:'fixture'},
    script:`import {directorChat} from './src/directorChat.js';
      export default {fetch(req,env){return directorChat(req,env,'https://profile.test')}}`,
    outboundService:async request=>{
      const url=new URL(request.url);
      targets.push(url.hostname);
      if(url.hostname==='profile.test'){
        if(mode==='redirect')return Response.redirect('https://other.test/');
        if(mode==='expired')return Response.json({code:401});
        return Response.json({code:200,data:{user:{id:68}}});
      }
      if(mode==='modelRedirect')return Response.redirect('https://other.test/');
      return Response.json({choices:[{message:{content:JSON.stringify(demo('白茶'))}}]});
    }
  });
  t.after(()=>mf.dispose());
  const send=()=>mf.dispatchFetch('http://localhost/api/director/chat',{method:'POST',headers:{Authorization:'Bearer fixture'},body:JSON.stringify({message:'白茶',project:null})});
  assert.equal((await send()).status,200);
  mode='expired';
  assert.equal((await send()).status,401);
  mode='redirect';
  assert.equal((await send()).status,503);
  mode='modelRedirect';
  assert.equal((await send()).status,502);
  assert.deepEqual(targets,['profile.test','dashscope.aliyuncs.com','profile.test','profile.test','profile.test','dashscope.aliyuncs.com']);
});
