import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Music2, Pause, Play, SkipBack, SkipForward, Upload, Video } from 'lucide-react';
import { getMusicTrackLyrics } from './music.js';

function SongArt({ url, className }) {
  return (
    <div className={className} aria-hidden="true">
      {url ? <img src={url} alt="" /> : <Music2 />}
    </div>
  );
}

function playbackTime(value) {
  const seconds = Math.floor(Number.isFinite(value) ? value : 0);
  return `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
}

const MAX_LYRIC_FILE_BYTES = 256 * 1024;

function readLocalLyrics(key) {
  if (!key) return null;
  try {
    const source = JSON.parse(window.localStorage.getItem(key) || 'null');
    const result = source && getMusicTrackLyrics({ raw: source }, { raw: {} });
    return result?.synced ? result : null;
  } catch {
    return null;
  }
}

export default function MusicDetailPlayer({ music, creatingVideoId, onMakeVideo, children }) {
  const tracks = music.tracks.length ? music.tracks : [music];
  const playable = tracks.filter((item) => item.audioUrl);
  const [selectedId, setSelectedId] = useState('');
  const [media, setMedia] = useState({ time: 0, duration: 0, playing: false, error: false });
  const [lyricImport, setLyricImport] = useState(null);
  const audioRef = useRef(null);
  const autoPlayRef = useRef('');
  const lyricsRef = useRef(null);
  const activeLineRef = useRef(null);
  const track = playable.find((item) => item.id === selectedId) || playable[0];
  const activeTrack = playable.indexOf(track);
  const trackId = track?.id;
  const audioUrl = track?.audioUrl;
  const cover = track?.imageUrl || music.imageUrl;
  const model = track?.raw?.model_name || track?.raw?.modelName || music.raw?.model || music.raw?.related?.model;
  const author = track?.raw?.author || music.raw?.author;
  const { time, duration, playing, error } = media;
  const lyricKey = audioUrl ? `kali_song_lyrics:${JSON.stringify([music.taskId || audioUrl, track.audioId || trackId])}` : '';
  const localLyrics = useMemo(() => readLocalLyrics(lyricKey), [lyricKey, lyricImport]);
  const { lines, synced } = useMemo(() => localLyrics || getMusicTrackLyrics(track, music), [localLyrics, track, music]);
  const activeLine = synced ? lines.findLastIndex((line) => !line.section && line.start != null && line.start <= time) : -1;
  const highlightedLine = activeLine >= 0 && (lines[activeLine].end == null || time < lines[activeLine].end) ? activeLine : -1;

  useEffect(() => {
    if (!trackId || autoPlayRef.current !== trackId) return;
    autoPlayRef.current = '';
    audioRef.current?.play().catch(() => {});
  }, [trackId, audioUrl]);

  useEffect(() => {
    const viewport = lyricsRef.current;
    const line = activeLineRef.current;
    if (!viewport || !line) return;
    const top = line.offsetTop - (viewport.clientHeight - line.offsetHeight) / 2;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    viewport.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
  }, [highlightedLine, trackId]);

  if (!track) return children;

  const updateProgress = (event) => {
    const audio = event.currentTarget;
    setMedia((current) => ({
      ...current,
      time: audio.currentTime,
      duration: Number.isFinite(audio.duration) ? audio.duration : 0,
    }));
  };
  const changeTrack = (next) => {
    if (!next?.audioUrl) return;
    if (next.id === trackId) {
      togglePlayback();
      return;
    }
    autoPlayRef.current = next.id;
    setMedia({ time: 0, duration: 0, playing: false, error: false });
    setSelectedId(next.id);
  };
  const togglePlayback = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
  };
  const seek = (seconds) => {
    const audio = audioRef.current;
    if (audio && Number.isFinite(audio.duration)) {
      audio.currentTime = Math.min(seconds, audio.duration);
      setMedia((current) => ({ ...current, time: audio.currentTime }));
    }
  };
  const importLyrics = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const notify = (message) => setLyricImport({ key: lyricKey, message });
    if (file.size > MAX_LYRIC_FILE_BYTES || !/\.(lrc|json)$/i.test(file.name)) {
      notify('请选择 256 KB 以内的 LRC 或 JSON 文件。');
      return;
    }
    try {
      const text = await file.text();
      const source = /\.json$/i.test(file.name) ? { timed_lyrics: JSON.parse(text).timed_lyrics } : { lrc: text };
      const result = getMusicTrackLyrics({ raw: source }, { raw: {} });
      if (!result.synced) throw new Error();
      if (duration > 0 && result.lines.some((line) => line.start >= duration || line.end > duration + 0.5)) {
        notify('时间码超出歌曲时长，请检查是否选中了对应版本。');
        return;
      }
      try {
        window.localStorage.setItem(lyricKey, JSON.stringify(source));
      } catch {
        notify('浏览器无法保存时间轴。');
        return;
      }
      notify('时间轴已导入并保存到此浏览器。');
    } catch {
      notify('文件中没有可用的歌词时间码。');
    }
  };
  const removeLocalLyrics = () => {
    try {
      window.localStorage.removeItem(lyricKey);
      setLyricImport({ key: lyricKey, message: '已移除本地时间轴。' });
    } catch {
      setLyricImport({ key: lyricKey, message: '浏览器无法移除时间轴。' });
    }
  };
  const playbackLabel = playing ? '暂停' : '播放';
  const PlaybackIcon = playing ? Pause : Play;

  return (
    <div className="song-detail-listening">
      <audio
        key={audioUrl}
        ref={audioRef}
        src={audioUrl}
        preload="metadata"
        onLoadedMetadata={updateProgress}
        onDurationChange={updateProgress}
        onTimeUpdate={updateProgress}
        onPlay={() => setMedia((current) => ({ ...current, playing: true, error: false }))}
        onPause={() => setMedia((current) => ({ ...current, playing: false }))}
        onEnded={() => setMedia((current) => ({ ...current, playing: false }))}
        onError={() => setMedia((current) => ({ ...current, playing: false, error: true }))}
      />

      <section className="song-detail-hero">
        <SongArt url={cover} className="song-detail-art" />
        <div className="song-detail-info">
          <div className="song-detail-title">
            <h2 translate="no">{track.title}</h2>
            {model && <span translate="no">{model}</span>}
          </div>
          {(author || track.createdAt || music.createdAt) && <p translate="no">{[author, track.createdAt || music.createdAt].filter(Boolean).join(' · ')}</p>}
          {(track.raw?.tags || music.style) && <p translate="no">{track.raw?.tags || music.style}</p>}
          <div className="song-detail-actions">
            <button type="button" className="song-play-button" aria-label={playbackLabel} onClick={togglePlayback}><PlaybackIcon aria-hidden="true" /></button>
            <a href={audioUrl} target="_blank" rel="noreferrer"><Download size={17} />下载音乐</a>
            <button type="button" onClick={() => onMakeVideo(track === music ? null : track)} disabled={creatingVideoId === trackId}><Video size={17} />{creatingVideoId === trackId ? '提交中…' : '制作音乐视频'}</button>
          </div>
          {error && <p role="status">音频暂时无法播放</p>}
        </div>
      </section>

      <div className="song-detail-content">
        <section className="song-lyrics">
          <header>
            <h3>歌词</h3>
            {!synced && <span>此版本暂无歌词时间码</span>}
            {localLyrics && <span>已保存到此浏览器</span>}
            <label className="song-lyrics-import">
              <Upload size={15} aria-hidden="true" />
              {localLyrics ? '更换时间轴' : '导入时间轴'}
              <input type="file" accept=".lrc,.json" aria-label={localLyrics ? '更换时间轴' : '导入时间轴'} onChange={importLyrics} />
            </label>
            {localLyrics && <button type="button" className="song-lyrics-clear" onClick={removeLocalLyrics}>移除</button>}
          </header>
          {lyricImport?.key === lyricKey && <p className="song-lyrics-empty" role="status">{lyricImport.message}</p>}
          {lines.length ? <div className="song-lyrics-scroll" key={trackId} ref={lyricsRef} tabIndex={0} aria-label="歌词">
            {lines.map((line, index) => (
              <p key={index} translate="no" ref={index === highlightedLine ? activeLineRef : undefined} className={line.section ? 'is-section' : undefined} aria-current={index === highlightedLine ? 'true' : undefined}>{line.text}</p>
            ))}
          </div> : <p className="song-lyrics-empty">暂无歌词</p>}
        </section>
        {tracks.length > 1 && <section className="song-versions">
          <h3>成品歌曲</h3>
          {tracks.map((item) => (
            <button type="button" key={item.id} aria-pressed={item.id === trackId} disabled={!item.audioUrl} onClick={() => changeTrack(item)}>
              {item.id === trackId && playing ? <Pause size={16} /> : <Play size={16} />}
              <span translate="no">{item.title}</span><small>{item.audioUrl ? item.duration : '音频尚未生成'}</small>
            </button>
          ))}
        </section>}
      </div>
      {children}

      <footer className="song-player-bar">
        <div className="song-player-now">
          <SongArt url={cover} className="song-player-art" />
          <strong translate="no">{track.title}</strong>
        </div>
        <div className="song-player-controls">
          <button type="button" aria-label="上一个版本" disabled={activeTrack <= 0} onClick={() => changeTrack(playable[activeTrack - 1])}><SkipBack size={18} /></button>
          <button type="button" className="song-play-button" aria-label={playbackLabel} onClick={togglePlayback}><PlaybackIcon size={20} /></button>
          <button type="button" aria-label="下一个版本" disabled={activeTrack >= playable.length - 1} onClick={() => changeTrack(playable[activeTrack + 1])}><SkipForward size={18} /></button>
        </div>
        <div className="song-player-progress">
          <time dir="ltr">{playbackTime(time)}</time>
          <input
            aria-label="播放进度"
            aria-valuetext={playbackTime(time)}
            type="range"
            min={0}
            max={duration || 1}
            step="any"
            value={Math.min(time, duration)}
            onChange={(event) => seek(Number(event.target.value))}
            disabled={!duration}
          />
          <time dir="ltr">{duration ? playbackTime(duration) : track.duration || '00:00'}</time>
        </div>
      </footer>
    </div>
  );
}
