import { mvShotIndex } from './lifeStoryPlan.js';
// Media is drawn and recorded locally. Remote assets must support browser CORS.
export async function exportLifeStory(scenes, onProgress, signal, song) {
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) {
    throw new Error('当前浏览器不支持视频导出，请使用桌面 Chrome。');
  }
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 1280;
  const ctx = canvas.getContext('2d');
  const audio = new Audio();
  audio.crossOrigin = 'anonymous';
  const context = new AudioContext();
  const destination = context.createMediaStreamDestination();
  context.createMediaElementSource(audio).connect(destination);
  const stream = canvas.captureStream(25);
  destination.stream.getAudioTracks().forEach(track => stream.addTrack(track));
  const recorder = new MediaRecorder(stream);
  const chunks = [];
  recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
  const finished = new Promise(resolve => { recorder.onstop = resolve; });
  let visual;
  let frame;
  const draw = (subtitle) => {
    ctx.fillStyle = '#102724';
    ctx.fillRect(0, 0, 720, 1280);
    const w = visual.videoWidth || visual.naturalWidth;
    const h = visual.videoHeight || visual.naturalHeight;
    const scale = Math.min(720 / w, 1280 / h);
    ctx.drawImage(visual, (720-w*scale)/2, (1280-h*scale)/2, w*scale, h*scale);
    if (!subtitle) return;
    const lines = Array.from(subtitle.matchAll(/.{1,19}/gu), match => match[0]);
    ctx.font = '32px sans-serif';
    ctx.textAlign = 'center';
    const top = 1180 - lines.length * 43;
    ctx.fillStyle = '#000b';
    ctx.fillRect(0, top-32, 720, lines.length*43+26);
    ctx.fillStyle = 'white';
    lines.forEach((line, i) => ctx.fillText(line, 360, top + i*43, 680));
  };
  const wait = (element, event, start) => new Promise((resolve, reject) => {
    signal?.throwIfAborted();
    const cleanup = () => {
      clearTimeout(timeout);
      element.removeEventListener(event, done);
      element.removeEventListener('error', fail);
      signal?.removeEventListener('abort', fail);
    };
    const done = () => { cleanup(); resolve(); };
    const fail = () => { cleanup(); reject(new Error('素材无法加载或播放，导出已停止。')); };
    const timeout = setTimeout(fail, event === 'ended' && Number.isFinite(element.duration) ? (element.duration + 60)*1000 : 180000);
    element.addEventListener(event, done, { once: true });
    element.addEventListener('error', fail, { once: true });
    signal?.addEventListener('abort', fail, { once: true });
    try { Promise.resolve(start()).catch(fail); } catch { fail(); }
  });
  const media = [];
  try {
    await context.resume();
    if (song) {
      await wait(audio, 'loadeddata', () => { audio.src = song.url; });
      if (!Number.isFinite(audio.duration) || audio.duration <= 0) throw new Error('无法读取歌曲时长。');
      for (const scene of scenes) {
        const clip = scene.kind === 'video' ? document.createElement('video') : new Image();
        media.push(clip);
        clip.crossOrigin = 'anonymous';
        if (scene.kind === 'video') { clip.muted = true; clip.loop = true; clip.playsInline = true; }
        await wait(clip, scene.kind === 'video' ? 'loadeddata' : 'load', () => { clip.src = scene.visual.url; });
      }
      let index = -1;
      const animate = () => {
        const next = mvShotIndex(audio.currentTime, audio.duration, media.length);
        if (next !== index) {
          visual?.pause?.();
          index = next;
          visual = media[index];
          onProgress(index + 1);
          visual.play?.().catch(() => audio.dispatchEvent(new Event('error')));
        }
        draw('');
        frame = requestAnimationFrame(animate);
      };
      animate();
      recorder.start();
      await wait(audio, 'ended', () => audio.play());
    } else
    for (const [index, scene] of scenes.entries()) {
      onProgress(index + 1);
      visual = scene.kind === 'video' ? document.createElement('video') : new Image();
      visual.crossOrigin = 'anonymous';
      if (scene.kind === 'video') { visual.muted = true; visual.loop = true; visual.playsInline = true; }
      await wait(visual, scene.kind === 'video' ? 'loadeddata' : 'load', () => { visual.src = scene.visual.url; });
      await wait(audio, 'loadeddata', () => { audio.src = scene.voice.url; });
      if (scene.kind === 'video') await visual.play();
      const words = Array.from(scene.narration);
      const captions = Array.from({length: Math.ceil(words.length / 38)}, (_, i) => words.slice(i*38, i*38+38).join(''));
      const caption = () => captions[Math.min(captions.length-1, Math.floor(audio.currentTime / audio.duration * captions.length))] || captions[0];
      const animate = () => {
        draw(caption());
        frame = requestAnimationFrame(animate);
      };
      animate();
      if (recorder.state === 'inactive') recorder.start();
      else recorder.resume();
      await wait(audio, 'ended', () => audio.play());
      recorder.pause();
      cancelAnimationFrame(frame);
      if (scene.kind === 'video') visual.pause();
    }
    recorder.stop();
    await finished;
    return new Blob(chunks, { type: recorder.mimeType });
  } finally {
    cancelAnimationFrame(frame);
    audio.pause();
    visual?.pause?.();
    media.forEach(clip => clip.pause?.());
    if (recorder.state !== 'inactive') recorder.stop();
    stream.getTracks().forEach(track => track.stop());
    await context.close();
  }
}
