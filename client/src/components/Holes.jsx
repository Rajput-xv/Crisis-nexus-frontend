import { useEffect, useRef } from "react";

const TURN = 2 * Math.PI;
const RINGS = 18;
const LAST_RING = RINGS * 2.1;
const HOLE = "#260d02";
const EDGE = "rgb(255 255 255 / 0.3)";
const NONE = [];

function edges(element, box) {
  const { left, top, right, bottom } = element.getBoundingClientRect();
  return { left: left - box.left, top: top - box.top, right: right - box.left, bottom: bottom - box.top };
}

const gapTo = ({ left, top, right, bottom }, x, y) =>
  Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom));

function punch(panel, disc, seams, lamps) {
  const box = panel.getBoundingClientRect();
  const face = disc.getBoundingClientRect();
  const radius = face.width / 2;
  const unit = Math.max(3, radius / RINGS);
  const centre = { x: face.left - box.left + radius, y: face.top - box.top + radius };
  const solids = [...panel.querySelectorAll("[data-solid]")].map((element) => edges(element, box));
  const labels = [...disc.querySelectorAll("[data-label]")].map((element) => edges(element, box));
  const lit = lamps.map(({ x, y, urgency }) => ({ x: centre.x + x * radius, y: centre.y + y * radius, urgency }));
  const clear = Math.max(15, radius * 0.055) + unit * 0.35;
  const plain = seams.map((share) => Math.round(share * RINGS));

  const holes = [];
  for (let ring = 1; ring < LAST_RING; ring++) {
    if (plain.includes(ring)) continue;
    const count = Math.round(TURN * ring);
    const fade = Math.min(1, (LAST_RING - ring) / RINGS);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * TURN;
      const x = centre.x + ring * unit * Math.sin(angle);
      const y = centre.y - ring * unit * Math.cos(angle);
      if (x < -unit || x > box.width + unit) continue;
      if (y < -unit || y > box.height + unit) continue;
      if (lit.some((lamp) => Math.hypot(lamp.x - x, lamp.y - y) < clear)) continue;
      if (labels.some((label) => gapTo(label, x, y) < unit * 0.35)) continue;
      // Holes close up around the words and controls, so nothing is printed over a hole.
      const room = Math.min(1, ...solids.map((solid) => (gapTo(solid, x, y) - 6) / 110));
      const size = unit * 0.33 * room * fade;
      if (size > 0.6) holes.push({ x, y, ring, size });
    }
  }
  return { holes, unit, width: box.width, height: box.height, calls: lit.filter(({ urgency }) => urgency === "High") };
}

// The speaker grille: rings of holes around `disc` that fill the parent element. `seams` are rings without holes,
// `lamps` push the holes aside (urgent ones send out waves) and `voice` holds the time of the last spoken word.
export default function Holes({ disc, seams = NONE, lamps = NONE, voice }) {
  const canvas = useRef();

  useEffect(() => {
    const surface = canvas.current;
    const panel = surface.parentElement;
    const centre = disc.current;
    const context = surface.getContext("2d");
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const opened = (surface.opened ??= performance.now());
    const hand = { x: 0, y: 0, moved: -Infinity };
    let plate;
    let frame;
    let onScreen = true;

    function draw(now) {
      const word = Math.max(0, 1 - (now - (voice?.current ?? -Infinity)) / 280);
      const touch = Math.max(0, 1 - (now - hand.moved) / 700);
      // The waves call for five seconds, and again while somebody listens or touches the grille.
      const calls = now - opened < 5000 || word || touch ? plate.calls : NONE;
      const wave = plate.unit * 8;
      const front = ((now / 3200) % 1) * wave;

      const sizes = plate.holes.map(({ x, y, ring, size }) => {
        if (still) return size;
        let swell = 1 + word * 0.42 * Math.sin(ring * 0.9 - now / 40);
        if (touch) swell += touch * 0.45 * Math.exp(-((x - hand.x) ** 2 + (y - hand.y) ** 2) / 4200);
        for (const call of calls) {
          const offset = (Math.hypot(call.x - x, call.y - y) - front) / plate.unit;
          if (Math.abs(offset) < 2) swell += (1 - front / wave) * 0.6 * Math.exp(-(offset ** 2));
        }
        const open = Math.min(1, Math.max(0, (now - opened - ring * 26) / 260));
        return Math.min(plate.unit * 0.47, size * swell) * open;
      });

      context.clearRect(0, 0, plate.width, plate.height);
      for (const [drop, colour] of [
        [Math.max(1, plate.unit * 0.07), EDGE],
        [0, HOLE],
      ]) {
        context.beginPath();
        plate.holes.forEach(({ x, y }, i) => {
          context.moveTo(x + sizes[i], y + drop);
          context.arc(x, y + drop, sizes[i], 0, TURN);
        });
        context.fillStyle = colour;
        context.fill();
      }
      plate.moving = word || touch || now - opened < 5200;
    }

    function tick(now) {
      const disturbed = plate?.moving || now - (voice?.current ?? -Infinity) < 300 || now - hand.moved < 800;
      if (onScreen && disturbed) draw(now);
      frame = requestAnimationFrame(tick);
    }

    const resize = new ResizeObserver(() => {
      plate = punch(panel, centre, seams, lamps);
      const density = Math.min(devicePixelRatio, 2);
      surface.width = plate.width * density;
      surface.height = plate.height * density;
      context.setTransform(density, 0, 0, density, 0, 0);
      draw(performance.now());
    });
    const sight = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
    });
    const follow = ({ clientX, clientY }) => {
      const { left, top } = surface.getBoundingClientRect();
      Object.assign(hand, { x: clientX - left, y: clientY - top, moved: performance.now() });
    };

    resize.observe(surface);
    panel.querySelectorAll("[data-solid], [data-label]").forEach((words) => resize.observe(words));
    sight.observe(surface);
    if (!still) {
      panel.addEventListener("pointermove", follow);
      frame = requestAnimationFrame(tick);
    }
    return () => {
      resize.disconnect();
      sight.disconnect();
      panel.removeEventListener("pointermove", follow);
      cancelAnimationFrame(frame);
    };
  }, [disc, seams, lamps, voice]);

  return <canvas ref={canvas} className="holes" aria-hidden="true" />;
}
