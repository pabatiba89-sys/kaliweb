export function planEpisode(project) {
  const { scenes } = project;
  return scenes.flatMap((scene, index) => ['visual', 'voice'].map(slot => {
    const { speaker, photo, prompt } = shotInputs(project, scene);
    const task = scene[slot];
    const voice = slot === 'voice';
    const current = voice
      ? task?.speaker === speaker && task?.narration === scene.narration
      : task?.kind === scene.kind && task?.prompt === prompt && task?.photo === photo;
    const state = ['submitting', 'uncertain'].includes(task?.status) ? 'check'
      : task?.status === 'processing' ? 'waiting'
      : current && task?.url ? 'ready' : 'missing';
    return { scene, index, slot, state, kind: voice ? 'voice' : scene.kind };
  }));
}

export function shotInputs(project, scene) {
  const person = project.cast?.find(p => p.id === scene.person);
  const narrator = project.cast?.find(p => p.id === scene.narrator);
  return {
    speaker: narrator ? narrator.speaker : project.speaker,
    photo: person ? person.photo : project.photo,
    prompt: person ? scene.prompt + '\n出镜人物：' + person.name.trim() + ' ' + person.look.trim() : scene.prompt,
  };
}

export function castNotes(cast = []) {
  return cast.filter(p => p.name.trim()).map(({id, name, look}) => ({id, name, look}));
}

export function shotState(jobs) {
  if (jobs.some(j => j.state === 'check')) return '待核对';
  if (jobs.some(j => j.state === 'waiting')) return '制作中';
  if (jobs.some(j => j.scene[j.slot]?.status === 'failed')) return '需重试';
  if (jobs.every(j => j.state === 'ready')) return '已就绪';
  return jobs.some(j => j.scene[j.slot]?.url) ? '待补齐' : '待制作';
}

export function mvShotIndex(time, duration, count) {
  return Math.max(0, Math.min(count-1, Math.floor(time / duration * count)));
}
