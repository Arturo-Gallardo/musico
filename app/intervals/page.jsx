"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { guitarSample, INTERVAL_SEMITONES, pickInterval } from "../guitar.mjs";
import { pitchName } from "../notes.mjs";
import { Icon, PracticeShell } from "../practice-shell";
import { usePracticeSettings } from "../use-practice-settings";

const INTERVALS = [
  "Minor 2nd", "Major 2nd", "Minor 3rd", "Major 3rd",
  "Perfect 4th", "Tritone", "Perfect 5th", "Minor 6th",
  "Major 6th", "Minor 7th", "Major 7th", "Octave",
];

const LEVELS = {
  beginner: { label: "Level 1", pool: [4, 5, 7, 12], ascendingOnly: true, description: "4 intervals, ascending" },
  intermediate: { label: "Level 2", pool: [2, 3, 4, 5, 7, 9, 12], ascendingOnly: true, description: "7 intervals, ascending" },
  advanced: { label: "Level 3", pool: INTERVAL_SEMITONES, description: "12 intervals, both directions" },
  custom: { label: "Custom", description: "Choose intervals to play in both directions" },
};

const TIMING_OPTIONS = [
  { name: "noteLength", label: "Note length", values: [0.5, 1, 1.5, 2] },
  { name: "noteGap", label: "Gap between notes", values: [0, 0.25, 0.5, 1, 2] },
  { name: "answerLimit", label: "Answer timer", values: [0, 5, 10, 15, 30] },
];

const DEFAULT_SETTINGS = {
  level: "beginner",
  customPool: LEVELS.beginner.pool,
  noteLength: 2,
  noteGap: 1,
  answerLimit: 0,
};
const SETTINGS_VALIDATORS = {
  level: (value) => typeof value === "string" && Object.hasOwn(LEVELS, value),
  customPool: (value) => Array.isArray(value) &&
    value.every((interval) => INTERVAL_SEMITONES.includes(interval)) &&
    new Set(value).size === value.length,
  ...Object.fromEntries(TIMING_OPTIONS.map(({ name, values }) => [name, (value) => values.includes(value)])),
};

export default function IntervalIdentifier() {
  const contextRef = useRef(null);
  const [round, setRound] = useState(null);
  const [{ answer, correct, total }, setScore] = useState({ answer: null, correct: 0, total: 0 });
  const [playing, setPlaying] = useState(false);
  const [heard, setHeard] = useState(false);
  const [audioError, setAudioError] = useState("");
  const [settings, updateSetting] = usePracticeSettings("intervals", DEFAULT_SETTINGS, SETTINGS_VALIDATORS);
  const { level, customPool, ...timing } = settings;
  const [deadline, setDeadline] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const difficulty = LEVELS[level];
  const pool = difficulty.pool ?? customPool;
  const countingDown = deadline !== null && answer === null;

  useEffect(() => () => {
    const context = contextRef.current;
    contextRef.current = null;
    if (context) void context.close();
  }, []);

  async function playRound(nextRound, startTimer = answer === null) {
    setPlaying(true);
    setAudioError("");

    let context;
    try {
      context = contextRef.current ??= new AudioContext();
      const resume = context.resume();
      const samples = Promise.all(nextRound.notes.map(async ({ string, fret }) => {
        const response = await fetch(guitarSample(string, fret, { full: true }));
        if (!response.ok) throw new Error("Missing guitar sample");
        return context.decodeAudioData(await response.arrayBuffer());
      }));
      const [, buffers] = await Promise.all([resume, samples]);
      if (contextRef.current !== context) return;

      const start = context.currentTime + 0.04;
      const secondStart = start + Math.min(timing.noteLength, buffers[0].duration) + timing.noteGap;
      const [, second] = buffers.map((buffer, index) => {
        const source = context.createBufferSource();
        const gain = context.createGain();
        const noteStart = index === 0 ? start : secondStart;
        const duration = Math.min(timing.noteLength, buffer.duration);
        source.buffer = buffer;
        source.connect(gain);
        gain.connect(context.destination);
        if (duration < buffer.duration) {
          gain.gain.setValueAtTime(1, noteStart + duration - 0.05);
          gain.gain.linearRampToValueAtTime(0, noteStart + duration);
        }
        source.start(noteStart, 0, duration);
        return source;
      });
      second.onended = () => {
        if (contextRef.current !== context) return;
        setPlaying(false);
        setHeard(true);
        if (startTimer && timing.answerLimit > 0) {
          setSecondsLeft(timing.answerLimit);
          setDeadline(performance.now() + timing.answerLimit * 1000);
        }
      };
    } catch {
      if (context && contextRef.current !== context) return;
      setPlaying(false);
      setAudioError("Couldn't play the guitar. Try again.");
    }
  }

  function startRound() {
    const next = pickInterval(pool, { ascendingOnly: difficulty.ascendingOnly });
    resetRound(next);
    void playRound(next, true);
  }

  function resetRound(nextRound = null) {
    setRound(nextRound);
    setScore((current) => ({ ...current, answer: null }));
    setHeard(false);
    setAudioError("");
    setDeadline(null);
  }

  function changeLevel(nextLevel) {
    if (nextLevel === level) return;
    updateSetting("level", nextLevel);
    resetRound();
  }

  function toggleInterval(semitones) {
    updateSetting("customPool", (current) => current.includes(semitones)
      ? current.filter((value) => value !== semitones)
      : [...current, semitones].sort((a, b) => a - b));
    resetRound();
  }

  function changeTiming(name, value) {
    updateSetting(name, value);
    if (name === "answerLimit" && answer === null) resetRound();
  }

  function chooseAnswer(semitones) {
    const guess = countingDown && performance.now() >= deadline ? 0 : semitones;
    setScore((current) => {
      if (current.answer !== null) return current;
      return {
        answer: guess,
        correct: current.correct + Number(guess === round.semitones),
        total: current.total + 1,
      };
    });
  }

  const updateTimer = useEffectEvent(() => {
    if (!countingDown) return;
    const remaining = Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
    setSecondsLeft(remaining);
    if (remaining === 0) chooseAnswer(0);
  });

  useEffect(() => {
    if (!countingDown) return;
    const timer = window.setInterval(() => updateTimer(), 100);
    return () => window.clearInterval(timer);
  }, [countingDown, deadline]);

  return (
    <PracticeShell current="/intervals">
      <header className="page-header">
        <h1>Interval Identifier</h1>
        <p>Listen to two guitar notes and identify the distance between them.</p>
      </header>

      <div className="settings interval-settings">
        <section className="setting-row" aria-labelledby="level-heading">
          <div>
            <h2 id="level-heading">Difficulty</h2>
            <p className="setting-message">{difficulty.description}</p>
          </div>
          <div className="note-options" role="group" aria-labelledby="level-heading">
            {Object.entries(LEVELS).map(([name, { label }]) => (
              <button type="button" key={name} aria-pressed={level === name} disabled={playing} onClick={() => changeLevel(name)}>
                {label}
              </button>
            ))}
          </div>
        </section>
        {level === "custom" && (
          <section className="setting-row custom-intervals" aria-labelledby="custom-intervals-heading">
            <h2 id="custom-intervals-heading">Practice intervals</h2>
            <div className="note-options" role="group" aria-labelledby="custom-intervals-heading">
              {INTERVAL_SEMITONES.map((semitones) => (
                <button type="button" key={semitones} aria-pressed={pool.includes(semitones)} disabled={playing} onClick={() => toggleInterval(semitones)}>
                  {INTERVALS[semitones - 1]}
                </button>
              ))}
            </div>
          </section>
        )}
      </div>

      <section className="practice-card" aria-label="Interval practice">
        <div className="display interval-display">
          <div className="display-header">
            <span>Ear training</span>
            <span>{correct} / {total} correct</span>
          </div>
          <div className="interval-prompt" role="status">
            {answer !== null ? (
              <>
                <p>{answer === 0 ? "Time’s up" : answer === round.semitones ? "Correct" : "Answer"} · {INTERVALS[round.semitones - 1]}</p>
                <span>{round.notes.map(({ pitch, string, fret }) => `${pitchName(pitch)} (string ${string}, fret ${fret})`).join(" → ")}</span>
              </>
            ) : (
              <p>{playing ? "Playing interval…" : heard ? "Which interval did you hear?" : pool.length ? "Play an interval to begin" : "Choose at least one interval to play"}</p>
            )}
          </div>
          {countingDown && <p className="answer-timer" role="timer">{secondsLeft} s to answer</p>}
          {audioError && <p className="setting-message" role="alert">{audioError}</p>}
        </div>

        <div className="practice-actions">
          <button type="button" className="primary" disabled={playing || countingDown || pool.length === 0} onClick={round ? () => playRound(round) : startRound}>
            <Icon name="play" size={17} /> {heard ? "Replay interval" : "Play interval"}
          </button>
          {answer !== null && (
            <button type="button" className="secondary" disabled={playing} onClick={startRound}>
              <Icon name="next" size={17} /> Next interval
            </button>
          )}
        </div>
      </section>

      <div className="interval-answers" role="group" aria-label="Choose the interval">
        {pool.map((semitones) => {
          const result = answer === null ? undefined
            : semitones === round.semitones ? "correct"
              : semitones === answer ? "incorrect" : undefined;
          return (
            <button key={semitones} type="button" data-result={result} disabled={!heard || playing || answer !== null} onClick={() => chooseAnswer(semitones)}>
              {INTERVALS[semitones - 1]}
            </button>
          );
        })}
      </div>
      <section className="settings timing-settings" aria-labelledby="timing-heading">
        <h2 id="timing-heading">Timing settings</h2>
        {TIMING_OPTIONS.map(({ name, label, values }) => (
          <label className="setting-row" key={name}>
            {label}
            <select value={timing[name]} disabled={playing || (name === "answerLimit" && countingDown)} onChange={(event) => changeTiming(name, Number(event.target.value))}>
              {values.map((value) => (
                <option key={value} value={value}>
                  {name === "answerLimit" && value === 0 ? "Off" : `${value} s`}
                </option>
              ))}
            </select>
          </label>
        ))}
      </section>
    </PracticeShell>
  );
}
