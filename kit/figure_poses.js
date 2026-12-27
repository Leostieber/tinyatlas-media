// Pose library for figure.js. Side view, facing right (+x). Coordinates: [dx from centre, height above floor] in px.
// pelvis: hip joint · torso: lean in degrees (+ forward) · curve: spine (+ rounded back, - arched) · head: tilt (+ down)
// chin: nods the face only (+ down), e.g. head -8 + chin 12 = chin tuck (head glides back, face level)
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

// ---- toe-touch self-test (legs straight)
P.fold_straight = { pelvis: [-66, 362], torso: 112, curve: 0.5, head: 22,
  legs: { near: { ankle: [10, 22], foot: 96 }, far: { ankle: [-10, 22], foot: 96 } },
  arms: { near: { hand: [96, 58], bend: 'back' }, far: { hand: [84, 60], bend: 'back' } } };
P.fold_half = { pelvis: [-52, 364], torso: 76, curve: 0.3, head: 6,
  legs: { near: { ankle: [10, 22], foot: 96 }, far: { ankle: [-10, 22], foot: 96 } },
  arms: { near: { hand: [128, 172], bend: 'back' }, far: { hand: [116, 176], bend: 'back' } } };

// ---- seated hamstring stretch on the edge of a chair (stool prop): near leg straight, heel down, toes up
const shLegs = { near: { ankle: [252, 28], foot: 150 }, far: { ankle: [96, 22], foot: 96 } };
P.seat_ham = { pelvis: [-30, 238], torso: 2, curve: 0.05, head: 0, legs: shLegs,
  arms: { near: { hand: [96, 252], bend: 'back' }, far: { hand: [80, 256], bend: 'back' } } };
P.seat_ham_hinge = { pelvis: [-30, 238], torso: 38, curve: -0.05, head: -10, legs: shLegs,
  arms: { near: { hand: [176, 176], bend: 'back' }, far: { hand: [160, 182], bend: 'back' } } };
P.seat_ham_round = { pelvis: [-30, 238], torso: 52, curve: 0.85, head: 32, legs: shLegs,
  arms: { near: { hand: [250, 96], bend: 'back' }, far: { hand: [236, 100], bend: 'back' } } };

// ---- doorway chest stretch (near forearm on a door post drawn behind the body at dx -172; wrist stays at [-170, 664])
const dWrist = { hand: [-170, 664], bend: 'down' };
P.door_setup = { pelvis: [-30, 352], torso: 0, curve: 0.05, head: 0,
  legs: { near: { ankle: [-20, 22], foot: 96 }, far: { ankle: [-40, 22], foot: 96 } },
  arms: { near: dWrist, far: { shoulder: -4, elbow: 10 } } };
P.door_step = { pelvis: [-10, 348], torso: 6, curve: -0.05, head: -4,
  legs: { near: { ankle: [-64, 22], foot: 92 }, far: { ankle: [112, 22], foot: 96 } },
  arms: { near: dWrist, far: { shoulder: 4, elbow: 12 } } };
P.door_step_head = { ...P.door_step, torso: 10, curve: 0.25, head: 34 };   // mistake: head and shoulders slump forward


// ---- standing wall calf stretch (wall in front at dx 350, props {wall:{x:350, side:'right'}}; near leg = back leg)
const wHands = { near: { hand: [318, 548], bend: 'down' }, far: { hand: [304, 556], bend: 'down' } };
P.wall_stand = { pelvis: [70, 350], torso: 6, curve: 0.05, head: -2,
  legs: { near: { ankle: [80, 22], foot: 96 }, far: { ankle: [60, 22], foot: 96 } }, arms: wHands };
P.calf_step = { pelvis: [20, 336], torso: 18, curve: 0.04, head: -6,
  legs: { near: { ankle: [-150, 58], foot: 42 }, far: { ankle: [86, 22], foot: 96 } }, arms: wHands };
P.calf_set = { pelvis: [-26, 338], torso: 16, curve: 0.04, head: -6,
  legs: { near: { ankle: [-172, 22], foot: 93 }, far: { ankle: [92, 22], foot: 96 } }, arms: wHands };
P.calf_lean = { pelvis: [8, 330], torso: 28, curve: 0.0, head: -14,
  legs: { near: { ankle: [-172, 22], foot: 93 }, far: { ankle: [92, 22], foot: 96 } }, arms: wHands };
P.calf_heel_up = { pelvis: [14, 336], torso: 26, curve: 0.02, head: -12,
  legs: { near: { ankle: [-150, 64], foot: 38 }, far: { ankle: [92, 22], foot: 96 } }, arms: wHands };

// ---- arms-overhead self-test (standing) → kneeling lat stretch with elbows on a chair (stool:{x:225} in front)
P.arms_up = { ...P.stand, head: -2, arms: { near: { shoulder: 177, elbow: 2 }, far: { shoulder: 173, elbow: 2 } } };
P.arms_up_short = { ...P.stand, head: 0, arms: { near: { shoulder: 140, elbow: 8 }, far: { shoulder: 136, elbow: 8 } } };
P.arms_up_arch = { ...P.stand, pelvis: [10, 350], torso: -9, curve: -0.6, head: -8, arms: { near: { shoulder: 178, elbow: 2 }, far: { shoulder: 174, elbow: 2 } } };
const kLegs = { near: { knee: [-170, 24], shin: -90, foot: -86 }, far: { knee: [-182, 24], shin: -90, foot: -86 } };
P.kneel_tall = { pelvis: [-176, 202], torso: 2, curve: 0.05, head: 0, legs: kLegs,
  arms: { near: { shoulder: 8, elbow: 10 }, far: { shoulder: 2, elbow: 10 } } };
P.kneel_chair = { pelvis: [-176, 200], torso: 84, curve: 0.1, head: 14, legs: kLegs,
  arms: { near: { hand: [106, 342], bend: 'fwd' }, far: { hand: [94, 346], bend: 'fwd' } } };
P.kneel_chair_sink = { pelvis: [-200, 196], torso: 98, curve: -0.15, head: 10, legs: kLegs,
  arms: { near: { hand: [78, 338], bend: 'fwd' }, far: { hand: [66, 342], bend: 'fwd' } } };
P.kneel_chair_sag = { pelvis: [-168, 188], torso: 96, curve: -0.8, head: -12, legs: kLegs,
  arms: { near: { hand: [92, 340], bend: 'fwd' }, far: { hand: [80, 344], bend: 'fwd' } } };

// ---- standing quad stretch, far hand on a desk (desk:{x0:100, x1:420, h:300}); near leg folded back, hand on the ankle
const dHand = { hand: [122, 322], bend: 'back' };
P.stand_desk = { ...P.stand, arms: { near: { shoulder: 6, elbow: 8 }, far: dHand } };
P.quad_grab = { pelvis: [0, 352], torso: 3, curve: 0.08, head: 0,
  legs: { near: { knee: [0, 176], shin: 205, foot: 238 }, far: { ankle: [-6, 22], foot: 96 } },
  arms: { near: { hand: [-73, 332], bend: 'back' }, far: dHand } };
P.quad_stretch = { pelvis: [2, 352], torso: 0, curve: 0.12, head: 0,
  legs: { near: { knee: [-26, 178], shin: 212, foot: 245 }, far: { ankle: [-6, 22], foot: 96 } },
  arms: { near: { hand: [-117, 324], bend: 'back' }, far: dHand } };
P.quad_bad = { pelvis: [6, 350], torso: 12, curve: 0.3, head: 6,
  legs: { near: { knee: [72, 196], shin: 210, foot: 240 }, far: { ankle: [-6, 22], foot: 96 } },
  arms: { near: { hand: [-16, 345], bend: 'back' }, far: dHand } };

// ---- wall head test (wall behind at dx -72, props {wall:{x:-72}}) → seated chin tucks
P.wall_back = { pelvis: [-8, 352], torso: -2, curve: 0.08, head: -4, chin: 4,
  legs: { near: { ankle: [-30, 22], foot: 96 }, far: { ankle: [-44, 22], foot: 96 } },
  arms: { near: { shoulder: 2, elbow: 6 }, far: { shoulder: -2, elbow: 6 } } };
P.wall_back_fwd = { ...P.wall_back, torso: 0, curve: 0.16, head: 32, chin: -22 };
P.sit_tall = { pelvis: [-82, 232], torso: 0, curve: 0.05, head: 0,
  legs: { near: { ankle: [118, 22], foot: 96 }, far: { ankle: [96, 22], foot: 96 } },
  arms: { near: { hand: [44, 262], bend: 'down' }, far: { hand: [30, 266], bend: 'down' } } };
P.sit_head_fwd = { ...P.sit_tall, curve: 0.2, head: 22, chin: -14 };
P.chin_tuck = { ...P.sit_tall, head: -9, chin: 13 };
P.chin_nod = { ...P.sit_tall, head: 26, chin: 22 };   // mistake: nodding down instead of gliding back

// ---- deep squat self-test → supported squat holding a door frame (door:{x:230})
P.squat_heels_up = { pelvis: [-48, 160], torso: 38, curve: 0.3, head: -26,
  legs: { near: { ankle: [44, 64], foot: 40 }, far: { ankle: [30, 64], foot: 40 } },
  arms: { near: { shoulder: 78, elbow: 10 }, far: { shoulder: 72, elbow: 10 } } };
const doorHands = (h) => ({ near: { hand: [204, h], bend: 'down' }, far: { hand: [196, h + 8], bend: 'down' } });
P.stand_door = { pelvis: [30, 352], torso: 4, curve: 0.05, head: 0,
  legs: { near: { ankle: [40, 22], foot: 96 }, far: { ankle: [24, 22], foot: 96 } }, arms: doorHands(540) };
P.squat_hold = { pelvis: [-74, 118], torso: 22, curve: 0.15, head: -20,
  legs: { near: { ankle: [44, 22], foot: 96 }, far: { ankle: [30, 22], foot: 96 } }, arms: doorHands(390) };
P.squat_hold_heels = { pelvis: [-56, 150], torso: 26, curve: 0.2, head: -18,
  legs: { near: { ankle: [48, 62], foot: 40 }, far: { ankle: [34, 62], foot: 40 } }, arms: doorHands(400) };

// ---- seated chair routine: overhead reach (lats), chest opener (chest), forward fold (lower back)
P.sit_reach = { ...P.sit_tall, torso: -2, head: -4, arms: { near: { shoulder: 178, elbow: 0 }, far: { shoulder: 174, elbow: 0 } } };
P.sit_open = { ...P.sit_tall, torso: -6, curve: -0.25, head: -8, arms: { near: { hand: [-196, 278], bend: 'back' }, far: { hand: [-186, 284], bend: 'back' } } };
P.sit_fold = { ...P.sit_tall, torso: 80, curve: 0.75, head: 30, arms: { near: { hand: [70, 40], bend: 'fwd' }, far: { hand: [56, 44], bend: 'fwd' } } };

// ---- seated knee hug (glute): near knee pulled to the chest, sit tall
P.knee_hug = { ...P.sit_tall, torso: 2, curve: 0.04,
  legs: { near: { knee: [8, 384], shin: 8, foot: 96 }, far: { ankle: [96, 22], foot: 96 } },
  arms: { near: { hand: [34, 352], bend: 'down' }, far: { hand: [24, 356], bend: 'down' } } };
P.knee_lift = { ...P.knee_hug, legs: { near: { knee: [60, 290], shin: 4, foot: 96 }, far: { ankle: [96, 22], foot: 96 } },
  arms: { near: { hand: [80, 270], bend: 'down' }, far: { hand: [70, 274], bend: 'down' } } };
P.knee_hug_round = { ...P.knee_hug, torso: 26, curve: 0.85, head: 30,
  legs: { near: { knee: [14, 360], shin: 8, foot: 96 }, far: { ankle: [96, 22], foot: 96 } },
  arms: { near: { hand: [40, 330], bend: 'down' }, far: { hand: [30, 334], bend: 'down' } } };

module.exports = P;
