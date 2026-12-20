// Pose library for figure.js. Side view, facing right (+x). Coordinates: [dx from centre, height above floor] in px.
// pelvis: hip joint · torso: lean in degrees (+ forward) · curve: spine (+ rounded back, - arched) · head: tilt (+ down)
// legs.near / legs.far: {ankle:[x,h]} (IK, knee forward) | {knee:[x,h], shin: deg} (kneeling) ; foot: deg (96 = flat)
// arms.near / arms.far: {hand:[x,h], bend} (IK) | {shoulder: deg, elbow: deg} (0 = hanging, 90 = forward, 180 = overhead)
// near = the side facing the camera (drawn in front, brighter).
const P = {};

P.stand = { pelvis: [0, 352], torso: 0, curve: 0.05, head: 0,
  legs: { near: { ankle: [10, 22], foot: 96 }, far: { ankle: [-10, 22], foot: 96 } },
  arms: { near: { shoulder: 6, elbow: 8 }, far: { shoulder: -4, elbow: 8 } } };

// slumped on a stool (the "desk" posture)
P.sit_slouch = { pelvis: [-82, 232], torso: 16, curve: 0.75, head: 26,
  legs: { near: { ankle: [118, 22], foot: 96 }, far: { ankle: [96, 22], foot: 96 } },
  arms: { near: { hand: [80, 262], bend: 'down' }, far: { hand: [62, 266], bend: 'down' } } };

// ---- half-kneeling hip flexor stretch (near leg = back leg, knee down; far leg = front foot flat)
const knee = { knee: [-55, 24], shin: -112, foot: 8 };
P.kneel_hf = { pelvis: [-30, 196], torso: 0, curve: 0.05, head: 0,
  legs: { near: knee, far: { ankle: [140, 22], foot: 96 } },
  arms: { near: { shoulder: 10, elbow: 14 }, far: { shoulder: 4, elbow: 16 } } };
P.kneel_hf_tuck = { ...P.kneel_hf, torso: -3, curve: 0.14 };
P.kneel_hf_fwd = { pelvis: [16, 186], torso: -3, curve: 0.12, head: 0,
  legs: { near: knee, far: { ankle: [140, 22], foot: 96 } },
  arms: { near: { shoulder: 10, elbow: 14 }, far: { shoulder: 4, elbow: 16 } } };
P.kneel_hf_reach = { ...P.kneel_hf_fwd, torso: -6, head: -6,
  arms: { near: { shoulder: 172, elbow: 6 }, far: { shoulder: 6, elbow: 16 } } };
P.kneel_hf_arch = { ...P.kneel_hf_fwd, torso: -15, curve: -0.6, head: -10,
  arms: { near: { shoulder: 168, elbow: 6 }, far: { shoulder: 6, elbow: 16 } } };

// ---- hands and knees (cat-cow): knees under hips, hands under shoulders (arms nearly straight), tops of feet on the floor
const qLegs = { near: { knee: [-48, 24], shin: -90, foot: -86 }, far: { knee: [-60, 24], shin: -90, foot: -86 } };
const qArms = { near: { hand: [142, 20], bend: 'back' }, far: { hand: [128, 20], bend: 'back' } };
P.quad = { pelvis: [-50, 203], torso: 68, curve: 0, head: 8, legs: qLegs, arms: qArms };
P.cat = { pelvis: [-50, 206], torso: 70, curve: 0.8, head: 52, legs: qLegs, arms: qArms };
P.cow = { pelvis: [-50, 201], torso: 65, curve: -0.6, head: -30, legs: qLegs, arms: qArms };
P.quad_nod_down = { ...P.quad, head: 55 };   // mistake: only the head moves, the spine stays flat
P.quad_nod_up = { ...P.quad, head: -40 };

// ---- standing toe-touch / hip hinge
P.hinge = { pelvis: [-40, 345], torso: 70, curve: 0.08, head: -20,
  legs: { near: { ankle: [10, 22], foot: 96 }, far: { ankle: [-10, 22], foot: 96 } },
  arms: { near: { shoulder: 0, elbow: 4 }, far: { shoulder: -6, elbow: 4 } } };
P.fold = { pelvis: [-55, 340], torso: 115, curve: 0.55, head: -10,
  legs: { near: { ankle: [10, 22], foot: 96 }, far: { ankle: [-10, 22], foot: 96 } },
  arms: { near: { hand: [40, 60], bend: 'fwd' }, far: { hand: [25, 62], bend: 'fwd' } } };

// ---- deep squat
P.squat = { pelvis: [-70, 120], torso: 32, curve: 0.25, head: -30,
  legs: { near: { ankle: [40, 22], foot: 96 }, far: { ankle: [25, 22], foot: 96 } },
  arms: { near: { shoulder: 75, elbow: 10 }, far: { shoulder: 70, elbow: 10 } } };

module.exports = P;
