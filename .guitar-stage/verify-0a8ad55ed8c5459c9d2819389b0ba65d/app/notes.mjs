const PITCHES = [
  ["C"], ["C♯", "D♭"], ["D"], ["D♯", "E♭"], ["E"], ["F"],
  ["F♯", "G♭"], ["G"], ["G♯", "A♭"], ["A"], ["A♯", "B♭"], ["B"],
];

const NOTE_POOLS = {
  all: PITCHES,
  naturals: PITCHES.filter((pitch) => pitch.length === 1),
  accidentals: PITCHES.filter((pitch) => pitch.length > 1),
};

export function noteName(note) {
  return note.replace("♯", " sharp").replace("♭", " flat");
}

export function guitarNoteNumber(note) {
  return 60 + PITCHES.findIndex((pitch) => pitch.includes(note));
}

export function pitchName(pitch) {
  return PITCHES[pitch % 12][0] + (Math.floor(pitch / 12) - 1);
}

export function pickNote(previous, pool) {
  const choices = NOTE_POOLS[pool].filter((pitch) => !pitch.includes(previous));
  const pitch = choices[Math.floor(Math.random() * choices.length)];
  return pitch[Math.floor(Math.random() * pitch.length)];
}
