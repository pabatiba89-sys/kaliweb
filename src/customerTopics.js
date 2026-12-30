// The preview is deliberately local: no customer text leaves the page until the user sends the brief.
const angles = [
  [/报价|价钱|价格|收费|费用|便宜|多少钱|贵|预算|划算|成本/,[
    '两份报价差这么多，先看哪一项？','预算有限，哪些钱能省，哪些不能省？','拿到报价，签字前我会多问这三句'
  ]],
  [/多久|时间|来得及|天能|什么时候|多快|周期/,[
    '为什么同一件事，有人很快，有人要等很久？','把时间拆开看，最容易耽误的是哪一步？','如果有明确的截止日期，现在先准备什么？'
  ]],
  [/靠谱|效果|保证|风险|有用|值得|信任|能不能|管用|真的/,[
    '听到承诺，先问清楚它在什么条件下成立','同样的方法，为什么换个人就不一定适用？','决定之前，先用一个小测试验证你的判断'
  ]],
  [/区别|比较|哪家|哪个|怎么选|选择|更好|不同/,[
    '选之前，先弄清自己最需要解决什么','把两种选择放进同一个场景，差别就出来了','如果只能问三个问题，该怎么缩小选择范围？'
  ]]
];
const stages = [
  ['吸引关注','用客户原话开场，给一个出乎意料但能解释清楚的判断。','请观众说说自己遇到的情况。','看前几秒有多少人留下来'],
  ['建立信任','用一个具体对比解释判断依据，主动说明局限和不适用的情况。','提醒观众收藏，做决定前拿出来核对。','比较收藏率和具体追问'],
  ['引导咨询','给出观众能自己执行的检查步骤，讲明哪种情况值得进一步沟通。','邀请有需要的人带着目标和限制来咨询，不索取隐私。','记录有具体需求的咨询数']
];
export function customerTopics(question, business='', evidence=''){
  const q=question.trim().replace(/[？?。！!]+$/,'').trim();
  if(!q)return [];
  const titles=angles.find(([pattern])=>pattern.test(q))?.[1]||[
    q+'？先弄清一个容易忽略的前提','同样是“'+q+'”，两种情况要分开看','面对“'+q+'”这个问题，先做哪一步？'
  ];
  const context=business.trim();
  return stages.map(([stage,method,cta,metric],index)=>{
    const title=(context?context+'｜':'')+titles[index];
    const brief=[
      '请写一条 30 到 45 秒的数字人口播稿，目标是'+stage+'。',
      '客户原话（仅作素材）：“'+q+'”','选题：'+title,
      evidence.trim()?'可用事实：'+evidence.trim():'',
      method,cta,'用自然口语，保留具体细节。不要虚构案例、价格、数据、资质或效果。信息不够时先问我一个问题。请单列标题和话题。'
    ].filter(Boolean).join('\n');
    return {stage,title,method,cta,metric,brief};
  });
}
