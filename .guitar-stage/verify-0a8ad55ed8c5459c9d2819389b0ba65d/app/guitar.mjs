const OPEN_STRING_PITCHES = [64, 59, 55, 50, 45, 40];

const FRETBOARD = OPEN_STRING_PITCHES.flatMap((openPitch, index) =>
  Array.from({ length: 13 }, (_, fret) => ({
    string: index + 1,
    fret,
    pitch: openPitch + fret,
  })),
);

export function guitarSample(string, fret, { full = false } = {}) {
  return `/note-guitar/${full ? "full/" : ""}${string}-${fret}.mp3`;
}

export function pickInterval() {
  const semitones = 1 + Math.floor(Math.random() * 12);
  const direction = Math.random() < 0.5 ? -1 : 1;
  const distance = semitones * direction;
  const possibleStarts = FRETBOARD.filter(({ pitch }) => pitch + distance >= 40 && pitch + distance <= 76);
  const first = possibleStarts[Math.floor(Math.random() * possibleStarts.length)];
  const possibleEnds = FRETBOARD.filter(({ pitch }) => pitch === first.pitch + distance);
  const second = possibleEnds[Math.floor(Math.random() * possibleEnds.length)];
  return { semitones, notes: [first, second] };
}
