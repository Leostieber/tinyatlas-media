// Pose library for the 3D body, in centimetres. [x forward, h height, z out to the side]. Body 178 cm: standing hip 94, knee 50, shoulder 138.
// Seat top 46 → sitting hip 55, feet at x 38. Kneeling: knee centre 5.5, hip 49. Arms reach 57 to the wrist, the hand adds 18.
// legs: {at:[x,z], raise, yaw} planted foot (raise = heel up, turns around the ball) | {knee:[x,h,z], shin:deg, toes} | {ankle:[x,h,z], toes}
// arms: {sh, el, out} angles (0 hanging, 90 forward, 180 up) | {hand:[x,h,z] = wrist, pole = where the elbow points, fingers, palm, grip 0–1.2}
// flex: spine rounding (+) or arching (−) in degrees · headFwd: head glides forward/back in cm · gaze: 0 level, + looks down
const P = {}; const feet = (x = 0, o = {}) => ({ both: { at: [x], ...o } });
P.stand = { pelvis: [0, 94], legs: feet() };
P.arms_up = { ...P.stand, flex: 2, gaze: -2, arms: { both: { sh: 176, el: 3, out: 5, grip: 0.05 } } };
P.arms_front = { ...P.stand, arms: { both: { sh: 138, el: 6, out: 5, grip: 0.1 } } };
P.arms_arch = { ...P.stand, pelvis: [5, 93.4], torso: -7, flex: -46, gaze: -14, arms: { both: { sh: 176, el: 4, out: 5, grip: 0.05 } } };
// kneeling lat stretch, elbows on a chair seat: props {chair:{x:82, ry:180}}
const kn = { both: { knee: [0, 5.5], shin: -90, toes: -176 } }, pray = (x, h) => ({ both: { hand: [x, h, 5], pole: [1, -0.55, 0.35], fingers: [-0.35, 1, 0], palm: [0, 0, -1], grip: 0.05 } });
P.kneel_tall = { pelvis: [0, 49.3], legs: kn, arms: { both: { sh: 30, el: 25 } } };
P.kneel_chair = { pelvis: [-1, 49.3], torso: 78, flex: 10, gaze: 62, legs: kn, arms: pray(63, 77) };
P.kneel_sink = { pelvis: [-5, 49], torso: 95, flex: -14, gaze: 84, legs: kn, arms: pray(59, 76) };
P.kneel_sag = { pelvis: [-1, 48.6], torso: 88, flex: -62, gaze: 40, legs: kn, arms: pray(63, 77) };
// standing lat stretch, straight arms on a desk: props {desk:{x:88}}
const dh = { both: { hand: [99, 80.5, 16], pole: [0, -0.6, 1], fingers: [1, -0.12, 0], palm: [0, -1, 0], grip: 0.05 } };
P.desk_hinge = { pelvis: [10, 94], torso: 68, flex: 8, gaze: 58, legs: feet(8), arms: dh };
P.desk_drop = { pelvis: [1, 92.5], torso: 99, flex: -14, gaze: 96, legs: feet(8), arms: dh };
// standing quad stretch, near leg; far hand on a chair back: props {chair:{x:50, z:-18}}
const hold = { hand: [27, 93, 18], pole: [-0.5, -0.4, 0.6], fingers: [0.75, -0.65, 0], palm: [-0.35, -0.8, 0], grip: 0.9 }, grab = (x, h) => ({ hand: [x, h, 14], pole: [-1, 0.1, 0.5], fingers: [-0.25, -1, -0.1], palm: [0.9, -0.1, -0.35], grip: 0.9 });
P.stand_hold = { ...P.stand, arms: { near: {}, far: hold } };
P.quad = { pelvis: [2, 94], torso: 0, flex: 2, legs: { near: { knee: [-6, 50, 10], shin: 206, toes: -235 }, far: { at: [0] } }, arms: { near: grab(-28.5, 96), far: hold } };
P.quad_bad = { pelvis: [-3, 93.6], torso: 13, flex: 20, gaze: 14, legs: { near: { knee: [19, 55, 11], shin: 197, toes: -230 }, far: { at: [0] } }, arms: { near: grab(-3, 100), far: hold } };
// back to the wall: props {wall:{x:-12.5, ry:180}}
P.wall_ok = { pelvis: [0.5, 94], torso: -1, flex: 0, headFwd: -3.5, gaze: 2, legs: feet(-3), arms: { both: { sh: -3, el: 10, out: 9 } } };
P.wall_gap = { ...P.wall_ok, torso: 0, flex: 16, headFwd: 6.5, gaze: -3 };
// sitting: props {chair:{x:0}} or {stool:{x:0}}
const lap = { both: { hand: [25, 63, 13], pole: [-1, -0.2, 0.5], fingers: [1, -0.25, 0], palm: [0, -1, 0], grip: 0.25 } };
P.sit = { pelvis: [0, 55], torso: 0, flex: 2, legs: feet(38), arms: lap };
P.sit_slouch = { pelvis: [2, 54], torso: 16, flex: 52, headFwd: 7, gaze: 16, legs: feet(38), arms: { both: { ...lap.both, hand: [33, 63, 12] } } };
P.sit_headfwd = { ...P.sit, flex: 14, headFwd: 8.5, gaze: -5 };
P.sit_tuck = { ...P.sit, flex: 0, headFwd: -3.2, gaze: 6 };
P.sit_nod = { ...P.sit, flex: 10, headFwd: 3.5, gaze: 42 };
P.sit_reach = { ...P.sit, torso: -2, flex: -8, gaze: -6, arms: { both: { hand: [2, 157.5, 5], pole: [0.3, 0, 1], fingers: [0, 1, 0], palm: [0, 0, -1], grip: 0.1 } } };
P.sit_open = { ...P.sit, torso: -4, flex: -24, protract: -3.5, gaze: -12, arms: { both: { hand: [-22, 66, 5], pole: [-1, 0.2, 0.7], fingers: [-0.5, -1, -0.3], palm: [0.6, 0, -0.8], grip: 0.7 } } };
P.sit_fold = { ...P.sit, torso: 84, flex: 58, gaze: 112, legs: { both: { at: [36, 15] } }, arms: { both: { hand: [45, 17, 9], pole: [-0.6, 0.2, 1], fingers: [0.1, -1, 0], palm: [-0.4, 0, -1], grip: 0.3 } } };
// deep squat; with door frame: props {door:{x:42}}
const sq = (o = {}) => ({ both: { at: [8, 17], yaw: 24, pole: [1, 0.35, 0.62], ...o } }), post = h => ({ both: { hand: [36.5, h, 8.4], pole: [-0.2, -1, 0.7], fingers: [1, 0.3, 0.06], palm: [0.06, 0, -1], grip: 1.15 } });
P.squat = { pelvis: [-15, 27], torso: 27, flex: 20, gaze: 4, legs: sq(), arms: { both: { sh: 84, el: 4, out: 3, grip: 0.1 } } };
P.squat_heels = { ...P.squat, pelvis: [-1, 36], torso: 32, legs: sq({ raise: 38 }) };
P.door_stand = { pelvis: [-6, 94], legs: { both: { at: [-4, 14], yaw: 20 } }, arms: post(106) };
P.door_squat = { pelvis: [-19, 27.5], torso: 14, flex: 12, gaze: 0, legs: sq(), arms: post(80) };
P.door_squat_in = { ...P.door_squat, legs: sq({ pole: [1, 0.35, -0.15] }) };
// seated knee hug, near leg
const hug = (x, h) => ({ near: { hand: [x, h, 15], pole: [-0.7, -0.5, 0.8], fingers: [0.25, -0.1, -1], palm: [-1, 0, -0.2], grip: 0.7 }, far: { hand: [x, h - 2, -5], pole: [-0.7, -0.5, 0.8], fingers: [0.25, 0, -1], palm: [-1, 0, -0.2], grip: 0.7 } });
P.hug = { pelvis: [2, 55.9], torso: -2, flex: 2, gaze: 0, legs: { near: { knee: [30, 89, 10], shin: 4, toes: -14 }, far: { at: [40] } }, arms: hug(38, 81) };
P.hug_round = { pelvis: [2, 54.6], torso: 26, flex: 66, headFwd: 5, gaze: 46, legs: { near: { knee: [36, 76, 10], shin: -5, toes: -14 }, far: { at: [40] } }, arms: hug(41, 68) };
P.sit_edge = { ...P.sit, pelvis: [2, 55], legs: feet(40), arms: { both: { ...lap.both, hand: [27, 63, 13] } } };
// ---- characters (wider shoulders and stance: R.configure in figure3d.js). f_ = Flexander, j_ = Limber Jack
const hf = (o = {}) => ({ both: { at: [0, 14], yaw: 14, ...o } }), hip = { hand: [4, 102, 23], pole: [-0.5, -0.1, 1], fingers: [0.75, -0.45, -0.35], palm: [-0.1, 0, -1], grip: 0.35 };
P.f_stand = { pelvis: [0, 94], torso: -2, flex: -5, legs: hf() };
P.f_statue = { ...P.f_stand, gaze: 6, look: -18, legs: { near: { at: [4, 15], yaw: 22 }, far: { at: [-3, 13], yaw: 14 } }, arms: { near: hip, far: { sh: 12, el: 40, out: 20 } } };
P.f_hips = { ...P.f_stand, arms: { both: hip } };
P.f_point = { ...P.f_stand, arms: { near: { hand: [46, 141, 50], pole: [0, -1, 0.3], fingers: [0.84, -0.02, 0.5], palm: [0.1, -1, 0], grip: 1.15, point: 1 }, far: hip } };
P.f_flex = { ...P.f_stand, flex: -10, arms: { both: { hand: [3, 164, 43], pole: [-0.1, -0.25, 1], fingers: [0.15, 0.7, -0.7], palm: [-0.1, -0.7, -0.7], grip: 1.2 } } };
const kl = x => ({ near: { knee: [-18, 6.5, 11], shin: -90, toes: -176 }, far: { at: [x, 13], yaw: 6 } });
P.f_kneel = { pelvis: [-12, 50], torso: 0, flex: 0, legs: kl(46), arms: { both: { ...hip, hand: [-6, 58, 25] } } };
P.f_lunge = { pelvis: [8, 42], torso: -3, flex: -8, gaze: -4, legs: kl(46), arms: { both: { ...hip, hand: [13, 50, 25] } } };
const col = { hand: [3, 166, 56], pole: [-0.15, -1, 0.45], fingers: [0, 1, 0], palm: [1, 0, 0], grip: 0.12 };
P.f_col = { pelvis: [-4, 94], torso: 0, flex: 0, legs: { near: { at: [14, 13], yaw: 10 }, far: { at: [-12, 13], yaw: 10 } }, arms: { near: {}, far: col } };
P.f_chest = { pelvis: [10, 92.4], torso: 5, flex: -10, twist: 10, protract: -1.5, gaze: 0, legs: { near: { at: [26, 13], yaw: 10 }, far: { at: [-12, 13], yaw: 10 } }, arms: { near: hip, far: col } };
P.f_reach = { ...P.f_stand, arms: { near: { sh: 176, el: 6, out: 6, grip: 0.1 }, far: hip } };
P.f_side = { pelvis: [0, 93.4, 5], torso: 0, flex: -4, side: -32, legs: hf(), arms: { near: { sh: 178, el: 0, out: -22, outF: -44, grip: 0.08 }, far: { ...hip, hand: [4, 100, 19] } } };
P.j_lift = { ...P.f_stand, flex: -8, gaze: -6, arms: { both: { hand: [2, 193, 33], pole: [0.2, 0, 1], fingers: [-1, 0.25, 0], palm: [0.2, 1, 0], grip: 0.35 } } };
P.j_press = { ...P.f_stand, flex: -6, arms: { both: { hand: [5, 181, 38], pole: [0.1, -0.35, 1], fingers: [-1, 0.25, 0], palm: [0.2, 1, 0], grip: 0.35 } } };
P.j_toes = { pelvis: [-11, 91], torso: 74, flex: 52, gaze: 78, legs: hf(), arms: { both: { hand: [27, 50, 12], pole: [-0.6, 0.2, 0.8], fingers: [0.1, -1, 0], palm: [-0.8, 0, -0.5], grip: 0.05 } } };
P.j_heel = { pelvis: [0, 93.6], torso: 2, flex: -4, legs: { near: { ankle: [72, 53, 11], toes: 80 }, far: { at: [0, 13], yaw: 8 } }, arms: { both: hip } };
P.j_hinge = { pelvis: [-5, 92.8], torso: 46, flex: -14, gaze: 26, legs: { near: { ankle: [72, 53, 11], toes: 84 }, far: { at: [0, 13], yaw: 8 } }, arms: { both: { ...hip, hand: [6, 99, 25] } } };
const tr = h => ({ both: { hand: [47, h, 13], pole: [-0.3, -1, 0.55], fingers: [0.25, 1, 0.05], palm: [1, -0.1, -0.35], grip: 0.12 } });
P.j_push = { pelvis: [-8, 87], torso: 15, flex: 0, gaze: 4, legs: { near: { at: [-41, 12], yaw: 2, raise: 34 }, far: { at: [12, 12], yaw: 4 } }, arms: tr(131) };
P.j_calf = { pelvis: [-5, 85], torso: 17, flex: -4, gaze: 4, legs: { near: { at: [-41, 12], yaw: 2 }, far: { at: [12, 12], yaw: 4 } }, arms: tr(129) };
const trf = { hand: [45, 132, 16], pole: [-0.3, -1, 0.55], fingers: [0.25, 1, 0.05], palm: [1, -0.1, -0.35], grip: 0.12 };
P.j_tree = { ...P.f_stand, arms: { near: {}, far: trf } };
P.j_quad = { pelvis: [1, 94], torso: 0, flex: -2, legs: { near: { knee: [-5, 50, 12], shin: 206, toes: -235 }, far: { at: [0, 11], yaw: 6 } }, arms: { near: { hand: [-29, 97, 17], pole: [-1, 0.1, 0.5], fingers: [-0.25, -1, -0.1], palm: [0.9, -0.1, -0.35], grip: 0.9 }, far: trf } };
module.exports = P;
