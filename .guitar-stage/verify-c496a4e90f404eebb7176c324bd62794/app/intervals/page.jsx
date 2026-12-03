"use client";

import { useEffect, useRef, useState } from "react";
import { guitarSample, pickInterval } from "../guitar.mjs";
import { pitchName } from "../notes.mjs";
import { Icon, PracticeShell } from "../practice-shell";

const INTERVALS = [
  "Minor 2nd", "Major 2nd", "Minor 3rd", "Major 3rd",
  "Perfect 4th", "Tritone", "Perfect 5th", "Minor 6th",
  "Major 6th", "Minor 7th", "Major 7th", "Octave",
];

export default function IntervalIdentifier() {
  const contextRef = useRef(null);
  const [round, setRound] = useState(null);
  const [answer, setAnswer] = useState(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const [playing, setPlaying] = useState(false);
  const [heard, setHeard] = useState(false);
  const [audioError, setAudioError] = useState("");

  useEffect(() => () => {
    const context = contextRef.current;
    contextRef.current = null;
    if (context) void context.close();
  }, []);

  async function playRound(nextRound) {
    setPlaying(true);
    setAudioError("");

    let context;
    try {
      context = contextRef.current ??= new AudioContext();
      const resume = context.resume();
      const samples = Promise.all(nextRound.notes.map(async ({ string, fret }) => {
        const response = await fetch(guitarSample(string, fret));
        if (!response.ok) throw new Error("Missing guitar sample");
        return context.decodeAudioData(await response.arrayBuffer());
      }));
      const [, buffers] = await Promise.all([resume, samples]);
      if (contextRef.current !== context) return;

      const start = context.currentTime + 0.04;
      const firstNoteEnd = start + 0.9;
      buffers.forEach((buffer, index) => {
        const source = context.createBufferSource();
        source.buffer = buffer;
        const noteStart = start + index;
        if (index === 1) {
          source.connect(context.destination);
          source.onended = () => {
            if (contextRef.current !== context) return;
            setPlaying(false);
            setHeard(true);
          };
        } else {
          // Leave a short gap between notes without abruptly cutting the first pluck.
          const fade = context.createGain();
          source.connect(fade).connect(context.destination);
          fade.gain.setValueAtTime(1, firstNoteEnd - 0.11);
          fade.gain.linearRampToValueAtTime(0, firstNoteEnd);
        }
        source.start(noteStart);
        if (index === 0) source.stop(firstNoteEnd);
      });
    } catch {
      if (context && contextRef.current !== context) return;
      setPlaying(false);
      setAudioError("Couldn't play the guitar. Try again.");
    }
  }

  function startRound() {
    const next = pickInterval();
    setRound(next);
    setAnswer(null);
    setHeard(false);
    void playRound(next);
  }

  function chooseAnswer(semitones) {
    setAnswer(semitones);
    setScore(({ correct, total }) => ({
      correct: correct + Number(semitones === round.semitones),
      total: total + 1,
    }));
  }

  return (
    <PracticeShell current="/intervals">
      <header className="page-header">
        <h1>Interval Identifier</h1>
        <p>Listen to two guitar notes and identify the distance between them.</p>
      </header>

      <section className="practice-card" aria-label="Interval practice">
        <div className="display interval-display">
          <div className="display-header">
            <span>Ear training</span>
            <span>{score.correct} / {score.total} correct</span>
          </div>
          <div className="interval-prompt" role="status">
            {answer !== null ? (
              <>
                <p>{answer === round.semitones ? "Correct" : "Answer"} · {INTERVALS[round.semitones - 1]}</p>
                <span>{round.notes.map(({ pitch, string, fret }) => `${pitchName(pitch)} (string ${string}, fret ${fret})`).join(" → ")}</span>
              </>
            ) : (
              <p>{playing ? "Playing interval…" : heard ? "Which interval did you hear?" : "Play an interval to begin"}</p>
            )}
          </div>
          {audioError && <p className="setting-message" role="alert">{audioError}</p>}
        </div>

        <div className="practice-actions">
          <button type="button" className="primary" disabled={playing} onClick={round ? () => playRound(round) : startRound}>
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
        {INTERVALS.map((label, index) => {
          const semitones = index + 1;
          const result = answer === null ? undefined
            : semitones === round.semitones ? "correct"
              : semitones === answer ? "incorrect" : undefined;
          return (
            <button key={label} type="button" data-result={result} disabled={!heard || playing || answer !== null} onClick={() => chooseAnswer(semitones)}>
              {label}
            </button>
          );
        })}
      </div>
    </PracticeShell>
  );
}
