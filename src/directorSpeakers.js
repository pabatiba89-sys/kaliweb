const clean=value=>typeof value==='string'?value.trim():'';

export function nickname(info){
  const profiles=[info?.user,info?.user_info,info?.userInfo,info?.profile,info];
  for(const key of ['nickname','nickName','nick_name','displayName','display_name','name']){
    for(const profile of profiles){
      const name=clean(profile?.[key]);
      if(name)return name;
    }
  }
  return '';
}

const key=(scope,id)=>'director:speakers:1:'+scope+':'+id;
function read(scope,id){
  try{return scope&&id&&JSON.parse(localStorage.getItem(key(scope,id)))||{};}
  catch{return {};}
}

export function saveSpeaker(scope,meta,assistant,fallbackRound){
  const id=meta.conversation_id;
  const round=Number(meta.round_no)||fallbackRound;
  if(!scope||!id||!Number.isSafeInteger(round)||round<1)return;
  try{
    const names=read(scope,id);
    localStorage.setItem(key(scope,id),JSON.stringify({...names,[round]:clean(assistant?.name)||'系统'}));
  }catch{/* In-memory messages still carry the name. */}
}

function instructionName(row){
  return clean(row?.instruction_set_name)||clean(row?.instructionSetName)||
    clean(row?.instructionSetTitle)||clean(row?.instruction_set?.name);
}

export function restoreSpeakers(messages,scope,id,rounds){
  const saved=read(scope,id);
  const byRound=new Map((Array.isArray(rounds)?rounds:[]).map(r=>[Number(r?.round_no),instructionName(r)]));
  let index=0;
  return messages.map(row=>{
    if(row.role!=='assistant')return row;
    index++;
    const round=Number(row.round_no)||index;
    const speaker=instructionName(row)||byRound.get(round)||clean(saved[round])||'系统';
    return {...row,speaker};
  });
}
