"use client";

import { useState } from "react";
import { OPEN_STRING_PITCHES } from "../guitar.mjs";
import { guitarNoteNumber, noteName, pickNote, pitchName } from "../notes.mjs";
import { Icon, PracticeShell } from "../practice-shell";
import { usePracticeSettings } from "../use-practice-settings";

const STRINGS = OPEN_STRING_PITCHES.map((pitch, index) => {
  const number = index + 1;
  const note = pitchName(pitch).slice(0, -1);
  const name = number === 1 ? "High E" : number === 6 ? "Low E" : note;
  return { number, pitch, name };
});
const STRING_CHOICES = STRINGS.toReversed();

const FRETS = Array.from({ length: 13 }, (_, fret) => fret);
const FRET_MARKERS = [3, 5, 7, 9, 12];
const DEFAULT_SETTINGS = { selectedStrings: [6] };
const SETTINGS_VALIDATORS = {
  selectedStrings: (value) => Array.isArray(value) && value.length > 0 &&
    value.every((number) => STRINGS.some((string) => string.number === number)) &&
    new Set(value).size === value.length,
};

export default function FretboardQuiz() {
  const [{ selectedStrings }, updateSetting] =
    usePracticeSettings("fretboard", DEFAULT_SETTINGS, SETTINGS_VALIDATORS);
  const [note, setNote] = useState("D");
  const [guesses, setGuesses] = useState({});
  const [feedback, setFeedback] = useState("");
  const activeStrings = STRINGS.filter(({ number }) => selectedStrings.includes(number));
  const targetPitch = guitarNoteNumber(note) % 12;
  const complete = activeStrings.every(({ number }) => guesses[number]?.correct);

  function toggleString(number) {
    const selected = selectedStrings.includes(number);
    if (selected && selectedStrings.length === 1) return;
    updateSetting("selectedStrings", selected
      ? selectedStrings.filter((value) => value !== number)
      : [...selectedStrings, number]);
    setGuesses({});
    setFeedback("");
  }

  function chooseFret({ number, pitch, name }, fret) {
    if (guesses[number]?.correct) return;
    const correct = (pitch + fret) % 12 === targetPitch;
    setGuesses({ ...guesses, [number]: { fret, correct } });
    setFeedback(correct
      ? `Correct on ${name}.`
      : `That's ${noteName(pitchName(pitch + fret).slice(0, -1))}. Try another fret on ${name}.`);
  }

  function nextNote() {
    setNote(pickNote(note, "all"));
    setGuesses({});
    setFeedback("");
  }

  return (
    <PracticeShell current="/fretboard">
      <header className="page-header">
        <h1>Fretboard Quiz</h1>
        <p>Choose your strings, then find the note on each one.</p>
      </header>

      <section className="fretboard-settings" aria-labelledby="strings-heading">
        <h2 id="strings-heading">Practice strings</h2>
        <div className="fretboard-string-options" role="group" aria-labelledby="strings-heading">
          {STRING_CHOICES.map(({ number, name }) => {
            const selected = selectedStrings.includes(number);
            return (
              <button
                type="button"
                key={number}
                aria-label={`${name} string ${number}`}
                aria-pressed={selected}
                aria-disabled={selected && selectedStrings.length === 1 ? true : undefined}
                onClick={() => toggleString(number)}
              >
                {name}
                <span className="string-selection" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </section>

      <section className="practice-card fretboard-quiz" aria-label="Find the note">
        <div className="fretboard-round">
          <div className="fretboard-prompt">
            <div className="fretboard-target" aria-live="polite" aria-atomic="true">
              Find <strong aria-label={noteName(note)}>{note}</strong>
            </div>
            <div className="practice-actions">
              <button type="button" className={complete ? "primary" : "secondary"} onClick={nextNote}>
                <Icon name="next" size={17} /> {complete ? "Next note" : "Skip note"}
              </button>
            </div>
          </div>

          <p className="fretboard-feedback" role="status">
            {complete ? "Correct on every selected string!" : feedback || "Tap a fret. Open means fret 0."}
          </p>
        </div>

        <div className="guitar-board" role="group" aria-label="Guitar fretboard">
          <div className="guitar-row guitar-ruler" aria-hidden="true">
            <span />
            {FRETS.map((fret) => (
              <span key={fret} data-marker={FRET_MARKERS.includes(fret) || undefined}>
                {fret === 0 ? "Open" : fret}
              </span>
            ))}
          </div>
          {STRINGS.map((string) => {
            const { number, name } = string;
            const selected = selectedStrings.includes(number);
            const guess = guesses[number];
            return (
              <div key={number} className="guitar-row" data-active={selected} style={{ "--string-number": number, "--string-width": `${1 + (number - 1) * 0.32}px` }}>
                <span className="guitar-string-label" aria-hidden="true">{name}</span>
                {FRETS.map((fret) => (
                  <div
                    key={fret}
                    className="guitar-position"
                    data-open={fret === 0 || undefined}
                    data-inlay={(fret === 12 ? number === 2 || number === 4 : number === 3 && FRET_MARKERS.includes(fret)) || undefined}
                  >
                    {selected && (
                      <button
                        type="button"
                        aria-label={`${name} string, ${fret === 0 ? "open" : `fret ${fret}`}`}
                        aria-disabled={guess?.correct || undefined}
                        data-result={guess?.fret === fret ? (guess.correct ? "correct" : "incorrect") : undefined}
                        onClick={() => chooseFret(string, fret)}
                      >
                        <span aria-hidden="true">{guess?.fret === fret && (guess.correct ? "✓" : "×")}</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </section>
    </PracticeShell>
  );
}
