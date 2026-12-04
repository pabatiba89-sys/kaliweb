export function selectRandomVideoMaterials(candidates, existing, { target = 180, maximum = 300, clipLimit = 60, getDuration, random = Math.random }) {
  const capacity = Math.floor(maximum - existing.reduce((sum, item) => sum + getDuration(item), 0));
  if (capacity < 1) return [];
  const seenIds = new Set(existing.map((item) => item.id));
  const seenUrls = new Set(existing.map((item) => item.url).filter(Boolean));
  const clips = [];
  for (const item of candidates) {
    const duration = Number(item.duration ?? item.raw?.duration ?? item.raw?.duration_seconds ?? item.raw?.durationTime ?? item.raw?.duration_time);
    if (item.type !== 'video' || !item.url || !(duration > 0 && duration < clipLimit)) continue;
    if (seenIds.has(item.id) || seenUrls.has(item.url)) continue;
    seenIds.add(item.id);
    seenUrls.add(item.url);
    clips.push({ ...item, duration, previewUrl: item.previewUrl || item.cover, origin: 'library', randomlySelected: true });
  }
  for (let index = clips.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [clips[index], clips[other]] = [clips[other], clips[index]];
  }

  // Find the closest attainable total after shuffling. Round up the cost of
  // each clip to respect the duration cap in the submitted payload.
  const totals = new Map([[0, []]]);
  for (const clip of clips) {
    const cost = Math.ceil(clip.duration);
    for (const [seconds, selection] of Array.from(totals)) {
      const next = seconds + cost;
      if (next <= capacity && !totals.has(next)) totals.set(next, selection.concat(clip));
    }
    if (totals.has(Math.min(target, capacity))) break;
  }
  const goal = Math.min(target, capacity);
  let best = 0;
  for (const seconds of totals.keys()) {
    if (Math.abs(seconds - goal) < Math.abs(best - goal) || (Math.abs(seconds - goal) === Math.abs(best - goal) && seconds < best)) best = seconds;
  }
  return totals.get(best);
}
