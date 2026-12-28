// The little dance at the end of every character reel, on the beat of the music. Each move is a list of poses, one per beat; own, generic moves only (no choreography of a game or an artist).
// figure3d.js: "dance": {"moves": ["disco", "pecs"], "go": "flex", "beats": 4}  → every move runs `beats` beats, then the next one
const R = require('./rig'); const { clamp } = R.V, smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const legs = { both: { at: [0, 15], yaw: 18, pole: [1, 0.25, 0.35] } }, hip = { hand: [4, 99, 24], pole: [-0.5, -0.1, 1], fingers: [0.75, -0.45, -0.35], palm: [-0.1, 0, -1], grip: 1.1 };
const up = (h, z) => ({ hand: [6, h, z], pole: [0.2, -0.4, 1], fingers: [-0.8, 0.35, 0], palm: [0.2, 1, 0], grip: 0.1 }), swing = (sh, el) => ({ sh, el, out: 12, grip: 1.15 });
const bent = (h, f) => ({ hand: [6, h, 55], pole: [-0.3, h > 140 ? -0.4 : 0.4, 1], fingers: [0.1, f, 0.35], palm: [f > 0 ? 0.1 : 0, f > 0 ? 0.9 : -0.9, f > 0 ? 0.4 : 0.4], grip: 0.08 });
const fist = (h, f, z) => ({ hand: [f, h, z], pole: [-0.2, h > 150 ? -0.35 : -0.9, 1], fingers: h > 150 ? [0.1, 1, -0.05] : [0.5, 0.8, -0.1], palm: h > 150 ? [1, -0.1, 0] : [-0.7, 0.4, -0.4], grip: 1.2 }), wide = { both: { at: [0, 21], yaw: 24, pole: [1, 0.25, 0.5] } };
const P = (o, l = legs) => ({ torso: -1, flex: -4, gaze: 0, legs: l, ...o });
const knee = s => ({ [s]: { knee: [32, 92, 14], shin: -8, toes: -22 }, [s === 'near' ? 'far' : 'near']: { at: [0, 9], yaw: 10 } });
const MOVES = {
  disco: [P({ pelvis: [0, 90, -7], side: 10, arms: { near: { sh: 152, el: 2, out: 34, grip: 1.15, point: 1 }, far: hip } }), P({ pelvis: [3, 85, 8], side: -11, torso: 8, gaze: 14, arms: { near: { hand: [25, 92, -9], pole: [-0.4, -0.2, 1], fingers: [0.4, -0.8, -0.4], palm: [-0.6, -0.4, -0.4], grip: 1.15, point: 1 }, far: hip } })],
  roof: [P({ pelvis: [0, 85, 8], side: -9, arms: { near: up(176, 31), far: up(176, 31) } }), P({ pelvis: [0, 91, 0], arms: { near: up(188, 28), far: up(188, 28) } }), P({ pelvis: [0, 85, -8], side: 9, arms: { near: up(176, 31), far: up(176, 31) } }), P({ pelvis: [0, 91, 0], arms: { near: up(188, 28), far: up(188, 28) } })],
  twist: [P({ pelvis: [-4, 82, 4], twist: 30, torso: 10, arms: { near: swing(34, 82), far: swing(-28, 74) } }), P({ pelvis: [-6, 77, -4], twist: -30, torso: 12, arms: { near: swing(-28, 74), far: swing(34, 82) } }), P({ pelvis: [-8, 72, 4], twist: 30, torso: 14, arms: { near: swing(34, 82), far: swing(-28, 74) } }), P({ pelvis: [-4, 82, -4], twist: -30, torso: 10, arms: { near: swing(-28, 74), far: swing(34, 82) } })],
  pharaoh: [P({ pelvis: [0, 88, 5], side: -4, tilt: 9, arms: { near: bent(163, 1), far: bent(116, -1) } }), P({ pelvis: [0, 88, -5], side: 4, tilt: -9, arms: { near: bent(116, -1), far: bent(163, 1) } })],
  march: [P({ pelvis: [0, 92, -5], side: 5, arms: { near: swing(-34, 80), far: swing(46, 84) } }, knee('near')), P({ pelvis: [0, 92, 5], side: -5, arms: { near: swing(46, 84), far: swing(-34, 80) } }, knee('far'))],
  rave: [P({ pelvis: [0, 86, 5], side: -8, twist: 10, gaze: -6, arms: { near: fist(180, 14, 27), far: fist(126, 25, 28) } }, wide), P({ pelvis: [0, 86, -5], side: 8, twist: -10, gaze: -6, arms: { near: fist(126, 25, 28), far: fist(180, 14, 27) } }, wide)],
  headbang: [P({ pelvis: [-7, 82, 0], torso: 24, gaze: 30, arms: { both: fist(108, 34, 30) } }, wide), P({ pelvis: [2, 88, 0], torso: -7, gaze: -16, arms: { both: fist(124, 28, 32) } }, wide)],
  pecs: [P({ pelvis: [0, 93.5, 0], torso: -4, flex: -10, arms: { both: hip } }), P({ pelvis: [0, 93.5, 0], torso: -4, flex: -10, arms: { both: hip } })],
};
// pose at beat b (float) since the dance started; pec = chest muscle bounce [near, far]
function at(moves, b, per = 4) {
  const T = i => { const m = MOVES[moves[Math.min(moves.length - 1, Math.floor(i / per)) ]]; if (!m) throw new Error('unknown dance move ' + moves); return R.solve(m[i % per % m.length]); };
  const i = Math.floor(b), u = b - i, p = R.blend(T(i), T(i + 1), smooth((u - 0.08) / 0.92)), name = moves[Math.min(moves.length - 1, Math.floor(b / per))], still = name === 'pecs' ? 0.15 : 1;
  const dip = (0.5 + 0.5 * Math.cos(u * 2 * Math.PI)) * 3.2 * still, q = { ...p, pelvis: [p.pelvis[0], p.pelvis[1] - dip, p.pelvis[2]] };
  const pop = x => { x = ((x % 1) + 1) % 1; x = Math.min(x, 1 - x); return Math.max(0, 1 - (x / 0.26) ** 2); }; if (name === 'pecs') q.side = (pop(b) - pop(b + 0.5)) * 3; return { pose: q, pec: name === 'pecs' ? [pop(b), pop(b + 0.5)] : [0, 0], face: name === 'pecs' ? 'calm' : 'happy' };
}
module.exports = { at, MOVES };
