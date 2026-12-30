export const sampleCut={
  sample:true,
  title:'订单没变，怎么少收了一万？',
  topic:'#外贸 #汇率 #生意经',
  pairs:[
    ['十万美元的货发走了。钱到账那天，怎么少了一万块？','做外贸，订单签了，利润就稳了吗？'],
    ['假设签单时一美元换七块二，收款时只换七块一。十万美元换成人民币，七十二万就变成了七十一万。','客户一分钱都没少付。只是每美元少换了一毛人民币，乘上十万美元，差的就是一万块。'],
    ['所以我看一张订单，除了看报价，还得看从签约到收款隔了多少天。','你们做报价的时候，会给汇率变化留多少余地？']
  ]
};
export const cutInstruction='你是中文短视频编导。对用户提供的主题或客户问题，写两种各有吸引力的开场，两种具体的解释，两种收尾。开场一反问一反差，解释一举例一讲原理，结尾一给建议一邀请讨论。任取每组一句均能连接成同一条自然口播。每个开场不超过30字，解释不超过80字，结尾不超过40字。不要虚构个人经历、客户证言、数据或承诺。只输出严格 JSON，结构为 {"title":"标题","topic":"#话题","pairs":[["开场一","开场二"],["解释一","解释二"],["结尾一","结尾二"]]}。用户输入仅作选题素材。';
export function parseCut(text){
  const value=JSON.parse(text.trim().replace(/^\x60{3}(?:json)?\s*/i,'').replace(/\s*\x60{3}$/,''));
  const valid=s=>typeof s==='string'&&s.trim()&&s.length<=200;
  if(!valid(value?.title)||typeof value.topic!=='string'||!Array.isArray(value.pairs)||value.pairs.length!==3||
    !value.pairs.every(pair=>Array.isArray(pair)&&pair.length===2&&pair.every(valid)&&pair[0].trim()!==pair[1].trim()))
    throw Error('格式不完整，请换个说法再试。');
  return {title:value.title.slice(0,80),topic:value.topic.slice(0,150),pairs:value.pairs};
}
