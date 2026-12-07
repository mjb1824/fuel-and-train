"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { recordProgressAction } from "@/app/actions/member";
import type { Chapter } from "@/lib/types";

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/**
 * Lesson player with chapters, playback speed, captions, fullscreen and resume.
 * With a signed `src` it drives a real <video>/<audio> element. Without one (no
 * recording produced yet) it simulates playback so the controls and progress
 * tracking can be used, and says so clearly.
 */
export function MediaPlayer({ slug, kind, durationSec, chapters, initialPosition, captionText, src, captionsSrc }: {
  slug: string; kind: "video" | "audio"; durationSec: number; chapters: Chapter[]; initialPosition: number; captionText: string; src?: string; captionsSrc?: string;
}) {
  const [pos, setPos] = useState(Math.min(initialPosition, durationSec));
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [captions, setCaptions] = useState(true);
  const media = useRef<HTMLVideoElement & HTMLAudioElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const lastSent = useRef({ pos: initialPosition, at: Date.now() });
  const finished = useRef(false);

  const report = useCallback((p: number, markViewed = false) => {
    const now = Date.now();
    const add = Math.round(Math.min((now - lastSent.current.at) / 1000, 600));
    lastSent.current = { pos: p, at: now };
    void recordProgressAction(slug, Math.floor(p), playing || markViewed ? add : 0, markViewed);
  }, [slug, playing]);

  // Simulated clock when there is no media file.
  useEffect(() => {
    if (src || !playing) return;
    const t = setInterval(() => setPos((p) => Math.min(p + speed, durationSec)), 1000);
    return () => clearInterval(t);
  }, [src, playing, speed, durationSec]);

  useEffect(() => {
    if (media.current) media.current.playbackRate = speed;
  }, [speed]);

  useEffect(() => {
    if (pos >= durationSec && !finished.current) {
      finished.current = true;
      setPlaying(false);
      report(pos, true);
    } else if (playing && Date.now() - lastSent.current.at > 15000) {
      report(pos);
    }
  }, [pos, playing, durationSec, report]);

  const toggle = () => {
    if (src && media.current) {
      if (media.current.paused) void media.current.play(); else media.current.pause();
      return;
    }
    if (playing) report(pos);
    else lastSent.current.at = Date.now();
    setPlaying(!playing);
  };
  const seek = (t: number) => {
    const v = Math.max(0, Math.min(t, durationSec));
    if (media.current) media.current.currentTime = v;
    setPos(v);
  };
  const fullscreen = () => {
    const el = box.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen(); else void el.requestFullscreen?.();
  };
  const currentChapter = [...chapters].reverse().find((c) => pos >= c.startSec);
  const captionLine = captionText.split(/(?<=[.!?])\s+/)[Math.floor(pos / 8) % Math.max(captionText.split(/(?<=[.!?])\s+/).length, 1)] ?? "";

  return (
    <div ref={box} className="overflow-hidden rounded-[var(--radius-card)] bg-aubergine text-cream on-dark">
      <div className={`relative grid place-items-center ${kind === "video" ? "aspect-video" : "aspect-[3/1] min-h-40"} bg-gradient-to-br from-aubergine via-plum to-aubergine-deep`}>
        {src ? (
          kind === "video" ? (
            <video ref={media} src={src} className="h-full w-full" playsInline preload="metadata"
              onPlay={() => setPlaying(true)} onPause={() => { setPlaying(false); report(media.current!.currentTime); }}
              onTimeUpdate={(e) => setPos(e.currentTarget.currentTime)} onLoadedMetadata={(e) => { e.currentTarget.currentTime = initialPosition; }}>
              {captionsSrc && <track kind="captions" src={captionsSrc} srcLang="en" label="English" default={captions} />}
            </video>
          ) : (
            <audio ref={media} src={src} preload="metadata" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onTimeUpdate={(e) => setPos(e.currentTarget.currentTime)} />
          )
        ) : (
          <div className="px-6 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-lavender">Media placeholder</p>
            <p className="mt-2 max-w-md text-sm text-cream/85">The recording has not been produced yet. Playback is simulated so you can try the controls.</p>
          </div>
        )}
        {captions && !src && playing && (
          <p className="absolute inset-x-6 bottom-4 rounded-lg bg-black/70 px-3 py-1.5 text-center text-sm text-white" aria-hidden="true">{captionLine}</p>
        )}
      </div>
      <div className="grid gap-3 p-4">
        <div className="flex items-center gap-3">
          <button type="button" onClick={toggle} className="grid size-12 shrink-0 place-items-center rounded-full bg-cream text-aubergine" aria-label={playing ? "Pause" : pos > 0 ? "Resume" : "Play"}>
            <span aria-hidden="true" className="text-lg">{playing ? "❚❚" : "▶"}</span>
          </button>
          <div className="flex-1">
            <label htmlFor={`seek-${slug}`} className="sr-only">Playback position</label>
            <input id={`seek-${slug}`} type="range" min={0} max={durationSec} step={1} value={Math.floor(pos)} onChange={(e) => seek(Number(e.target.value))}
              aria-valuetext={`${fmt(pos)} of ${fmt(durationSec)}`} className="w-full accent-lavender" />
            <div className="flex justify-between text-xs text-cream/80"><span>{fmt(pos)}</span><span>{currentChapter?.title}</span><span>{fmt(durationSec)}</span></div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <button type="button" onClick={() => seek(pos - 15)} className="min-h-11 rounded-full px-3 hover:bg-white/10">−15s</button>
          <button type="button" onClick={() => seek(pos + 15)} className="min-h-11 rounded-full px-3 hover:bg-white/10">+15s</button>
          <label className="flex items-center gap-2">
            <span>Speed</span>
            <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="min-h-11 rounded-full bg-white/10 px-3 text-cream">
              {SPEEDS.map((s) => <option key={s} value={s} className="text-ink">{s}×</option>)}
            </select>
          </label>
          <button type="button" aria-pressed={captions} onClick={() => setCaptions(!captions)} className="min-h-11 rounded-full px-3 hover:bg-white/10">Captions {captions ? "on" : "off"}</button>
          {kind === "video" && <button type="button" onClick={fullscreen} className="min-h-11 rounded-full px-3 hover:bg-white/10">Fullscreen</button>}
        </div>
        {chapters.length > 0 && (
          <nav aria-label="Chapters" className="border-t border-white/10 pt-3">
            <ol className="flex flex-wrap gap-2 text-sm">
              {chapters.map((c) => (
                <li key={c.startSec}>
                  <button type="button" onClick={() => seek(c.startSec)} aria-current={currentChapter === c ? "step" : undefined}
                    className={`min-h-11 rounded-full px-3 ${currentChapter === c ? "bg-cream text-aubergine" : "bg-white/10"}`}>
                    {fmt(c.startSec)} · {c.title}
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        )}
      </div>
    </div>
  );
}
