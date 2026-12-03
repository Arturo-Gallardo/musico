"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { noteName, pickNote, pitchName } from "./notes.mjs";
import { noteFinderGuitarSample } from "./guitar.mjs";
import { Icon, PracticeShell } from "./practice-shell";
import { usePracticeSettings } from "./use-practice-settings";

const PRESETS = [2, 3, 5, 8];
const NOTE_OPTIONS = [
  ["naturals", "Naturals"],
  ["all", "Include ♯ and ♭"],
  ["accidentals", "♯ and ♭ only"],
];
const AUDIO_OPTIONS = [
  ["off", "Off"],
  ["spoken", "Spoken"],
  ["guitar", "Guitar"],
];

const DEFAULT_SETTINGS = { seconds: 3, notePool: "all", audioMode: "off" };
const SETTINGS_VALIDATORS = {
  seconds: (value) => Number.isInteger(value) && value >= 1 && value <= 30,
  notePool: (value) => NOTE_OPTIONS.some(([pool]) => pool === value),
  audioMode: (value) => AUDIO_OPTIONS.some(([mode]) => mode === value),
};

export default function NoteFinder() {
  const [settings, updateSetting] = usePracticeSettings("notes", DEFAULT_SETTINGS, SETTINGS_VALIDATORS);
  const { seconds, notePool } = settings;
  const [currentNote, setNote] = useState(null);
  const [running, setRunning] = useState(false);
  const [timeLeft, setRemaining] = useState(null);
  const [audioMessage, setAudioMessage] = useState("");
  const deadline = useRef(0);
  const noteAudio = useRef(null);
  const duration = seconds * 1000;
  const remaining = timeLeft ?? duration;
  const note = currentNote ?? (notePool === "accidentals" ? pitchName(61).slice(0, -1) : "E");
  const audioMode = audioMessage ? "off" : settings.audioMode;
  const progress = remaining / duration;

  function playNote(value, mode = audioMode) {
    if (mode === "off") return;
    const audio = noteAudio.current;
    const source = mode === "guitar"
      ? noteFinderGuitarSample(value)
      : `/note-speech/${noteName(value).toLowerCase().replace(" ", "-")}.mp3`;
    if (audio.getAttribute("src") === source) {
      audio.currentTime = 0;
    } else {
      audio.src = source;
    }
    audio.play().catch((error) => {
      if (error.name === "AbortError" || audio.getAttribute("src") !== source) return;
      setAudioMessage("Couldn’t play the audio. Try selecting a sound again.");
    });
  }

  function changeAudioMode(mode) {
    setAudioMessage("");
    updateSetting("audioMode", mode);
    if (mode === "off") noteAudio.current?.pause();
    else playNote(note, mode);
  }

  useEffect(() => {
    const audio = noteAudio.current;
    return () => audio?.pause();
  }, []);

  function changeInterval(value) {
    const next = Math.min(30, Math.max(1, value));
    updateSetting("seconds", next);
    setRemaining(next * 1000);
    deadline.current = performance.now() + next * 1000;
  }

  function nextNote(pool = notePool, now = performance.now()) {
    const next = pickNote(note, pool);
    setNote(next);
    setRemaining(duration);
    deadline.current = now + duration;
    playNote(next);
  }

  function changeNotePool(pool) {
    updateSetting("notePool", pool);
    const isAccidental = note.length > 1;
    if ((pool === "naturals" && isAccidental) || (pool === "accidentals" && !isAccidental)) {
      nextNote(pool);
    }
  }

  function togglePractice() {
    const now = performance.now();
    if (running) {
      setRemaining(Math.max(0, deadline.current - now));
      noteAudio.current?.pause();
    } else {
      deadline.current = now + (remaining || duration);
      if (remaining === 0) nextNote(notePool, now);
      else playNote(note);
    }
    setRunning(!running);
  }

  const updateCountdown = useEffectEvent(() => {
    const now = performance.now();
    if (now >= deadline.current) {
      nextNote(notePool, now);
    } else {
      setRemaining(deadline.current - now);
    }
  });

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => updateCountdown(), 32);
    return () => window.clearInterval(timer);
  }, [running]);

  const handleShortcut = useEffectEvent((event) => {
    if (
      event.repeat || event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey ||
      event.target.closest?.("input, select, textarea, [contenteditable]")
    ) return;

    if (event.code === "Space" && !event.target.closest?.("button, a")) {
      event.preventDefault();
      togglePractice();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      nextNote();
    }
  });

  useEffect(() => {
    function onKeyDown(event) {
      handleShortcut(event);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <PracticeShell current="/">
      <audio ref={noteAudio} preload="none" hidden />
      <header className="page-header">
        <h1>Note Finder</h1>
        <p>Find and play the note before the timer runs out.</p>
      </header>

      <section className="practice-card" aria-label="Note practice">
        <div className="display">
          <div className="display-header">
            <span>Current note</span>
            <span className="status">
              <span className="status-dot" data-running={running} />
              {running ? "Practicing" : "Paused"}
            </span>
          </div>
          <div className="note" role="status" aria-label={noteName(note)}>
            {note[0]}{note.length > 1 && <span>{note.slice(1)}</span>}
          </div>
          <div className="timer">
            <span className="countdown">{(Math.ceil(remaining / 100) / 10).toFixed(1)} s</span>
            <div className="timer-track" aria-hidden="true">
              <div className="timer-fill" style={{ transform: `scaleX(${progress})` }} />
            </div>
          </div>
        </div>
        <div className="practice-actions">
          <button type="button" className="primary" onClick={togglePractice}>
            <Icon name={running ? "pause" : "play"} size={17} />{running ? "Pause practice" : "Start practice"}
          </button>
          <button type="button" className="secondary" onClick={() => nextNote()}>
            <Icon name="next" size={17} /> Next note
          </button>
        </div>
      </section>

      <div className="settings">
        <section className="setting-row" aria-labelledby="interval-heading">
          <h2 id="interval-heading">Interval</h2>
          <div className="interval-controls">
            <div className="stepper" role="group" aria-label="Adjust interval">
              <button type="button" aria-label="Decrease interval" disabled={seconds <= 1} onClick={() => changeInterval(seconds - 1)}><Icon name="minus" size={15} /></button>
              <output>{seconds} s</output>
              <button type="button" aria-label="Increase interval" disabled={seconds >= 30} onClick={() => changeInterval(seconds + 1)}><Icon name="plus" size={15} /></button>
            </div>
            <div className="presets" role="group" aria-label="Interval presets">
              {PRESETS.map((preset) => (
                <button type="button" key={preset} aria-pressed={seconds === preset} onClick={() => changeInterval(preset)}>{preset}s</button>
              ))}
            </div>
          </div>
        </section>
        <section className="setting-row" aria-labelledby="notes-heading">
          <h2 id="notes-heading">Note pool</h2>
          <div className="note-options" role="group" aria-label="Choose notes">
            {NOTE_OPTIONS.map(([pool, label]) => (
              <button type="button" key={pool} aria-pressed={notePool === pool} onClick={() => changeNotePool(pool)}>
                {label}
              </button>
            ))}
          </div>
        </section>
        <section className="setting-row" aria-labelledby="audio-heading">
          <div>
            <h2 id="audio-heading">Note audio</h2>
            {audioMessage && <p className="setting-message" role="status">{audioMessage}</p>}
          </div>
          <div className="note-options" role="group" aria-labelledby="audio-heading">
            {AUDIO_OPTIONS.map(([mode, label]) => (
              <button type="button" key={mode} aria-pressed={audioMode === mode} onClick={() => changeAudioMode(mode)}>
                {label}
              </button>
            ))}
          </div>
        </section>
      </div>
      <div className="shortcuts">
        <span><kbd>Space</kbd> Play / pause</span>
        <span><kbd>→</kbd> Next note</span>
      </div>
    </PracticeShell>
  );
}
