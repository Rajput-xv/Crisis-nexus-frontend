// A character is a list of columns, two hex digits each, with the lowest bit at the top.
const FONT = {
  0: "3E5149453E",
  1: "00427F4000",
  2: "4261514946",
  3: "2141454B31",
  4: "1814127F10",
  5: "2745454539",
  6: "3C4A494930",
  7: "0171090503",
  8: "3649494936",
  9: "064949291E",
  A: "7E1111117E",
  B: "7F49494936",
  C: "3E41414122",
  D: "7F4141413E",
  E: "7F49494941",
  F: "7F09090901",
  G: "3E4149597A",
  I: "417F41",
  J: "2040413F01",
  K: "7F08142241",
  L: "7F40404040",
  M: "7F020C027F",
  N: "7F0408107F",
  O: "3E4141413E",
  P: "7F09090906",
  R: "7F09192946",
  S: "4649494931",
  T: "01017F0101",
  U: "3F4040403F",
  V: "1F2040201F",
  X: "6314081463",
  Y: "0708700807",
  ":": "36",
  ".": "60",
  ",": "5030",
  "-": "080808",
  "°": "070507",
  " ": "0000",
};

const GLYPHS = {
  Flood: ".......|.##..##|#..##..|.......|.##..##|#..##..|.......",
  Earthquake: "###.###|##.####|###.###|####.##|###.###|##.####|###.###",
  Fire: "...#...|..##...|..###.#|#.#####|###.###|##...##|.#####.",
  Cyclone: ".....#.|..###..|.#...#.|.#.#.#.|.#...#.|..###..|.#.....",
  Accident: "..###..|.#...#.|.#...#.|#######|#.###.#|#######|##...##",
  Others: "..###..|.#...#.|.....#.|...##..|...#...|.......|...#...",

  Water: "...#...|..###..|..###..|.#####.|.#####.|.#####.|..###..",
  Food: "..###..|.#####.|.......|#######|#######|.#####.|..###..",
  Clothing: "##...##|#######|#.###.#|..###..|..###..|..###..|..###..",
  "Medical Supplies": "..###..|..###..|#######|#######|#######|..###..|..###..",
  "Shelter Materials": "...#...|..###..|..###..|.##.##.|.##.##.|##...##|##...##",
  "Hygiene Kits": ".....#.|..#....|....#..|.#####.|#######|#######|.#####.",
  Tools: ".#####.|######.|.#####.|...#...|...#...|...#...|...#...",
  Blankets: ".######|#......|.######|#......|.######|#......|.######",

  radio: ".....#.|....#..|#######|#.##..#|#.##.##|#.##..#|#######",
  warning: "...#...|..###..|..#.#..|.##.##.|.#####.|###.###|#######",
  hospital: "..###..|..###..|#######|#######|#######|..###..|..###..",
  box: "#######|#..#..#|#..#..#|#..#..#|#.....#|#.....#|#######",
  calendar: ".#...#.|#######|#.....#|#.#.#.#|#.....#|#.#.#.#|#######",
  person: "..###..|..###..|..###..|.......|.#####.|#######|#######",
  play: ".#.....|.###...|.#####.|.######|.#####.|.###...|.#.....",
  stop: ".......|.#####.|.#####.|.#####.|.#####.|.#####.|.......",
  locate: "...#...|..###..|.#...#.|##.#.##|.#...#.|..###..|...#...",
  phone: "##.....|###....|##.....|.##....|.###.##|..#####|....##.",
  route: ".######|.....##|....#.#|...#..#|..#...#|.#.....|#......",
  globe: "..###..|.#.#.#.|#..#..#|#######|#..#..#|.#.#.#.|..###..",
  check: ".......|......#|.....##|#...##.|##.##..|.###...|..#....",
  close: "#.....#|.#...#.|..#.#..|...#...|..#.#..|.#...#.|#.....#",
};

export const dotPath = (cells) => cells.map(([x, y]) => `M${x * 10 + 5} ${y * 10 + 5}h.01`).join("");

function glyphPath(name) {
  const rows = (GLYPHS[name] ?? GLYPHS.Others).split("|");
  return dotPath(rows.flatMap((row, y) => [...row].flatMap((cell, x) => (cell === "#" ? [[x, y]] : []))));
}

// Leaflet markers take an HTML string.
export const glyphMarkup = (name) => `<svg class="glyph" viewBox="0 0 70 70"><path d="${glyphPath(name)}"/></svg>`;

export function Glyph({ name }) {
  return (
    <svg className="glyph" viewBox="0 0 70 70" aria-hidden="true">
      <path d={glyphPath(name)} />
    </svg>
  );
}

// `label` is what screen readers say; pass "" when the same value is already written next to it.
export function Dots({ text, label = text }) {
  const columns = [...String(text).toUpperCase()].flatMap((character) => [
    ...(FONT[character] ?? FONT[" "]).match(/../g).map((column) => parseInt(column, 16)),
    null,
  ]);
  columns.pop();

  const lit = [];
  const unlit = [];
  columns.forEach((column, x) => {
    if (column === null) return;
    for (let y = 0; y < 7; y++) (column & (1 << y) ? lit : unlit).push([x, y]);
  });

  return (
    <svg
      className="dots"
      viewBox={`0 0 ${columns.length * 10} 70`}
      role="img"
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
    >
      <path className="unlit" d={dotPath(unlit)} />
      <path d={dotPath(lit)} />
    </svg>
  );
}
