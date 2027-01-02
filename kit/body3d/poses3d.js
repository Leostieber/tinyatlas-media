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
// ---- Flexus Maximus, week 1: legs (j_ poses with {column:{x:65}} / {block:{x:78}}), neck, hips, seat, back
P.f_text = { pelvis: [-1, 94], torso: 4, flex: 18, gaze: 38, headFwd: 5, legs: hf(), arms: { both: { hand: [27, 118, 5.5], pole: [-0.5, -1, 0.7], fingers: [0.55, 0.8, -0.1], palm: [0.1, 0.1, -1], grip: 0.75 } } };
P.f_text_up = { ...P.f_text, flex: 4, torso: 1, gaze: 0, headFwd: 1 };
P.f_headfwd = { ...P.f_stand, torso: 1, flex: 14, headFwd: 9, gaze: -4 };
P.f_tuck = { ...P.f_stand, torso: -1, flex: -2, headFwd: -3, gaze: 6 };
P.f_ear = { ...P.f_stand, tilt: -30, shrug: -1.5 };
P.f_neck = { ...P.f_stand, flex: 2 };
P.f_behind = { ...P.f_stand, torso: -3, flex: -24, protract: -4, gaze: -10, arms: { both: { hand: [-23, 101, 6], pole: [-1, 0.2, 0.8], fingers: [-0.3, -1, -0.35], palm: [0.6, 0, -0.8], grip: 0.7 } } };
P.f_back = { ...P.f_stand, arms: { both: { sh: -6, el: 14, out: 13 } } };
const sq2 = { both: { at: [8, 20], yaw: 28, pole: [1, 0.35, 0.75] } };
P.f_wide = { pelvis: [0, 92.5], legs: sq2, arms: { both: { sh: 40, el: 60, out: 6 } } };
P.f_squat = { pelvis: [-15, 31], torso: 25, flex: 12, gaze: 2, legs: sq2, arms: { both: { sh: 80, el: 6, out: 4, grip: 0.1 } } };
const wide = { near: { at: [0, 50], yaw: 8, pole: [1, 0.1, 0.3] }, far: { at: [0, 34], yaw: 24, pole: [1, 0.2, 0.55] } };
P.f_astride = { pelvis: [-2, 80, 8], torso: 4, legs: wide, arms: { near: hip, far: { ...hip, hand: [4, 88, 15] } } };
P.f_astride.arms.near = { ...hip, hand: [4, 88, 31] };
P.f_sidelunge = { pelvis: [-15, 59, -23], torso: 26, flex: 4, gaze: 6, legs: wide, arms: { near: { hand: [27, 96, -17], pole: [-0.2, -1, 0.8], fingers: [0.4, 0.8, -0.6], palm: [0, 0, -1], grip: 0.7 }, far: { hand: [27, 96, 28], pole: [-0.2, -1, 0.8], fingers: [0.4, 0.8, -0.6], palm: [0, 0, -1], grip: 0.7 } } };
const lap2 = { both: { hand: [25, 68.5, 15], pole: [-1, -0.2, 0.6], fingers: [1, -0.25, 0], palm: [0, -1, 0], grip: 0.25 } }, seat = { both: { at: [38, 13], yaw: 10 } };
P.f_slouch = { pelvis: [2, 57], torso: 14, flex: 48, headFwd: 6, gaze: 14, legs: seat, arms: { both: { ...lap2.both, hand: [31, 69, 14] } } };
P.f_sit = { pelvis: [0, 57.3], torso: 0, flex: 0, legs: seat, arms: lap2 };
P.f_sit_reach = { ...P.f_sit, torso: -2, flex: -8, gaze: -8, arms: { both: { hand: [1, 159, 5.5], pole: [0.3, 0, 1], fingers: [0, 1, 0], palm: [0, 0, -1], grip: 0.1 } } };
P.f_sit_twist = { ...P.f_sit, twist: -42, flex: -4, arms: { near: { hand: [-15, 52.5, 20], pole: [-1, 0.1, 0.6], fingers: [-0.6, -0.5, 0.5], palm: [0, -1, 0], grip: 0.2 }, far: { hand: [27, 69, -13], pole: [0.2, -0.6, 1], fingers: [1, -0.2, -0.4], palm: [0, -1, 0], grip: 0.3 } } };
P.f_sit_fold = { ...P.f_sit, torso: 80, flex: 54, gaze: 112, legs: { both: { at: [36, 19], yaw: 12 } }, arms: { both: { hand: [46, 18, 9], pole: [-0.6, 0.2, 1], fingers: [0.1, -1, 0], palm: [-0.4, 0, -1], grip: 0.3 } } };
const four = { legs: { both: { knee: [0, 6.5, 11], shin: -90, toes: -176 } }, arms: { both: { hand: [47, 7, 21], pole: [-1, 0.1, 0.35], fingers: [1, -0.04, 0], palm: [0, -1, 0], grip: 0.04 } } };
P.f_four = { pelvis: [0, 50.4], torso: 76, flex: 4, gaze: 78, ...four };
P.f_cat = { pelvis: [2, 50.3], torso: 80, flex: 104, gaze: 142, ...four };
P.f_cow = { pelvis: [-1, 50.4], torso: 79, flex: -44, gaze: 42, ...four };
P.f_kneelseat = { ...P.kneel_chair, pelvis: [-1, 50.3], legs: four.legs, arms: { both: { hand: [65, 76, 6], pole: [1, -0.55, 0.35], fingers: [-0.35, 1, 0], palm: [0, 0, -1], grip: 0.05 } } };
P.f_sink = { ...P.f_kneelseat, pelvis: [-5, 50], torso: 94, flex: -16, gaze: 84, arms: { both: { hand: [61, 76, 6], pole: [1, -0.55, 0.35], fingers: [-0.35, 1, 0], palm: [0, 0, -1], grip: 0.05 } } };
P.f_child = { pelvis: [-39.3, 26.5], torso: 86, flex: 30, gaze: 106, legs: { both: { knee: [0, 6.5, 16], shin: [-1, 0, -0.28], toes: -176 } }, arms: { both: { hand: [56, 6, 17], pole: [-0.3, 1, 0.5], fingers: [1, -0.04, 0], palm: [0, -1, 0], grip: 0.04 } } };
// ---- training. Calisthenics on {bar:{x:12}} (golden bar 226 cm high), at home (floor), gym with "db": true (dumbbells)
const grip = { pole: [0.25, -1, 0.55], fingers: [0.25, 1, 0], palm: [1, -0.2, 0], grip: 1.05 }, hangLeg = (x, h) => ({ both: { ankle: [x, h, 7], toes: -38, pole: [1, 0.2, 0.1] } });
P.t_reach = { ...P.f_stand, gaze: -12, arms: { both: { sh: 172, el: 4, out: 6, grip: 0.3 } } };
P.t_hang = { pelvis: [7, 115.5], torso: 3, flex: -4, gaze: -6, legs: hangLeg(-4, 31), arms: { both: { hand: [9.5, 218, 29], ...grip } } };
P.t_scap = { pelvis: [5, 120.5], torso: -2, flex: -16, shrug: -5, gaze: -14, legs: hangLeg(-7, 36), arms: { both: { hand: [9.5, 218, 29], ...grip } } };
P.t_top = { pelvis: [-2, 168], torso: -8, flex: -14, gaze: -8, legs: hangLeg(-16, 78), arms: { both: { hand: [9.5, 218, 31], ...grip, pole: [0.1, -1, 0.7] } } };
const toe = { both: { at: [-92, 8], yaw: 0, raise: 74 } }, palmDown = { fingers: [1, -0.04, 0], palm: [0, -1, 0], grip: 0.04 };
P.t_push = { pelvis: [3.5, 46.5], torso: 69, flex: 0, gaze: 62, legs: toe, arms: { both: { hand: [46, 7, 25], pole: [-1, 0.2, 0.4], ...palmDown } } };
P.t_push_low = { pelvis: [8.2, 28.5], torso: 81, flex: 0, gaze: 72, legs: toe, arms: { both: { hand: [46, 7, 27], pole: [-1, 0.6, 0.75], ...palmDown } } };
P.t_plank = { pelvis: [7.4, 32], torso: 79, flex: 6, gaze: 74, legs: toe, arms: { both: { hand: [76, 5.5, 14], pole: [-0.6, -1, 0.15], fingers: [1, 0, -0.1], palm: [0, 0, -1], grip: 1.15 } } };
P.t_plank_sag = { ...P.t_plank, pelvis: [8, 23], torso: 76, flex: -34, gaze: 60 };
P.t_squat = { ...P.f_squat, pelvis: [-19, 44], torso: 33, flex: -4, gaze: 8 };
const dl = { both: { at: [0, 13], yaw: 10 } }, dbh = (x, h, z, o = {}) => ({ both: { hand: [x, h, z], pole: [-1, 0.1, 0.35], fingers: [0.05, -1, 0], palm: [-1, 0, 0], grip: 1.15, ...o } });
P.t_dl_top = { pelvis: [0, 94], torso: 0, flex: -6, legs: dl, arms: dbh(12, 84, 23) };
P.t_dl_low = { pelvis: [-17, 89], torso: 64, flex: -8, gaze: 44, legs: dl, arms: dbh(21, 60, 21) };
P.t_row = { pelvis: [-15, 87], torso: 56, flex: -8, gaze: 38, legs: dl, arms: dbh(25, 56, 22, { palm: [0, 0, -1] }) };
P.t_row_up = { ...P.t_row, arms: dbh(8, 83, 25, { pole: [-1, 0.9, 0.35], palm: [0, 0, -1], fingers: [0.15, -1, 0] }) };
const pr = (h, z, o) => ({ both: { hand: [6, h, z], pole: [0.35, -1, 0.5], fingers: [0.1, 1, 0], palm: [1, 0, 0], grip: 1.15, ...o } });
P.t_press = { ...P.f_stand, flex: 0, torso: 0, arms: pr(152, 40) };
P.t_press_up = { ...P.f_stand, flex: 0, torso: 0, gaze: -4, arms: pr(190, 27) };
P.t_rack = { ...P.f_stand, arms: { both: { sh: 6, el: 108, out: 8, grip: 1.15 } } };
// ---- from the stand into the stretch, step by step (figure3d: "steps")
P.g_stand = { ...P.f_stand, arms: { both: { sh: 5, el: 20, out: 14 } } };
P.g_step = { pelvis: [15, 90.5], torso: 3, flex: -2, legs: { near: { at: [0, 14], yaw: 10, raise: 8 }, far: { at: [34, 13], yaw: 6 } }, arms: { near: { sh: 16, el: 24, out: 14 }, far: { sh: -8, el: 22, out: 14 } } };
P.g_split = { pelvis: [-6, 78], torso: 4, flex: -2, legs: { near: { at: [-66, 12], yaw: 0, raise: 52 }, far: { at: [34, 13], yaw: 6 } }, arms: { both: { sh: 14, el: 30, out: 14 } } };
P.g_kneel = { pelvis: [-24, 50], torso: 0, flex: 0, legs: { near: { knee: [-30, 6.5, 11], shin: -90, toes: -176 }, far: { at: [34, 13], yaw: 6 } }, arms: { both: { ...hip, hand: [-18, 58, 25] } } };
P.g_lunge = { pelvis: [-4, 42], torso: -3, flex: -8, gaze: -4, legs: { near: { knee: [-30, 6.5, 11], shin: -90, toes: -176 }, far: { at: [34, 13], yaw: 6 } }, arms: { both: { ...hip, hand: [1, 50, 25] } } };
P.g_col = { pelvis: [-3, 94], torso: 0, flex: -2, legs: { near: { at: [1, 13], yaw: 10 }, far: { at: [-6, 13], yaw: 10 } }, arms: { near: { sh: 5, el: 20, out: 14 }, far: col } };
P.g_chest = { pelvis: [10, 92.4], torso: 5, flex: -10, twist: 10, protract: -1.5, gaze: 0, legs: { near: { at: [28, 13], yaw: 10 }, far: { at: [-8, 13], yaw: 10, raise: 6 } }, arms: { near: hip, far: col } };
// he laughs (hands on the belly, leaning back) and offers help (open hands)
P.g_laugh = { ...P.g_stand, pelvis: [3, 93], torso: -9, flex: -4, gaze: -14, arms: { both: { hand: [16, 113, 9], pole: [-0.4, -0.3, 1], fingers: [0.15, 0.1, -1], palm: [-1, 0, 0], grip: 0.2 } } };
P.g_open = { ...P.g_stand, torso: 1, gaze: 2, arms: { both: { hand: [29, 113, 34], pole: [-0.4, -1, 0.5], fingers: [0.8, 0.15, 0.55], palm: [0, 1, 0.1], grip: 0.12 } } };
// bar: crouch, then jump to the bar (and land the same way)
P.g_bar = { ...P.g_stand, pelvis: [3, 94], gaze: -16 };
P.g_crouch = { pelvis: [-4, 76], torso: 20, flex: 2, gaze: -12, legs: { both: { at: [3, 14], yaw: 14, pole: [1, 0.3, 0.35] } }, arms: { both: { sh: -26, el: 18, out: 14 } } };
// ---- the introduction (29 Dec 2026): apology, breakdown on the marble block behind him (props {block:{x:-38}}), comeback
P.i_burst = { ...P.f_stand, flex: -12, gaze: -4, legs: { both: { at: [0, 22], yaw: 22 } }, pelvis: [0, 92.4], arms: { both: { hand: [14, 172, 62], pole: [-0.2, -1, 0.4], fingers: [0.25, 0.8, 0.5], palm: [1, 0, 0], grip: 0.05 } } };
P.i_shame = { ...P.f_stand, torso: 4, flex: 16, gaze: 22, arms: { near: { hand: [6, 150, 13], pole: [0.2, -0.6, 1], fingers: [-0.6, 0.6, -0.5], palm: [-0.7, 0, -0.7], grip: 0.4 }, far: hip } };
P.i_shock = { ...P.f_stand, torso: -3, flex: -4, gaze: -4, arms: { both: { hand: [5, 165, 17], pole: [0, 0.1, 1], fingers: [-0.35, 0.75, -0.6], palm: [-0.3, 0, -1], grip: 0.3 } } };
P.i_heart = { ...P.f_stand, torso: 3, flex: 6, gaze: 4, arms: { near: { hand: [18, 128, 4], pole: [-0.3, -0.8, 1], fingers: [0.1, 0.25, -1], palm: [-1, 0, 0], grip: 0.12 }, far: { sh: 8, el: 24, out: 14 } } };
const bseat = { both: { at: [0, 15], yaw: 14 } };
P.i_sit = { pelvis: [-38, 57.3], torso: 8, flex: 10, gaze: 8, legs: bseat, arms: { both: { hand: [-11, 68.5, 16], pole: [-1, -0.2, 0.6], fingers: [1, -0.25, 0], palm: [0, -1, 0], grip: 0.25 } } };
P.i_slump = { pelvis: [-36, 57], torso: 27, flex: 44, headFwd: 5, gaze: 34, legs: bseat, arms: { both: { hand: [2, 57, 9], pole: [-0.7, -0.1, 1], fingers: [0.5, -0.8, -0.3], palm: [-0.2, -0.3, -1], grip: 0.4 } } };
P.i_wail = { pelvis: [-37, 57.2], torso: 0, flex: -12, gaze: -20, legs: bseat, arms: { both: { hand: [-1, 88, 45], pole: [-0.5, -1, 0.3], fingers: [0.75, 0.3, 0.55], palm: [0, 1, 0], grip: 0.25 } } };
P.i_wipe = { pelvis: [-37, 57.2], torso: 10, flex: 12, gaze: 8, legs: bseat, arms: { near: { hand: [-13, 116, 19], pole: [0.1, -0.7, 1], fingers: [-0.1, 0.65, -0.75], palm: [-1, 0, 0], grip: 0.8 }, far: { hand: [-11, 68.5, 16], pole: [-1, -0.2, 0.6], fingers: [1, -0.25, 0], palm: [0, -1, 0], grip: 0.9 } } };
P.i_rise = { pelvis: [-18, 72], torso: 38, flex: 4, gaze: 14, legs: bseat, arms: { both: { sh: -8, el: 26, out: 16, grip: 1 } } };
const sqF = { both: { ...sq2.both, at: [34, 20] } };
P.i_fwd = { ...P.f_wide, pelvis: [26, 92.5], legs: sqF }; P.i_squat = { ...P.t_squat, pelvis: [7, 44], legs: sqF };
P.i_down = { ...P.f_stand, torso: 5, flex: 2, gaze: 6, arms: { near: { hand: [42, 112, 40], pole: [0, -1, 0.4], fingers: [0.8, -0.5, 0.35], palm: [0.1, -1, 0], grip: 1.15, point: 1 }, far: hip } };
// ---- he takes the camera (local camera at az 62) and the film crew
P.c_whisper = { ...P.f_stand, pelvis: [3, 92], torso: 9, flex: 8, gaze: 2, arms: { near: { hand: [21, 137, 6], pole: [0, -1, 0.6], fingers: [-0.1, 1, -0.15], palm: [-0.8, 0, -0.6], grip: 1.1, point: 1 }, far: { sh: 8, el: 24, out: 14 } } };
P.c_grab = { ...P.f_stand, pelvis: [5, 92], torso: 8, flex: 0, gaze: 0, arms: { near: { hand: [50, 144, 46], pole: [0, -1, 0.4], fingers: [0.85, 0.35, 0.42], palm: [0.75, -0.3, -0.5], grip: 0.35 }, far: { hand: [46, 134, 0], pole: [0, -1, 0.4], fingers: [0.85, 0.3, 0.42], palm: [0.6, -0.2, 0.6], grip: 0.35 } } };
P.c_selfie = { ...P.f_stand, torso: 1, flex: -4, gaze: -2, arms: { near: { hand: [44, 126, 51], pole: [0, -1, 0.5], fingers: [0.88, 0.1, 0.47], palm: [-0.4, 0.3, 0.8], grip: 0.9 }, far: { sh: 20, el: 75, out: 16, grip: 1.1 } } };
P.c_selfie_v = { ...P.c_selfie, arms: { near: P.c_selfie.arms.near, far: { hand: [16, 158, 34], pole: [0, -1, 0.6], fingers: [0.1, 1, 0.1], palm: [1, 0, 0], grip: 1.1, point: 1 } } };
P.r_a = { pelvis: [0, 90], torso: 11, flex: -2, twist: 12, gaze: 2, legs: { near: { knee: [36, 72, 11], shin: -22, toes: -8 }, far: { knee: [-17, 50, 10], shin: -72, toes: -88 } }, arms: { near: { sh: -48, el: 84, out: 12, grip: 1.15 }, far: { sh: 44, el: 92, out: 8, grip: 1.15 } } };
P.r_b = { ...P.r_a, twist: -12, legs: { near: P.r_a.legs.far, far: P.r_a.legs.near }, arms: { near: P.r_a.arms.far, far: P.r_a.arms.near } };
P.k_boom = { ...P.f_stand, gaze: -4, arms: { near: { hand: [4, 190, 40], pole: [0.2, 0, 1], fingers: [-1, 0.25, 0], palm: [0.2, 1, 0], grip: 0.9 }, far: { hand: [4, 190, 18], pole: [0.2, 0, 1], fingers: [-1, 0.25, 0], palm: [0.2, 1, 0], grip: 0.9 } } };
P.k_empty = { ...P.f_stand, torso: 3, gaze: 4, arms: { both: { hand: [38, 128, 15], pole: [-0.3, -1, 0.7], fingers: [0.9, 0.35, -0.1], palm: [0, 0, -1], grip: 0.45 } } };
P.k_clap = { ...P.f_stand, arms: { both: { hand: [31, 118, 17], pole: [-0.3, -1, 0.7], fingers: [0.75, 0.1, -0.5], palm: [-0.3, 0.2, -1], grip: 0.9 } } };
const down = { pelvis: [-17, 40], torso: 30, flex: -2, gaze: 0, legs: sq2 };
P.k_boom_low = { ...down, torso: 20, arms: { near: { hand: [0, 142, 38], pole: [0.2, 0, 1], fingers: [-1, 0.25, 0], palm: [0.2, 1, 0], grip: 0.9 }, far: { hand: [0, 142, 16], pole: [0.2, 0, 1], fingers: [-1, 0.25, 0], palm: [0.2, 1, 0], grip: 0.9 } } };
P.k_low = { ...down, arms: { both: { sh: 84, el: 6, out: 4, grip: 0.1 } } };
P.k_wide = { pelvis: [0, 92.5], legs: sq2, arms: { both: { sh: 50, el: 40, out: 6 } } };
// ---- the boats (episode 4): a boat on each palm; two heavy bags; a knock on his marble chest
const tray = (h, z) => ({ hand: [3, h, z], pole: [0.35, -0.2, 1], fingers: [-0.75, 0.2, 0.5], palm: [0, 1, 0], grip: 0.08 });
P.b_carry = { ...P.f_stand, pelvis: [0, 92], torso: 3, flex: -6, gaze: -2, arms: { both: tray(189, 37) } };
P.b_dip = { ...P.f_stand, pelvis: [-9, 76], torso: 14, flex: -4, gaze: -4, legs: { both: { at: [0, 18], yaw: 18, pole: [1, 0.3, 0.4] } }, arms: { both: tray(166, 38) } };
P.b_pick = { pelvis: [-19, 62], torso: 46, flex: -6, gaze: 14, legs: { both: { at: [0, 15], yaw: 14, pole: [1, 0.3, 0.35] } }, arms: { both: { hand: [8, 54, 37], pole: [-1, 0.1, 0.5], fingers: [0, -1, 0], palm: [0, 0, -1], grip: 1.15 } } };
P.b_bags = { ...P.f_stand, pelvis: [0, 93], torso: 0, flex: -6, legs: { both: { at: [0, 11], yaw: 8 } }, arms: { both: { sh: 1, el: 9, out: 19, outF: 9, fingers: [0, -1, 0.05], palm: [0, 0, -1], grip: 1.15 } } };
P.b_knock = { ...P.f_stand, torso: -3, flex: -6, gaze: -2, arms: { near: { hand: [21, 129, 8], pole: [-0.2, -0.7, 1], fingers: [-0.3, 0.2, -1], palm: [-1, 0, 0.2], grip: 1.2 }, far: hip } };
P.b_knock2 = { ...P.b_knock, arms: { near: { ...P.b_knock.arms.near, hand: [30, 128, 12] }, far: hip } };
P.b_shrug = { ...P.f_stand, torso: -2, shrug: 4, gaze: -4, tilt: 7, arms: { both: { hand: [20, 118, 52], pole: [-0.5, -1, 0.1], fingers: [0.5, 0.2, 0.9], palm: [0, 1, 0], grip: 0.1 } } };
// ---- street interview (episode 7): microphone in the near hand, at his own mouth or held out to the guest
const mc = (x, h, z = 10) => ({ hand: [x, h, z], pole: [-0.1, -1, 0.7], fingers: [0.6, 0.12, -0.8], palm: [-0.75, 0.1, -0.6], grip: 1.15 }), loose = { sh: 6, el: 24, out: 14 };
P.s_ask = { ...P.f_stand, torso: 3, flex: 2, gaze: 2, arms: { near: mc(21, 125), far: loose } };
P.s_give = { ...P.f_stand, torso: 7, flex: 2, gaze: 4, arms: { near: mc(44, 130, 14), far: loose } };
P.s_give_low = { ...P.s_give, torso: 13, gaze: 12, arms: { near: mc(46, 117, 14), far: loose } };
P.s_wow = { ...P.f_stand, torso: -8, flex: -6, gaze: -4, arms: { near: mc(21, 124), far: { hand: [10, 168, 24], pole: [0, 0.1, 1], fingers: [-0.5, 0.7, -0.5], palm: [-0.3, 0, -1], grip: 0.3 } } };
P.s_open = { ...P.f_stand, torso: 0, flex: -4, gaze: -2, arms: { near: mc(21, 125), far: { hand: [20, 114, 50], pole: [-0.4, -1, 0.4], fingers: [0.6, 0.2, 0.75], palm: [0, 1, 0.1], grip: 0.12 } } };
P.s_leap = { pelvis: [6, 88], torso: 15, flex: 2, gaze: 6, legs: { near: { at: [22, 16], yaw: 10 }, far: { at: [-22, 14], yaw: 12, raise: 18 } }, arms: { near: mc(44, 138, 12), far: { sh: -30, el: 40, out: 24 } } };
P.s_low = { ...P.k_low, arms: { near: mc(20, 96, 12), far: { sh: 84, el: 6, out: 4, grip: 0.1 } } };
P.b_deep = { ...P.k_low, pelvis: [-13, 31], torso: 34 };
// supermarket: trolley at x 92 (its handle at x 42, height 101); m_push stands, m_drive pushes like a sled, m_hold shows something, m_put lets go over the basket
const bar = (x = 37) => ({ hand: [x, 107.5, 17], pole: [-0.7, -0.6, 0.6], fingers: [0.75, -0.65, 0], palm: [-0.6, -0.75, 0], grip: 1.15 });
P.m_push = { ...P.f_stand, torso: 4, arms: { both: bar() } };
P.m_drive = { ...P.f_stand, pelvis: [-12, 88], torso: 30, flex: -4, gaze: -14, arms: { both: bar(37) } };
P.m_hold = { ...P.f_stand, torso: 0, gaze: 2, arms: { near: { hand: [27, 126, 24], pole: [-0.2, -1, 0.5], fingers: [0.75, 0.35, 0.3], palm: [-0.2, 1, 0], grip: 0.5 }, far: bar() } };
P.m_put = { ...P.f_stand, torso: 12, gaze: 22, arms: { near: { hand: [52, 122, 12], pole: [-0.4, -0.8, 0.6], fingers: [1, -0.1, 0], palm: [0, 1, 0], grip: 0.3 }, far: bar() } };
P.m_cuke = { ...P.f_stand, torso: -3, flex: -2, gaze: 4, arms: { near: { hand: [28, 124, 20], pole: [-0.2, -1, 0.5], fingers: [0.1, 0.3, -1], palm: [-1, 0, 0], grip: 1.1 }, far: hip } };
P.m_coin = { ...P.f_stand, torso: 6, flex: 2, gaze: 4, arms: { near: { hand: [42, 126, 14], pole: [-0.3, -1, 0.5], fingers: [0.4, 0.9, -0.2], palm: [-0.2, 0, -1], grip: 0.9 }, far: loose } };
P.d_stand = { ...P.f_stand, legs: { both: { at: [0, 11], yaw: 10 } }, arms: { both: { sh: 6, el: 16, out: 9, grip: 0.4 } } };
P.d_back = { ...P.d_stand, pelvis: [-5, 92], torso: -8, flex: -2, gaze: -4, arms: { both: { sh: 48, el: 92, out: 10, grip: 0.1 } } };
P.d_think = { ...P.d_stand, shrug: 2.5, gaze: -5, tilt: 7, arms: { both: { hand: [24, 114, 33], pole: [-0.5, -1, 0.4], fingers: [0.75, 0.1, 0.6], palm: [0, 1, 0.1], grip: 0.12 } } };
P.d_point = { ...P.d_stand, torso: 1, arms: { near: loose, far: { hand: [26, 128, 34], pole: [-0.2, -1, 0.4], fingers: [0.8, 0.45, 0.4], palm: [0, -0.3, -1], grip: 1.1, point: 1 } } };
P.d_hips = { ...P.d_stand, pelvis: [0, 93.5], torso: -2, flex: -4, arms: { near: loose, far: { hand: [2, 99, 21], pole: [-0.5, -0.1, 1], fingers: [0.75, -0.45, -0.35], palm: [-0.1, 0, -1], grip: 1.1 } } };
P.d_flex = { ...P.d_stand, arms: { both: { hand: [6, 164, 38], pole: [0, -0.2, 1], fingers: [0.1, 0.8, -0.5], palm: [-0.6, 0, -0.7], grip: 1.2 } } };
// breathing: r_in chest open, arms float up · r_out everything sinks · d_offer hands something over · d_scold wags a finger · r_dig bends over the sofa
P.r_in = { ...P.d_stand, pelvis: [0, 94], torso: -3, flex: -9, gaze: -6, shrug: 1.5, arms: { both: { hand: [16, 150, 60], pole: [-0.2, -1, 0.3], fingers: [0.35, 0.6, 0.75], palm: [0.2, 0.7, -0.3], grip: 0.05 } } };
P.r_out = { ...P.d_stand, pelvis: [0, 92.6], torso: 3, flex: 7, gaze: 8, shrug: -2, arms: { both: { hand: [24, 96, 27], pole: [-0.6, -0.2, 1], fingers: [0.9, -0.1, -0.3], palm: [0, -1, 0], grip: 0.08 } } };
P.d_offer = { ...P.d_stand, torso: 5, gaze: 2, arms: { both: { hand: [33, 113, 14], pole: [-0.5, -1, 0.5], fingers: [0.9, 0.1, -0.35], palm: [0, 0.35, -1], grip: 0.25 } } };
P.d_scold = { ...P.d_stand, torso: 7, flex: 2, gaze: 2, arms: { near: loose, far: { hand: [36, 138, 15], pole: [-0.3, -1, 0.5], fingers: [0.55, 0.85, 0], palm: [0.4, 0, -1], grip: 1.1, point: 1 } } };
// frozen fist: d_wind · d_punch (guest) · x_shock leans away · x_chin chin straight back · x_catch stops the fist with one hand · x_glass holds a glass · x_toss throws it up · x_up looks up to it
P.d_wind = { ...P.d_stand, pelvis: [-8, 90], torso: -6, flex: -4, legs: { near: { at: [22, 12], yaw: 6 }, far: { at: [-24, 12], yaw: 24 } }, arms: { near: { hand: [26, 128, 18], pole: [-0.3, -1, 0.4], fingers: [0.8, 0.5, -0.3], palm: [-0.2, 0, -1], grip: 1.5 }, far: { hand: [-26, 136, 26], pole: [-1, -0.2, 0.6], fingers: [1, 0, 0], palm: [0, 0, -1], grip: 1.5 } } };
P.d_punch = { ...P.d_wind, pelvis: [8, 90], torso: 14, flex: 4, gaze: 0, arms: { near: { hand: [16, 126, 20], pole: [-0.3, -1, 0.4], fingers: [0.8, 0.5, -0.3], palm: [-0.2, 0, -1], grip: 1.5 }, far: { hand: [66, 166, 4], pole: [-0.2, -1, 0.3], fingers: [1, 0.1, 0], palm: [0, -1, 0], grip: 1.5 } } };
P.x_shock = { ...P.g_stand, pelvis: [2, 93], torso: -8, flex: -6, gaze: 4, arms: { both: { hand: [13, 122, 31], pole: [-0.5, -1, 0.5], fingers: [0.4, 0.9, 0.2], palm: [1, 0, 0], grip: 0.1 } } };
P.x_chin = { ...P.g_stand, torso: -5, flex: -4, gaze: 9, arms: { near: { hand: [15, 139, 7], pole: [-0.2, -1, 0.9], fingers: [-0.7, 0.7, -0.3], palm: [-1, 0, 0], grip: 0.9, point: 1 }, far: { sh: 5, el: 20, out: 14 } } };
P.x_catch = { ...P.g_stand, torso: -3, gaze: 0, arms: { near: { hand: [21, 146, 5], pole: [-0.2, -1, 0.7], fingers: [0.1, 1, 0], palm: [1, 0, 0], grip: 0.25 }, far: hip } };
P.x_glass = { ...P.g_stand, arms: { near: { hand: [28, 118, 22], pole: [-0.3, -1, 0.4], fingers: [0.8, 0.1, -0.3], palm: [0, 0, -1], grip: 0.9 }, far: hip } };
P.x_dip = { ...P.x_glass, torso: 6, arms: { near: { hand: [24, 96, 22], pole: [-0.6, -1, 0.3], fingers: [0.9, 0, -0.2], palm: [0, 0.6, -1], grip: 0.8 }, far: hip } };
P.x_toss = { ...P.g_stand, pelvis: [0, 94], torso: -4, gaze: -34, arms: { near: { hand: [30, 172, 20], pole: [0.3, -1, 0.6], fingers: [0.3, 1, 0], palm: [0.3, 0.8, -0.3], grip: 0.05 }, far: hip } };
P.x_raise = { ...P.f_hips, pelvis: [7, 102], legs: { both: { at: [0, 13], yaw: 6, raise: 42 } } };   // calf raise
P.x_up = { ...P.g_stand, gaze: -36, flex: -6 };
P.r_dig = { ...P.d_stand, pelvis: [-12, 84], torso: 62, flex: 8, gaze: 40, arms: { near: { hand: [50, 62, 14], pole: [-0.4, 0.2, 1], fingers: [0.5, -0.9, 0], palm: [-0.4, -0.4, -1], grip: 0.5 }, far: { hand: [44, 84, 22], pole: [-0.4, 0.2, 1], fingers: [0.5, -0.8, 0], palm: [-0.4, -0.4, -1], grip: 0.5 } } };
P.r_dig2 = { ...P.r_dig, torso: 50, arms: { near: { hand: [40, 96, 26], pole: [-0.4, 0.2, 1], fingers: [0.5, 0.5, 0], palm: [-0.4, 0.4, -1], grip: 0.5 }, far: { hand: [52, 62, 12], pole: [-0.4, 0.2, 1], fingers: [0.5, -0.9, 0], palm: [-0.4, -0.4, -1], grip: 0.5 } } };
P.r_tub = { ...P.f_stand, torso: -3, flex: -4, gaze: -2, arms: { both: { hand: [30, 122, 17], pole: [-0.4, -1, 0.6], fingers: [0.7, 0.3, -0.6], palm: [0, 0.2, -1], grip: 0.3 } } };
// New Year's night, sitting on the block: n_low cigarette on the knee, beer in the far hand · n_drag cigarette at the mouth · n_beer cheers · n_sniff bag of flour at the nose · n_stub ashtray beside him · n_talk leans towards the viewer
const lapF = { hand: [-2, 80, 17], pole: [-1, -0.4, 0.5], fingers: [0.75, 0.1, -0.6], palm: [0, 0.1, -1], grip: 1.05 }, cigH = (x, h, z) => ({ hand: [x, h, z], pole: [-0.4, -1, 0.7], fingers: [0.5, 0.35, -0.6], palm: [-0.8, 0, -0.5], grip: 0.7 });
P.n_low = { ...P.i_sit, torso: 16, flex: 22, gaze: 14, arms: { near: cigH(2, 84, 22), far: lapF } };
P.n_drag = { ...P.i_sit, torso: 8, flex: 10, gaze: 2, arms: { near: cigH(-9, 119, 13), far: lapF } };
P.n_beer = { ...P.i_sit, torso: 2, flex: -4, gaze: -4, arms: { near: cigH(0, 82, 24), far: { hand: [8, 126, 25], pole: [-0.3, -1, 0.5], fingers: [0.7, 0.2, -0.6], palm: [0, 0.1, -1], grip: 1.05 } } };
P.n_sniff = { ...P.i_sit, torso: 10, flex: 14, gaze: 12, arms: { both: { hand: [-3, 112, 13], pole: [-0.3, -0.9, 0.9], fingers: [0.6, 0.3, -0.5], palm: [0, 0, -1], grip: 0.35 } } };
P.n_ah = { ...P.i_sit, torso: -8, flex: -16, gaze: -26, arms: { both: { hand: [0, 92, 24], pole: [-0.6, -0.6, 0.8], fingers: [0.8, 0.4, -0.3], palm: [0, 0, -1], grip: 0.3 } } };
P.n_choo = { ...P.i_sit, torso: 44, flex: 34, gaze: 34, arms: { both: { hand: [-8, 72, 26], pole: [-0.8, 0.2, 0.7], fingers: [0.7, -0.5, -0.2], palm: [0, -0.4, -1], grip: 0.6 } } };
P.n_stub = { ...P.i_sit, torso: 16, flex: 12, gaze: 24, arms: { near: { hand: [2, 72, 40], pole: [-0.5, 0.2, 1], fingers: [0.35, -0.85, 0.3], palm: [-0.7, -0.4, 0], grip: 0.7 }, far: P.i_sit.arms.both } };
P.n_talk = { ...P.i_sit, torso: 20, flex: 10, gaze: 4, arms: { near: { hand: [4, 102, 24], pole: [-0.4, -1, 0.5], fingers: [0.8, 0.35, 0.2], palm: [0, 1, 0], grip: 0.15 }, far: P.i_sit.arms.both } };
P.n_heart = { ...P.i_sit, torso: 12, flex: 8, gaze: 4, arms: { near: { hand: [-6, 104, 6], pole: [-0.3, -0.8, 1], fingers: [0.1, 0.25, -1], palm: [-1, 0, 0], grip: 0.12 }, far: P.i_sit.arms.both } };
// ---- night shift, 29 Dec 2026 (n_): phone gag, floor flow for the evening, seat on the block behind him (props {block:{x:-38}}), home training
P.n_toss = { ...P.f_stand, torso: -4, gaze: -6, twist: 8, arms: { near: { hand: [-6, 168, 38], pole: [0.3, 0.2, 1], fingers: [-0.8, 0.6, 0.1], palm: [0, 0.6, 0.8], grip: 0.2 }, far: { sh: 8, el: 30, out: 16 } } };
// all fours, knees at x -30 (he gets there from g_kneel: hands down first, then the front leg goes back)
const n4 = { legs: { both: { knee: [-30, 6.5, 11], shin: -90, toes: -176 } }, arms: { both: { hand: [17, 7, 21], pole: [-1, 0.1, 0.35], fingers: [1, -0.04, 0], palm: [0, -1, 0], grip: 0.04 } } };
P.n_hands = { pelvis: [-26, 49], torso: 72, flex: 16, gaze: 60, legs: P.g_kneel.legs, arms: n4.arms };
P.n_four = { pelvis: [-30, 50.4], torso: 76, flex: 4, gaze: 78, ...n4 };
P.n_footback = { ...P.n_four, pelvis: [-28, 50], torso: 74, flex: 10, gaze: 68, legs: { near: n4.legs.both, far: { ankle: [-36, 23, 12], toes: -72, pole: [1, -0.1, 0.1] } } };      // the front foot travels back in the air
P.n_cat = { pelvis: [-28, 50.3], torso: 80, flex: 104, gaze: 142, ...n4 };
P.n_cow = { pelvis: [-31, 50.4], torso: 79, flex: -44, gaze: 22, ...n4 };
P.n_child = { pelvis: [-69.3, 26.5], torso: 86, flex: 30, gaze: 106, legs: { both: { knee: [-30, 6.5, 16], shin: [-1, 0, -0.28], toes: -176 } }, arms: { both: { hand: [26, 6, 17], pole: [-0.3, 1, 0.5], fingers: [1, -0.04, 0], palm: [0, -1, 0], grip: 0.04 } } };
// child's pose → downward dog → one foot forward → fold → stand
P.n_tuck = { pelvis: [-44.5, 49], torso: 84, flex: 6, gaze: 96, legs: { both: { at: [-85.5, 10], yaw: 2, raise: 70, pole: [1, 0.3, 0.1] } }, arms: P.n_child.arms };
P.n_back1 = { ...P.n_child, pelvis: [-52, 44.5], torso: 84, flex: 14, gaze: 92, legs: { both: { knee: [-30, 6.5, 13], shin: [-1, 0, -0.14], toes: -176 } }, arms: { both: { ...P.n_child.arms.both, hand: [21, 6.5, 19] } } };
P.n_tuck0 = { ...P.n_tuck, pelvis: [-58, 41], torso: 85, flex: 16, legs: { both: { ankle: [-69.4, 21, 8], toes: -128, pole: [1, 0.3, 0.1] } } };
P.n_peek = { ...P.n_child, torso: 80, flex: -6, gaze: 4, headFwd: 3 };
P.n_dog = { pelvis: [-50, 77], torso: 129, flex: -10, gaze: 158, legs: { both: { at: [-101, 13], yaw: 4, raise: 16 } }, arms: { both: { hand: [26, 7, 19], pole: [-0.3, 1, 0.7], fingers: [1, -0.04, 0], palm: [0, -1, 0], grip: 0.04 } } };
P.n_dogstep = { pelvis: [-30, 74], torso: 116, flex: 18, gaze: 120, legs: { near: { at: [-6, 15], yaw: 8, raise: 6 }, far: { at: [-101, 13], yaw: 4, raise: 34 } }, arms: P.n_dog.arms };
P.n_fold = { pelvis: [-9, 88], torso: 104, flex: 52, gaze: 120, legs: hf(), arms: { both: { hand: [26, 30, 16], pole: [-0.6, 0.2, 0.8], fingers: [0.3, -1, 0], palm: [-0.6, 0, -0.6], grip: 0.1 } } };
// on the block behind him (props {block:{x:-38}}): sit, point, laugh, offer, ankle on the knee, twist, reach
P.n_cush = { ...P.g_stand, torso: -2, gaze: 2, arms: { both: { hand: [33, 118, 25], pole: [-0.4, -1, 0.6], fingers: [0.8, 0.25, -0.35], palm: [-0.1, 0.1, -1], grip: 0.25 } } };
P.n_throw = { ...P.g_stand, pelvis: [1, 94], torso: -5, flex: -8, gaze: -30, arms: { both: { hand: [22, 176, 27], pole: [0.2, -1, 0.7], fingers: [0.1, 1, 0.05], palm: [0, 0.3, -1], grip: 0.05 } } };
P.n_thumb = { ...P.g_stand, torso: 2, gaze: 2, arms: { near: { hand: [-6, 142, 42], pole: [0.3, -1, 0.6], fingers: [-0.85, 0.45, 0.1], palm: [0, -0.3, -1], grip: 1.1, point: 1 }, far: hip } };
const sit38 = { pelvis: [-38, 57.3], torso: 0, flex: 0, legs: bseat }, lap38 = { hand: [-12, 68.5, 16], pole: [-1, -0.2, 0.6], fingers: [1, -0.25, 0], palm: [0, -1, 0], grip: 0.25 };
P.n_sit = { ...sit38, torso: 2, arms: { both: lap38 } };
P.n_plop = { ...sit38, torso: 14, flex: 24, gaze: 6, headFwd: 3, arms: { both: { ...lap38, hand: [-6, 67, 15] } } };
P.n_sitpoint = { ...sit38, torso: 6, gaze: 2, arms: { near: { hand: [10, 105, 48], pole: [0, -1, 0.3], fingers: [0.84, -0.02, 0.5], palm: [0.1, -1, 0], grip: 1.15, point: 1 }, far: lap38 } };
P.n_sitlaugh = { ...sit38, torso: -8, flex: -4, gaze: -14, arms: { both: { hand: [-23, 77, 9], pole: [-0.4, -0.3, 1], fingers: [0.15, 0.1, -1], palm: [-1, 0, 0], grip: 0.2 } } };
P.n_sitopen = { ...sit38, torso: 4, gaze: 2, arms: { both: { hand: [-6, 80, 38], pole: [-0.4, -1, 0.5], fingers: [0.8, 0.15, 0.55], palm: [0, 1, 0.1], grip: 0.12 } } };
P.n_sitheart = { ...sit38, torso: 5, flex: 4, gaze: 4, arms: { near: { hand: [-20, 91, 4], pole: [-0.3, -0.8, 1], fingers: [0.1, 0.25, -1], palm: [-1, 0, 0], grip: 0.12 }, far: lap38 } };
const figLeg = (x, h, z, t = -8) => ({ near: { ankle: [x, h, z], toes: t, yaw: -74, pole: [0.25, 0.25, 1] }, far: { at: [0, 13], yaw: 6 } });
P.n_figup = { ...sit38, torso: -4, legs: figLeg(10, 77, 4), arms: { near: { hand: [-14, 80, 34], pole: [-1, -0.2, 0.8], fingers: [0.7, -0.5, 0], palm: [0, -1, 0], grip: 0.3 }, far: { hand: [0, 82, 6], pole: [-0.6, -0.6, 1], fingers: [0.6, -0.4, -0.6], palm: [0, -1, 0], grip: 0.6 } } };
P.n_fig = { ...sit38, torso: 2, flex: -4, legs: figLeg(7, 65, -5), arms: { near: { hand: [-13, 75, 36], pole: [-1, -0.2, 0.8], fingers: [0.7, -0.5, 0], palm: [0, -1, 0], grip: 0.3 }, far: { hand: [1, 74, 4], pole: [-0.6, -0.6, 1], fingers: [0.6, -0.4, -0.6], palm: [0, -1, 0], grip: 0.6 } } };
P.n_figlean = { ...P.n_fig, torso: 34, flex: -2, gaze: 20 };
P.n_twist = { ...sit38, twist: -42, flex: -4, arms: { near: { hand: [-53, 52.5, 20], pole: [-1, 0.1, 0.6], fingers: [-0.6, -0.5, 0.5], palm: [0, -1, 0], grip: 0.2 }, far: { hand: [-11, 69, -13], pole: [0.2, -0.6, 1], fingers: [1, -0.2, -0.4], palm: [0, -1, 0], grip: 0.3 } } };
P.n_lock = { ...sit38, arms: { both: { hand: [-8, 118, 5.5], pole: [-0.2, -0.5, 1], fingers: [0.2, 0.3, -1], palm: [1, 0, 0], grip: 0.5 } } };
P.n_sky = { ...sit38, torso: -2, flex: -8, gaze: -8, arms: { both: { hand: [-37, 159, 5.5], pole: [0.3, 0, 1], fingers: [0.1, 0.25, -1], palm: [0, 1, 0], grip: 0.4 } } };
// home training: reverse lunge (near leg back), down to the push-up and up again
P.n_lunge = { pelvis: [-37, 53], torso: 5, flex: -2, gaze: 2, legs: { near: { at: [-90, 13], yaw: 0, raise: 60, pole: [1, -0.4, 0.05] }, far: { at: [0, 13], yaw: 6 } }, arms: { both: { ...hip, hand: [-32, 61, 25] } } };
P.n_pdown = { pelvis: [-9, 54], torso: 84, flex: 24, gaze: 70, legs: { both: { at: [0, 13], yaw: 8, raise: 24, pole: [1, 0.2, 0.3] } }, arms: { both: { hand: [46, 7, 25], pole: [-1, 0.2, 0.4], ...palmDown } } };
P.n_pstep = { pelvis: [-4, 52], torso: 77, flex: 10, gaze: 66, legs: { near: { at: [-92, 8], yaw: 0, raise: 70 }, far: { at: [4, 13], yaw: 6, raise: 30, pole: [1, 0.2, 0.3] } }, arms: P.n_pdown.arms };
// push-up with the knees on the floor · dumbbells lying beside his feet (DB_FLOOR in tools/flexus_night.py) · legs in the evening (pillar x 22 z -56, block x 78)
P.n_kpush = { pelvis: [11, 34.5], torso: 53, flex: 2, gaze: 46, legs: { both: { knee: [-23, 6.5, 10], shin: [-1, 0.28, 0], toes: -150 } }, arms: P.t_push.arms };
P.n_plankup = { ...P.t_plank, torso: 76, flex: -6, gaze: 6, headFwd: 3 };
P.n_dbpick = { pelvis: [-18, 47.5], torso: 66, flex: -4, gaze: 40, legs: { both: { at: [0, 13], yaw: 12, pole: [1, 0.3, 0.35] } }, arms: { both: { hand: [14, 16, 32], pole: [-1, 0.1, 0.4], fingers: [0, -1, 0], palm: [0, 0, -1], grip: 1.15 } } };
P.n_dltop = { ...P.t_dl_top, arms: dbh(13, 87, 26) };
const pil = { hand: [3.5, 130, 55], pole: [-0.3, -1, 0.5], fingers: [0.1, 1, 0], palm: [1, 0, 0], grip: 0.12 };
P.n_pil = { pelvis: [-2, 94], torso: 0, flex: -2, legs: hf(), arms: { near: { sh: 5, el: 20, out: 14 }, far: pil } };
P.n_flam = { pelvis: [1, 94], torso: 0, flex: -2, legs: { near: { knee: [-5, 50, 12], shin: 206, toes: -235 }, far: { at: [0, 11], yaw: 6 } }, arms: { near: P.j_quad.arms.near, far: pil } };
P.n_flamup = { pelvis: [1, 94], torso: 4, flex: 0, legs: { near: { knee: [9, 53, 12], shin: 230, toes: -210 }, far: { at: [0, 11], yaw: 6 } }, arms: { near: { hand: [-30, 91, 17], pole: [-1, 0.1, 0.5], fingers: [-0.25, -1, -0.1], palm: [0.9, -0.1, -0.35], grip: 0.7 }, far: pil } };
P.n_kneeup = { pelvis: [0, 94], torso: 0, flex: 0, legs: { near: { knee: [30, 92, 12], shin: 2, toes: 4 }, far: { at: [0, 13], yaw: 8 } }, arms: { both: hip } };
P.n_calf = { pelvis: [-8, 84], torso: 8, flex: -4, gaze: 2, legs: { near: { at: [-60, 12], yaw: 2 }, far: { at: [14, 13], yaw: 6 } }, arms: { both: { ...hip, hand: [-2, 92, 25] } } };
P.n_calf0 = { ...P.n_calf, pelvis: [-14, 87], legs: { near: { at: [-60, 12], yaw: 2, raise: 34 }, far: { at: [14, 13], yaw: 6 } }, arms: { both: { ...hip, hand: [-8, 95, 25] } } };
// ---- night of 30 Dec 2026 (q_): simple sessions. Floor: stand → q_squat → q_sit → butterfly / long legs → lying (torso -90, head at -x, look: 0) → q_rock → q_squat → stand
const qf = { both: { at: [8, 15], yaw: 12, pole: [1, 0.35, 0.4] } }, prop = { both: { hand: [-62, 7, 27], pole: [-1, 0.15, 0.6], fingers: [-0.9, -0.04, 0.35], palm: [0, -1, 0], grip: 0.05 } };
P.q_squat = { pelvis: [-17, 34], torso: 36, flex: 8, gaze: 8, legs: qf, arms: { both: { sh: 62, el: 14, out: 8, grip: 0.1 } } };
P.q_sit = { pelvis: [-36, 11.8], torso: -8, flex: 6, gaze: 0, legs: qf, arms: prop };
P.q_knees = { ...P.q_sit, torso: 6, flex: 14, arms: { both: { hand: [-4, 44, 20], pole: [-0.4, -0.3, 1], fingers: [0.8, -0.5, 0], palm: [0, -1, 0], grip: 0.3 } } };      // hands over the knees: the way between the hands on the floor and the next exercise
P.q_bfly = { pelvis: [-36, 12.8], torso: 4, flex: -4, gaze: 0, legs: { both: { ankle: [-1, 9.6, 8.5], toes: -4, yaw: -10, roll: 82, pole: [0.15, 0.12, 1] } }, arms: { both: { hand: [-3, 14, 15], pole: [-0.5, -0.1, 1], fingers: [0.75, -0.3, -0.6], palm: [-0.2, -0.7, -0.6], grip: 0.75 } } };
P.q_long = { pelvis: [-36, 11.8], torso: 2, flex: 2, gaze: 0, legs: { both: { ankle: [48.5, 7.5, 10.5], toes: 80, yaw: 4, pole: [0.1, 1, 0] } }, arms: { both: { hand: [-14, 26, 17], pole: [-1, -0.2, 0.6], fingers: [1, -0.25, 0], palm: [0, -1, 0], grip: 0.2 } } };
P.q_fold = { ...P.q_long, pelvis: [-35.5, 12], torso: 44, flex: 30, gaze: 46, arms: { both: { hand: [34, 21, 14], pole: [-0.4, 0.5, 1], fingers: [0.95, -0.2, -0.1], palm: [0, -1, -0.2], grip: 0.35 } } };
const lieArms = { both: { hand: [-27, 6.5, 26], pole: [-0.2, 0.4, 1], fingers: [1, -0.04, 0.05], palm: [0, -1, 0], grip: 0.05 } };
P.q_half = { ...P.q_sit, torso: -48, flex: 26, gaze: -22, arms: { both: { hand: [-68, 7, 30], pole: [-1, 0.2, 0.7], fingers: [0.9, -0.04, 0.35], palm: [0, -1, 0], grip: 0.05 } } };
P.q_lie = { pelvis: [-36, 13.6], torso: -90, flex: 4, gaze: -84, headFwd: 1, legs: qf, arms: lieArms };
P.q_hug = { pelvis: [-36, 14.5], torso: -87, flex: 26, gaze: -74, headFwd: 2, legs: { both: { knee: [-59, 52, 12], shin: 74, toes: 66 } }, arms: { both: { hand: [-47.5, 60, 11], pole: [-0.2, 0.1, 1], fingers: [0.2, 0.1, -1], palm: [-0.7, -0.7, 0], grip: 0.8 } } };
P.q_rock = { pelvis: [-34, 13], torso: -20, flex: 46, gaze: 4, legs: { both: { at: [6, 14], yaw: 10, pole: [1, 0.4, 0.2] } }, arms: { both: { sh: 78, el: 20, out: 8, grip: 0.2 } } };
P.q_bridge = { pelvis: [-42, 37], torso: -122, flex: -10, gaze: -80, headFwd: 1, legs: qf, arms: lieArms };
const tab = { knee: [-37, 56, 10.5], shin: 90, toes: 84 }, armUp = { sh: 181, el: 2, out: 3, grip: 0.1 }, armBack = { sh: 255, el: 3, out: 6, grip: 0.05 }, legOut = { ankle: [47, 17, 10.5], toes: 62, pole: [0.1, 1, 0] };
P.q_table = { pelvis: [-36, 13.6], torso: -90, flex: 4, gaze: -80, headFwd: 1, legs: { both: tab }, arms: { both: armUp } };
P.q_bug1 = { ...P.q_table, legs: { near: legOut, far: tab }, arms: { near: armUp, far: armBack } };
P.q_bug2 = { ...P.q_table, legs: { near: tab, far: legOut }, arms: { near: armBack, far: armUp } };
P.q_hollow = { pelvis: [-36, 14.6], torso: -66, flex: 44, gaze: -34, headFwd: 2, legs: { both: { ankle: [44, 36, 9], toes: -2, pole: [0.1, 1, 0] } }, arms: { both: { sh: 104, el: 2, out: 4, grip: 0.05 } } };
P.q_ham = { ...P.q_lie, legs: { near: { ankle: [-52, 95, 10.5], toes: 172, pole: [-1, 0.3, 0] }, far: { at: [8, 13], yaw: 8, pole: [1, 0.35, 0.2] } }, gaze: -76, arms: { both: { hand: [-49, 54, 8], pole: [-0.3, 0, 1], fingers: [0.5, 0.2, -1], palm: [-1, 0, -0.2], grip: 0.8 } } };
P.q_four = { ...P.q_lie, pelvis: [-36, 14.6], flex: 12, gaze: -74, legs: { far: { knee: [-50, 53, 11], shin: 84, toes: 78 }, near: { ankle: [-38, 63, -9], toes: 74, yaw: -60, pole: [0.25, 0.3, 1] } }, arms: { near: { hand: [-51, 42, -4], pole: [-0.4, 0.1, 1], fingers: [0.8, 0.2, -0.6], palm: [-0.4, 0.6, -0.4], grip: 0.8 }, far: { hand: [-51, 42, 17], pole: [-0.4, 0.1, 1], fingers: [0.8, 0.2, -0.6], palm: [-0.4, 0.6, -0.4], grip: 0.8 } } };
P.q_one = { ...P.q_lie, pelvis: [-36, 14.5], flex: 10, gaze: -74, legs: { near: P.q_hug.legs.both, far: { ankle: [48, 10.5, 10.5], toes: 78, yaw: 4, pole: [0.1, 1, 0] } }, arms: P.q_hug.arms };
P.q_ham0 = { ...P.q_lie, legs: { near: { knee: [-52, 54, 11], shin: 84, toes: 80 }, far: P.q_ham.legs.far }, gaze: -76, arms: { both: { hand: [-51, 48, 8], pole: [-0.3, 0, 1], fingers: [0.5, 0.2, -1], palm: [-1, 0, -0.2], grip: 0.8 } } };
P.q_four0 = { ...P.q_lie, legs: { far: { at: [8, 13], yaw: 8, pole: [1, 0.35, 0.2] }, near: { ankle: [-7, 58, -8], toes: 40, yaw: -60, pole: [0.25, 0.3, 1] } }, arms: { both: { hand: [-34, 24, 24], pole: [-0.4, 0.2, 1], fingers: [1, 0.2, -0.2], palm: [0, -1, 0], grip: 0.1 } } };
P.q_hollow2 = { ...P.q_hollow, legs: { both: { knee: [-22, 56, 9], shin: 62, toes: 40 } } };
// desk: arm across the chest · elbow behind the head · wrist
P.q_cross = { ...P.g_stand, torso: -1, flex: -4, twist: -4, arms: { near: { hand: [27, 133, -25], pole: [0.4, -0.6, 0.6], fingers: [0.35, 0, -1], palm: [-0.3, -1, 0], grip: 0.1 }, far: { hand: [25, 124, -5], pole: [0.1, -1, 0.7], fingers: [-0.05, 1, -0.15], palm: [-1, 0.1, 0], grip: 0.35 } } };
P.q_tri = { ...P.g_stand, torso: -1, flex: -6, gaze: 2, arms: { near: { hand: [-15, 146, 8], pole: [0.25, 1, 0.45], fingers: [-0.1, -1, -0.15], palm: [1, 0, 0], grip: 0.1 }, far: { hand: [-2, 171, -11], pole: [-0.3, 0.6, 1], fingers: [-0.2, 0.2, -1], palm: [0, -1, 0], grip: 0.7 } } };
P.q_arm = { ...P.g_stand, arms: { near: { hand: [52, 132, 17], pole: [0, -1, 0.3], fingers: [1, 0, 0], palm: [0, 1, 0], grip: 0.05 }, far: { sh: 14, el: 60, out: 12 } } };
P.q_wrist = { ...P.g_stand, twist: -14, arms: { near: { hand: [48, 130, 11], pole: [0, -1, 0.3], fingers: [0.2, -1, 0], palm: [1, 0.15, 0], grip: 0.05 }, far: { hand: [45, 109, -2], pole: [-0.2, -1, 0.5], fingers: [0.75, 0.45, -0.75], palm: [-0.4, 0.5, -0.6], grip: 0.5 } } };
// dumbbells ("db": true): curl, lateral raise, overhead triceps
P.q_curl0 = { ...P.f_stand, arms: { both: { sh: 2, el: 10, out: 12, outF: 10, fingers: [0.1, -1, 0.05], palm: [1, 0.1, 0], grip: 1.15 } } };
P.q_curl = { ...P.f_stand, torso: -2, arms: { both: { sh: 9, el: 134, out: 12, outF: 4, fingers: [-0.25, 1, 0], palm: [-1, -0.3, 0], grip: 1.15 } } };
P.q_lat0 = { ...P.f_stand, arms: { both: { sh: 4, el: 12, out: 14, outF: 12, fingers: [0.1, -1, 0.05], palm: [0, 0, -1], grip: 1.15 } } };
P.q_lat = { ...P.f_stand, torso: 1, arms: { both: { sh: 14, el: 10, out: 84, outF: 86, fingers: [0.12, -0.05, 1], palm: [0, -1, 0], grip: 1.15 } } };
P.q_ohu = { ...P.f_stand, torso: 0, flex: -2, arms: { both: { hand: [2, 190, 21], pole: [0.8, 0.2, 0.6], fingers: [0, 1, 0], palm: [0, 0, -1], grip: 1.15 } } };
P.q_ohl = { ...P.f_stand, torso: 0, flex: -2, gaze: 4, arms: { both: { hand: [-20, 157, 20], pole: [0.7, 1, 0.35], fingers: [-0.35, -1, 0], palm: [0, 0, -1], grip: 1.15 } } };
// upper back at the desk: hug and round · hands behind the head, chest to the sky · hands on the shoulders, turn
P.q_hugself = { ...P.g_stand, pelvis: [-3, 93], torso: 8, flex: 46, headFwd: 3, gaze: 40, protract: 5, arms: { near: { hand: [33, 122, -4], pole: [0, 0.1, 1], fingers: [0.2, 0.1, -1], palm: [-1, 0, 0], grip: 0.5 }, far: { hand: [36, 121, -2], pole: [0, 0.1, 1], fingers: [0.2, 0.1, -1], palm: [-1, 0, 0], grip: 0.5 } } };
P.q_sky = { ...P.g_stand, torso: -5, flex: -30, protract: -3, gaze: -26, arms: { both: { hand: [-14, 157, 10], pole: [-0.35, 0.15, 1], fingers: [-0.2, 0.35, -1], palm: [1, 0.1, 0], grip: 0.3 } } };
const tee = d => { const a = d * Math.PI / 180, o = 90 - Math.abs(d), f = k => ({ sh: 90 * (k * d >= 0 ? 1 : -1), el: 0, out: o, outF: o, fingers: [k * Math.sin(a), 0.02, Math.cos(a)], palm: [0, -1, 0], grip: 0.05 }); return { ...P.g_stand, twist: d, gaze: 0, arms: { near: f(1), far: f(-1) } }; };      // angles, not hand positions: the arms sweep like a propeller and stay straight
P.q_tee = tee(0); P.q_teeL = tee(52); P.q_teeR = tee(-52);
// ---- night of 31 Dec 2026 (w_): shoulders and neck · calisthenics on day one · evening on the floor with a side position (roll) · wake up · lying on the side · secret desk workout
// shoulders: up to the ears, back, down (shrug, protract) · blades together, elbows back · nose to the armpit, hand on the head
const wAr = (sh, el, o = {}) => ({ both: { sh, el, out: 14, grip: 0.2, ...o } });
P.w_shFwd = { ...P.f_stand, flex: 8, protract: 5, shrug: 0.5, gaze: 4, headFwd: 3, arms: wAr(12, 18) };
P.w_shUp = { ...P.f_stand, flex: -2, protract: 1, shrug: 11, arms: wAr(3, 24) };
P.w_shBack = { ...P.f_stand, flex: -16, protract: -6.5, shrug: 5, gaze: -4, arms: wAr(-14, 24) };
P.w_shDown = { ...P.f_stand, flex: -8, protract: -2, shrug: -3, arms: wAr(-2, 16) };
P.w_blade0 = { ...P.f_stand, flex: 0, arms: { both: { sh: 26, el: 92, out: 14, outF: 4, fingers: [1, 0.05, 0], palm: [0, 0, -1], grip: 0.9 } } };
P.w_blade = { ...P.f_stand, torso: -3, flex: -20, protract: -6, gaze: -5, arms: { both: { sh: -38, el: 116, out: 24, outF: 12, fingers: [0.95, 0.12, 0.2], palm: [0, 0, -1], grip: 0.9 } } };
P.w_pit0 = { ...P.f_stand, flex: 0, twist: 14, gaze: 10, arms: { near: { sh: 4, el: 20, out: 14 }, far: { sh: 5, el: 20, out: 14 } } };
P.w_pitup = { ...P.w_pit0, gaze: 14, tilt: 2, look: 42, arms: { near: { hand: [4, 176, 45], pole: [0.2, -0.4, 1], fingers: [-0.1, 0.9, -0.4], palm: [0.2, -0.3, -1], grip: 0.2 }, far: { ...hip, hand: [-2, 101, 23] } } };      // the hand goes up beside the head, not through the face
P.w_pit = { ...P.f_stand, torso: 0, flex: 8, twist: -4, gaze: 46, headFwd: 4, look: 42, tilt: 8, arms: { near: { hand: [2, 171, 14], pole: [0.3, 0.4, 1], fingers: [-0.55, -0.15, -0.8], palm: [0, -1, 0], grip: 0.35 }, far: { ...hip, hand: [-4, 101, 23] } } };
// calisthenics: knees up on the bar (props {bar:{x:12}}) · dip on the seat (props {block:{x:-50}}) · bear hold (hands x 46 like the push-up)
P.w_kneeup = { pelvis: [2, 117.5], torso: -9, flex: 14, gaze: 4, legs: { both: { knee: [44, 134, 9], shin: -4, toes: -34 } }, arms: { both: { hand: [9.5, 218, 29], ...grip } } };
const dipArm = (o = {}) => ({ both: { hand: [-31, 51, 22], pole: [-1, 0.1, 0.12], fingers: [0.9, -0.42, 0], palm: [-0.4, -0.9, 0], grip: 0.35, ...o } }), dipLeg = { both: { at: [28, 13], yaw: 8, pole: [1, 1, 0.2] } };
P.w_dipsit = { pelvis: [-34, 57.5], torso: 10, flex: 8, gaze: 6, legs: dipLeg, arms: dipArm() };
P.w_dip0 = { pelvis: [-10, 60], torso: -2, flex: 0, gaze: 0, legs: dipLeg, arms: dipArm() };
P.w_dip1 = { pelvis: [-9, 36], torso: 2, flex: 2, gaze: 0, legs: dipLeg, arms: dipArm() };
const bearLeg = { at: [-52, 9], yaw: 0, raise: 70, pole: [1, -0.5, 0.05] };
P.w_bearstep = { pelvis: [0, 55], torso: 80, flex: 10, gaze: 68, legs: { near: bearLeg, far: { at: [2, 13], yaw: 6, raise: 30, pole: [1, 0.2, 0.3] } }, arms: P.n_pdown.arms };
P.w_bear = { pelvis: [-3, 60.5], torso: 85, flex: 4, gaze: 72, legs: { both: bearLeg }, arms: P.n_pdown.arms };
// evening on the floor: knees to one side (the shoulders stay down) · on the side: closed and open book · happy baby
const outArms = { both: { hand: [-79, 7, 79.5], pole: [0, 0.3, 1], fingers: [0.1, 0.02, 1], palm: [0, 1, 0], grip: 0.12 } };
P.w_lieT = { ...P.q_lie, arms: outArms };
const drop = k => ({ ...P.q_lie, pelvis: [-36, 15.4, 0], roll: -36 * k, twist: 34 * k, headRoll: -30 * k, legs: { near: { at: [8, 15], yaw: 10, roll: 58 * k, pole: [0.5, 0.26, 1 * k] }, far: { at: [8, 15], yaw: 10, roll: -58 * k, pole: [0.5, 0.26, -1 * k] } }, arms: outArms });
P.w_dropN = drop(1); P.w_dropF = drop(-1);
const sideLegs = { near: { ankle: [12, 8, 46], toes: -6, yaw: 52, roll: 88, pole: [-1, 0, 1] }, far: { ankle: [12, 20, -47], toes: -6, yaw: -52, roll: -88, pole: [-1, 0, -1] } };
P.w_side = { pelvis: [-36, 19.5, 0], torso: -74, flex: 6, roll: -88, gaze: -80, headFwd: 1, legs: sideLegs, arms: { near: { hand: [-84, 7, 56], pole: [0.4, 0, 0.5], fingers: [0, 0, 1], palm: [0, 1, 0], grip: 0.1 }, far: { sh: 180, el: 4, out: -84, outF: -88, free: 1, fingers: [0, -0.05, -1], palm: [0, -1, 0], grip: 0.08 } } };
P.w_bookup = { ...P.w_side, twist: 34, arms: { near: P.w_side.arms.near, far: { sh: 180, el: 4, out: -4, outF: -6, free: 1, fingers: [0, 1, -0.1], palm: [0, 0, -1], grip: 0.08 } } };
P.w_book = { ...P.w_side, twist: 82, arms: { near: P.w_side.arms.near, far: { sh: 184, el: 4, out: 98, outF: 104, free: 1, fingers: [-0.1, 0.05, 1], palm: [0, 1, 0], grip: 0.08 } } };
// on the way from the back to the side: the knees lead, the top arm swings over through the air
P.w_turn = { ...P.w_side, pelvis: [-36, 18.4, 0], roll: -46, twist: 10, legs: { near: { ankle: [11, 8, 34], toes: -4, yaw: 34, roll: 60, pole: [-0.4, 0.5, 1] }, far: { ankle: [11, 15, -26], toes: -4, yaw: -30, roll: -50, pole: [-0.4, 0.9, -1] } }, arms: { near: { hand: [-81, 7, 64], pole: [0.2, 0.2, 0.8], fingers: [0.05, 0, 1], palm: [0, 1, 0], grip: 0.1 }, far: { sh: 180, el: 4, out: -8, outF: -12, free: 1, fingers: [0, 1, -0.2], palm: [0, 0, -1], grip: 0.08 } } };
P.w_baby = { pelvis: [-36, 16, 0], torso: -84, flex: 24, gaze: -72, headFwd: 1, legs: { both: { ankle: [-68, 68, 33], toes: 176, pole: [-0.5, -0.6, 1] } }, arms: { both: { hand: [-72, 62, 39], pole: [0.2, -0.4, 1], fingers: [0.2, 0.75, -0.6], palm: [0.2, 0.3, -1], grip: 0.9 } } };
const babyRock = k => ({ ...P.w_baby, pelvis: [-36, 16.6, 0], roll: -13 * k, headRoll: -5 * k, tilt: 0, legs: { near: { ankle: [-68, 68 - 6 * k, 33 + 9 * k], toes: 176, pole: [-0.5, -0.6, 1] }, far: { ankle: [-68, 68 + 6 * k, 33 - 9 * k], toes: 176, pole: [-0.5, -0.6, 1] } }, arms: { near: { ...P.w_baby.arms.both, hand: [-72, 62 - 6 * k, 39 + 9 * k] }, far: { ...P.w_baby.arms.both, hand: [-72, 62 + 6 * k, 39 - 9 * k] } } });
P.w_babyN = babyRock(1); P.w_babyF = babyRock(-1);      // rocks from side to side
// wake up: tall on the toes · hip circles (forward, near, back, far) · roll down
P.w_tall = { pelvis: [5, 104], torso: -1, flex: -8, gaze: -14, legs: { both: { at: [0, 13], yaw: 10, raise: 30 } }, arms: { both: { hand: [3, 207.5, 7], pole: [0.2, 0, 1], fingers: [0, 1, -0.05], palm: [0, 0, -1], grip: 0.05 } } };
P.w_tallN = { ...P.w_tall, pelvis: [5, 103.4, 5], side: -9, arms: { both: { hand: [3, 205.5, 7], pole: [0.2, 0, 1], fingers: [0, 1, -0.05], palm: [0, 0, -1], grip: 0.05 } } };
P.w_tallF = { ...P.w_tallN, pelvis: [5, 103.4, -5], side: 9 };
P.w_front = { ...P.f_stand, arms: { both: { sh: 92, el: 8, out: 6, outF: 2, grip: 0.1 } } };
P.w_sleepy = { ...P.f_stand, pelvis: [-1, 93], torso: 8, flex: 28, gaze: 16, headFwd: 4, tilt: 10, shrug: -2, arms: { both: { sh: 14, el: 14, out: 12, grip: 0.15 } } };
P.w_sleepy2 = { ...P.w_sleepy, pelvis: [-1, 92.4, 3], torso: 11, flex: 32, gaze: 26, tilt: 15, side: 5 };
const hoop = (x, z, t, sd) => ({ pelvis: [x, 90, z], torso: t, flex: t < 0 ? -10 : 4, side: sd, gaze: 0, legs: { both: { at: [0, 20], yaw: 16 } }, arms: { both: { ...hip, hand: [4 + x, 98, 23], grip: 0.35 } } });
P.w_hoop0 = hoop(0, 0, -1, 0); P.w_hoopF = hoop(15, 0, -17, 0); P.w_hoopN = hoop(1, 15, -2, 19); P.w_hoopB = hoop(-14, 0, 18, 0); P.w_hoopX = hoop(1, -15, -2, -19);
const hang = (x, h) => ({ both: { hand: [x, h, 14], pole: [-0.6, 0.2, 0.8], fingers: [0.1, -1, 0], palm: [-0.6, 0, -0.6], grip: 0.1 } });
P.w_roll1 = { pelvis: [-1, 94], torso: 14, flex: 44, gaze: 62, headFwd: 4, legs: hf(), arms: hang(22, 84) };
P.w_roll2 = { pelvis: [-6, 92], torso: 52, flex: 64, gaze: 104, headFwd: 3, legs: hf(), arms: hang(29, 66) };
P.w_roll3 = { pelvis: [-11, 91], torso: 100, flex: 56, gaze: 128, headFwd: 2, legs: hf(), arms: hang(22, 31) };
// lying on the side, chest to the viewer, near side on the floor: clamshell · side leg raise · side plank
const propHead = { hand: [-104, 28, 9], pole: [-0.8, -0.6, 0.5], fingers: [-0.1, 0.75, -0.7], palm: [0.1, 0.8, 0.6], grip: 0.3 }, front = { hand: [-42, 41, -9], pole: [-0.4, 1, 0.2], fingers: [0.8, -0.1, -0.5], palm: [0, -1, 0], grip: 0.3 };
const sl = { pelvis: [-36, 19.5, 0], torso: -58, flex: 4, side: 24, roll: -88, gaze: -40, headFwd: 1, arms: { near: propHead, far: front } };
const lowLeg = { ankle: [24, 8, 2], toes: -8, yaw: 45, roll: 88, pole: [0, 0, 1] };
P.w_lean = { pelvis: [-36, 15, 0], torso: -42, flex: 8, side: 6, roll: -52, headRoll: -30, gaze: -36, legs: { near: { ankle: [20, 8, 8], toes: -4, yaw: 40, roll: 60, pole: [-0.1, 0.5, 1] }, far: { ankle: [19, 12, -8], toes: -4, yaw: -30, roll: -46, pole: [-0.1, 1, -0.7] } }, arms: { near: { hand: [-88, 7, 32], pole: [-0.4, 0.9, 0.8], fingers: [-0.5, -0.05, 0.8], palm: [0, -1, 0], grip: 0.05 }, far: front } };      // from the seat onto the side
P.w_clam0 = { ...sl, legs: { near: lowLeg, far: { ankle: [24, 19, -2], toes: -8, yaw: -45, roll: -88, pole: [0, 0, -1] } } };
P.w_clam1 = { ...sl, legs: { near: lowLeg, far: { ankle: [23, 20, -2], toes: -8, yaw: -45, roll: -50, pole: [0, 1, -0.5] } } };
P.w_leg0 = { ...sl, legs: { near: lowLeg, far: { ankle: [47, 24, -3], toes: -4, yaw: -70, roll: -88, pole: [0, 0, -1] } } };
P.w_leg1 = { ...sl, legs: { near: lowLeg, far: { ankle: [34, 74, -3], toes: 26, yaw: -70, roll: -88, pole: [0, 0, -1] } } };
P.w_sp0 = { pelvis: [-34, 20.5, 0], torso: -44, flex: 2, side: 0, roll: -90, gaze: -50, legs: { near: { ankle: [48, 8, 4], toes: -10, yaw: 75, roll: 88, pole: [0, 0, 1] }, far: { ankle: [50, 18, -2], toes: -10, yaw: -75, roll: -88, pole: [0, 0, -1] } }, arms: { near: { hand: [-73, 6, 28], pole: [-0.3, 0.5, -1], fingers: [0, 0, 1], palm: [0, -1, 0], grip: 0.9 }, far: { ...hip, hand: [-40, 40, -10] } } };
P.w_sp = { ...P.w_sp0, pelvis: [-34, 42, 0], torso: -68, side: 0, gaze: -68, arms: { near: P.w_sp0.arms.near, far: { hand: [-34, 58, -10], pole: [-0.4, 1, 0], fingers: [0.8, 0.1, -0.5], palm: [0, -1, 0], grip: 0.3 } } };
P.w_spk = { ...P.w_sp, pelvis: [-35, 39.2, 0], torso: -66, gaze: -64, legs: { near: { ankle: [4, 8, -36], toes: -20, yaw: -70, roll: 80, pole: [1, -0.5, 1] }, far: { ankle: [8, 18, 38], toes: -20, yaw: 70, roll: -80, pole: [1, -0.2, -1] } } };      // easier: on the knee, the lower legs point backwards
// secret desk workout on the block (props {block:{x:-38}}): one leg out · heels up · hands push down on the knees
P.w_legout = { ...sit38, torso: -2, gaze: 2, legs: { near: { ankle: [46, 60, 11], toes: 82, pole: [0.1, 1, 0] }, far: { at: [0, 13], yaw: 6 } }, arms: { both: { hand: [-36, 52, 26], pole: [-1, 0.2, 0.6], fingers: [0.8, -0.5, 0.1], palm: [0, -1, 0], grip: 0.4 } } };
P.w_think = { ...sit38, torso: 12, flex: 12, gaze: 10, arms: { near: { hand: [-13, 107, 9], pole: [0.1, -1, 0.5], fingers: [-0.5, 0.8, -0.35], palm: [-1, 0, 0], grip: 0.9 }, far: { hand: [-14, 77, -2], pole: [-0.2, -0.6, 1], fingers: [0.2, 0, -1], palm: [0, 1, 0], grip: 0.4 } } };
P.w_legoutF = { ...P.w_legout, legs: { near: P.w_legout.legs.far, far: P.w_legout.legs.near } };
P.w_heels = { ...sit38, torso: 0, legs: { both: { at: [0, 13], yaw: 8, raise: 54 } }, arms: { both: { ...lap38, hand: [-12, 75, 16] } } };
P.w_press = { ...sit38, torso: 6, flex: 10, gaze: 6, legs: { both: { at: [2, 11], yaw: 6 } }, arms: { both: { hand: [-6, 71, 13], pole: [-1, 0.3, 0.9], fingers: [0.95, -0.3, 0], palm: [0, -1, 0], grip: 0.25 } } };
// ---- night of 1 Jan 2027 (v_): a man like a chair, then unfolded · first push-up (wall, sofa, slow way down) · face down in the evening · one dumbbell · while the coffee runs · sitting on the floor
// frozen like on an office chair, typing in the air · kneeling lunge with the arm up · heel forward, hips back · hands on the desk (props {block:{x:114, sv:[1,1.65,1.9]}})
P.v_chair = { pelvis: [-30, 57], torso: 12, flex: 14, gaze: 12, headFwd: 4, legs: { both: { at: [6, 12], yaw: 6, pole: [1, 0.35, 0.1] } }, arms: { both: { hand: [14, 85, 14], pole: [-0.8, -1, 0.5], fingers: [1, -0.12, -0.1], palm: [0, -1, 0], grip: 0.3 } } };
P.v_chair2 = { ...P.v_chair, arms: { near: { ...P.v_chair.arms.both, hand: [13, 87.5, 15] }, far: { ...P.v_chair.arms.both, hand: [15, 83.5, 13] } } };
P.v_hip = { ...P.g_lunge, torso: -4, flex: -12, gaze: -6, arms: { near: { sh: 178, el: 4, out: 3, grip: 0.08 }, far: P.g_lunge.arms.both } };
P.v_ham0 = { pelvis: [-12, 84], torso: 3, flex: -4, gaze: 4, legs: { near: { ankle: [31, 9, 11], toes: 26, pole: [0.3, 1, 0.05] }, far: { at: [-4, 13], yaw: 8, pole: [1, 0.3, 0.2] } }, arms: { both: { ...hip, hand: [-8, 92, 25] } } };
P.v_ham = { ...P.v_ham0, pelvis: [-19, 79.5], torso: 50, flex: -10, gaze: 30, legs: { near: { ankle: [31, 9, 11], toes: 34, pole: [0.3, 1, 0.05] }, far: P.v_ham0.legs.far }, arms: { both: { ...hip, hand: [-8, 86, 25] } } };
P.v_desk0 = { pelvis: [7, 93.6], torso: 66, flex: 4, gaze: 50, legs: hf(), arms: { both: { ...dh.both, hand: [95.8, 79.6, 18] } } };
P.v_desk = { ...P.v_desk0, pelvis: [-1, 92.5], torso: 98, flex: -16, gaze: 92 };
// push-up against a wall (props {column:{x:65}}) · hands on the sofa (block {x:86, sv:[1,1,1.7]}) · on the knees: chest low, up
const wallH = { both: { hand: [47, 124, 15], pole: [-0.5, -1, 0.7], fingers: [0.2, 1, 0.05], palm: [1, -0.1, -0.3], grip: 0.12 } };
P.v_wall0 = { pelvis: [-20, 89.6], torso: 20, flex: 0, gaze: 14, legs: { both: { at: [-49.5, 12], yaw: 4, raise: 5 } }, arms: wallH };
P.v_wall1 = { pelvis: [-2.4, 83.5], torso: 32, flex: 0, gaze: 22, legs: { both: { at: [-49.5, 12], yaw: 4, raise: 15 } }, arms: wallH };
P.v_wallup = { ...P.g_stand, pelvis: [-47, 94], legs: { both: { at: [-49.5, 12], yaw: 8 } } };
const incToe = { both: { at: [-66, 9], yaw: 0, raise: 64 } }, edge = o => ({ both: { hand: [67, 50, 23], pole: [-1, 0.3, 0.5], fingers: [1, -0.08, 0], palm: [0, -1, 0], grip: 0.1, ...o } });
P.v_inc0 = { pelvis: [14, 70.5], torso: 50, flex: 0, gaze: 42, legs: incToe, arms: edge() };
P.v_inc1 = { pelvis: [24, 55], torso: 62, flex: 0, gaze: 52, legs: incToe, arms: edge({ pole: [-1, 0.7, 0.8] }) };
const kLeg = { both: { knee: [-33, 6.5, 10], shin: [-1, 0.26, 0], toes: -150 } };
P.v_klow = { pelvis: [9, 22], torso: 74, flex: 2, gaze: 64, legs: kLeg, arms: P.t_push_low.arms };
P.v_kup = { pelvis: [3, 32], torso: 55, flex: 2, gaze: 48, legs: kLeg, arms: P.t_push.arms };
P.v_lowlook = { ...P.t_push_low, torso: 78, flex: -8, gaze: 6, headFwd: 3 };      // head up for a joke
// face down (knees at x -30 like n_four): flat as a fallen statue · head up · sphinx · heel to the seat · push up to all fours · thread the needle
const flatLeg = { ankle: [-73.5, 9, 9], toes: -168, pole: [0.1, -1, 0.1] }, flatArm = { both: { hand: [4, 7.5, 33], pole: [0, 0.6, 1], fingers: [-1, -0.05, 0.1], palm: [0, 1, 0], grip: 0.2 } };
P.v_flat = { pelvis: [12, 14.5], torso: 89, flex: 0, gaze: 92, headFwd: 0, legs: { both: flatLeg }, arms: flatArm };
P.v_flatup = { ...P.v_flat, torso: 80, flex: -26, gaze: 22 };
const fore = { hand: [76, 6, 17], pole: [-0.7, -1, 0.25], fingers: [1, -0.02, -0.05], palm: [0, -1, 0], grip: 0.05 };
P.v_sph = { pelvis: [12, 14], torso: 57, flex: -50, gaze: 0, legs: { both: flatLeg }, arms: { both: fore } };
P.v_quad = { pelvis: [12, 14], torso: 82, flex: -14, gaze: 60, legs: { near: { knee: [-31, 7.5, 11], shin: 137, toes: -318 }, far: flatLeg }, arms: { near: { hand: [6, 43, 14], pole: [0.1, 1, 0.6], fingers: [-0.9, 0.1, -0.35], palm: [-0.2, -0.9, -0.3], grip: 0.9 }, far: { ...fore, hand: [72, 6, 6], fingers: [0.4, 0, -0.9], pole: [0.3, 0.45, 1] } } };
P.v_q2 = { ...P.v_quad, legs: { near: { knee: [-31, 7.5, 11], shin: 180, toes: -275 }, far: flatLeg }, arms: { near: { ...P.v_quad.arms.near, hand: [2, 40, 22] }, far: P.v_quad.arms.far } };
P.v_q1 = { ...P.v_quad, torso: 76, flex: -24, gaze: 40, legs: { near: { knee: [-31, 7.5, 11], shin: 226, toes: -229 }, far: flatLeg }, arms: { near: { ...P.v_quad.arms.near, hand: [10, 24, 32] }, far: { ...fore, hand: [73, 6, 12], pole: [-0.5, 1, 0.9] } } };
P.v_press0 = { ...P.v_flat, torso: 80, flex: -14, gaze: 50, arms: { both: { hand: [40, 7, 27], pole: [-1, 0.9, 0.6], ...palmDown } } };
P.v_s1 = { ...P.v_sph, torso: 62, flex: -42, gaze: 10, legs: { near: { knee: [-31, 7.5, 11], shin: 251, toes: -204 }, far: flatLeg }, arms: { near: fore, far: { ...fore, hand: [75, 7, 17], pole: [-0.5, 0.5, 1] } } };
P.v_q0 = { ...P.v_press0, legs: { near: { knee: [-31, 7.5, 11], shin: 252, toes: -203 }, far: flatLeg }, arms: { near: { hand: [22, 14, 36], pole: [-0.9, 0.9, 0.8], ...palmDown }, far: { hand: [56, 16, 27], pole: [-0.6, 1, 0.9], ...palmDown } } };
P.v_lowout = { ...P.t_push_low, pelvis: [10, 21], torso: 85, gaze: 84, arms: { both: { hand: [26, 9, 36], pole: [-0.6, 1, 0.7], fingers: [0.05, 0.06, 1], palm: [-1, 0, 0], grip: 0.1 } } };      // the hands sweep back beside the body
P.v_sweep = { ...P.v_flatup, torso: 76, flex: -32, gaze: 14, arms: { both: { hand: [32, 11, 55], pole: [-0.5, 0.8, 1], fingers: [0.1, 0.1, 1], palm: [-0.8, -0.5, 0], grip: 0.1 } } };      // the hands sweep forward beside the body, fingers out
const upLeg = { both: { knee: [-30, 6.5, 11], shin: -89, toes: -174 } };
P.v_up1 = { pelvis: [8.9, 27], torso: 72, flex: -10, gaze: 50, legs: upLeg, arms: { both: { hand: [40, 7, 25], pole: [-1, 0.5, 0.7], ...palmDown } } };
P.v_up2 = { pelvis: [-12.8, 47], torso: 70, flex: 0, gaze: 62, legs: upLeg, arms: { both: { hand: [27, 7, 21], pole: [-1, 0.2, 0.4], ...palmDown } } };
P.v_half = { pelvis: [0, 38.5], torso: 66, flex: -6, gaze: 56, legs: { both: { knee: [-30, 6.5, 11], shin: -89, toes: -174 } }, arms: { both: { hand: [36, 7, 22], pole: [-1, 0.3, 0.5], ...palmDown } } };
P.v_thread = { pelvis: [-32, 50.2], torso: 117, flex: 6, twist: -62, gaze: 112, headRoll: -34, legs: n4.legs, arms: { far: { hand: [6, 7, -38], pole: [0.2, 0.3, 1], fingers: [0.1, 0.02, -1], palm: [0, 1, 0], grip: 0.1 }, near: { hand: [63, 7.5, 6], pole: [-0.2, 1, 0.9], fingers: [1, -0.04, 0], palm: [0, -1, 0], grip: 0.05 } } };
P.v_thread0 = { ...P.n_four, torso: 82, twist: -8, gaze: 84, arms: { near: n4.arms.both, far: { hand: [10, 24, 4], pole: [-0.4, 0.6, 1], fingers: [0.1, -0.1, -1], palm: [0, 1, 0], grip: 0.1 } } };
// one dumbbell: "db": "goblet" (upright in both hands at the chest) | "near" (one hand). Goblet squat · one-arm row, far hand on the block (props {block:{x:58}}) · one-arm press
const gob = (x, h) => ({ both: { hand: [x, h, 8.5], pole: [-0.4, -1, 0.75], fingers: [0.3, 0.9, 0.1], palm: [0.15, 0.25, -1], grip: 0.45 } }), gobLeg = { both: { at: [4, 20], yaw: 28, pole: [1, 0.35, 0.75] } };
P.v_gob0 = { pelvis: [-1, 92.5], torso: 0, flex: -2, gaze: 2, legs: gobLeg, arms: gob(21, 126) };
P.v_gob1 = { pelvis: [-21, 41], torso: 26, flex: -2, gaze: 6, legs: gobLeg, arms: gob(25, 74) };
const rowLeg = { near: { at: [-34, 13], yaw: 8, pole: [1, 0.3, 0.1] }, far: { at: [4, 12], yaw: 6, pole: [1, 0.3, 0.2] } }, onBlock = { hand: [42, 50.5, 15], pole: [-0.5, 0.2, 1], fingers: [1, -0.05, 0], palm: [0, -1, 0], grip: 0.08 };
P.v_row0 = { pelvis: [-18, 84], torso: 70, flex: -6, gaze: 46, legs: rowLeg, arms: { near: { hand: [25, 49, 25], pole: [-1, 0.1, 0.35], fingers: [0.05, -1, 0], palm: [0, 0, -1], grip: 1.15 }, far: onBlock } };
P.v_row1 = { ...P.v_row0, twist: -7, arms: { near: { hand: [-1, 82, 26], pole: [-1, 0.9, 0.3], fingers: [0.12, -1, 0], palm: [0, 0, -1], grip: 1.15 }, far: onBlock } };
P.v_pr0 = { ...P.f_stand, flex: -2, torso: 0, arms: { near: pr(152, 40).both, far: hip } };
P.v_pr1 = { ...P.f_stand, flex: -2, torso: 0, gaze: -4, arms: { near: pr(190, 27).both, far: hip } };
// at the kitchen counter (props {block:{x:76, sv:[1.24,2.04,2.2]}}, top 93): one-leg stand and its wobble · leg back · push away from the edge
const balLeg = { near: { knee: [31, 62, 11], shin: -55, toes: -46 }, far: { at: [0, 6], yaw: 6 } }, balArm = (a, b) => ({ near: { sh: 8, el: 14, out: a, outF: a + 6, grip: 0.1 }, far: { sh: 8, el: 14, out: b, outF: b + 6, grip: 0.1 } });
P.v_bal0 = { pelvis: [0, 93.6, -4], torso: 0, flex: -4, legs: { near: balLeg.near, far: balLeg.far }, arms: { both: hip } };
P.v_bal = { ...P.v_bal0, arms: balArm(72, 72) };
P.v_balN = { ...P.v_bal0, pelvis: [1, 93.4, -5], side: 7, torso: 2, arms: balArm(84, 56) };
P.v_balF = { ...P.v_bal0, pelvis: [-1, 93.4, -3], side: -7, torso: -2, arms: balArm(56, 84) };
const ctr = (o = {}) => ({ both: { hand: [56, 98, 20], pole: [-0.6, -1, 0.7], fingers: [1, -0.12, 0], palm: [0, -1, 0], grip: 0.15, ...o } });
P.v_ctr = { pelvis: [2, 94], torso: 16, flex: -4, gaze: 8, legs: hf(), arms: ctr() };
P.v_kick = { pelvis: [5, 93], torso: 26, flex: -10, gaze: 10, legs: { near: { ankle: [-54, 35, 12], toes: -42, pole: [1, -0.3, 0.1] }, far: { at: [0, 12], yaw: 6, pole: [1, 0.3, 0.2] } }, arms: ctr() };
const cpLeg = { both: { at: [-60, 11], yaw: 2, raise: 24 } };
P.v_cpstep = { pelvis: [-4, 88], torso: 24, flex: 0, gaze: 16, legs: { near: cpLeg.both, far: { at: [0, 12], yaw: 6, pole: [1, 0.3, 0.2] } }, arms: ctr() };
P.v_cp0 = { pelvis: [-13.5, 87], torso: 30, flex: 0, gaze: 24, legs: cpLeg, arms: ctr() };
P.v_cp1 = { pelvis: [1.5, 77], torso: 42, flex: 0, gaze: 34, legs: cpLeg, arms: ctr({ pole: [-1, 0.1, 0.9] }) };
P.v_peer = { pelvis: [-12, 90], torso: 50, flex: 22, gaze: 26, headFwd: 3, legs: hf(), arms: ctr({ hand: [54, 98, 30], pole: [-0.6, 0.2, 1] }) };      // he bends down and stares at the cup
P.v_peer2 = { ...P.v_peer, pelvis: [-9, 89], torso: 56, flex: 20, tilt: 12, gaze: 24, headFwd: 5 };
// sitting on the floor: one leg in front, one behind (Z), lean · legs wide, lean · on the back with the soles together
const zLeg = { near: { ankle: [15, 8.5, -14], toes: -6, yaw: -78, roll: 62, pole: [0.5, 0.3, 1] }, far: { ankle: [-68, 7, 50], toes: -4, yaw: 107, roll: -76, pole: [0.5, 0.1, 1] } };
P.v_z = { pelvis: [-36, 13.5], torso: 2, flex: -4, gaze: 0, legs: zLeg, arms: { near: { hand: [-2, 22, 30], pole: [-1, -0.2, 0.7], fingers: [0.9, -0.3, -0.3], palm: [0, -1, 0], grip: 0.2 }, far: { hand: [-20, 7, 32], pole: [-0.6, 0.3, 1], fingers: [0.7, -0.04, 0.7], palm: [0, -1, 0], grip: 0.05 } } };
P.v_zlean = { ...P.v_z, torso: 36, flex: 4, gaze: 24, arms: { near: { hand: [26, 7, 20], pole: [-0.6, 0.6, 1], fingers: [1, -0.04, -0.1], palm: [0, -1, 0], grip: 0.05 }, far: { hand: [24, 7, 12], pole: [-0.6, 0.6, 1], fingers: [1, -0.04, -0.1], palm: [0, -1, 0], grip: 0.05 } } };
P.v_zmid = { ...P.q_sit, torso: -3, arms: { near: { hand: [-40, 24, 46], pole: [-0.8, 0.2, 0.8], fingers: [0.05, 0.12, 1], palm: [0, -1, 0], grip: 0.1 }, far: P.q_sit.arms.both } };      // the hand comes forward around the outside
const wideLeg = { both: { ankle: [29, 8, 62], toes: 78, yaw: 38, pole: [0.1, 1, 0.1] } };
P.v_wide = { pelvis: [-36, 12.4], torso: 3, flex: 0, gaze: 0, legs: wideLeg, arms: { both: { hand: [-7, 7, 16], pole: [-0.8, 0.1, 1], fingers: [1, -0.04, 0], palm: [0, -1, 0], grip: 0.05 } } };
P.v_widelean = { ...P.v_wide, torso: 38, flex: 10, gaze: 30, arms: { both: { hand: [29, 7, 13], pole: [-0.5, 0.6, 1], fingers: [1, -0.04, 0], palm: [0, -1, 0], grip: 0.05 } } };
P.v_lazy = { ...P.q_lie, flex: 2, legs: { both: { ankle: [-4, 9.6, 8.5], toes: -4, yaw: -10, roll: 82, pole: [0.15, 0.12, 1] } }, arms: { both: { hand: [-52, 7, 60], pole: [0.1, 0.3, 1], fingers: [0.7, 0.02, 0.7], palm: [0, 1, 0], grip: 0.25 } } };
// ---- night of 2 Jan 2027 (y_): the back moves four ways · first deadlift (hips to the wall, to the knees, from the floor) · legs on the wall spell a word · stretching in a meeting · from half a pull-up to a whole one · touch your toes
// hunched over the phone · hands on the lower back, lean back · arms folded, turn (angles for the trunk, hands computed so that the folded arms turn with it)
P.y_hunch = { ...P.f_stand, pelvis: [-2, 93.4], torso: 13, flex: 48, gaze: 44, headFwd: 7, protract: 4, arms: { both: { hand: [33, 113, 7], pole: [-0.5, -1, 0.6], fingers: [0.5, 0.6, -0.5], palm: [-0.5, 0.7, 0], grip: 0.4 } } };
const loin = (x, h) => ({ both: { hand: [x, h, 17], pole: [-1, 0.05, 0.75], fingers: [0.15, -0.8, -0.6], palm: [1, 0, 0], grip: 0.1 } });
P.y_back0 = { ...P.f_stand, arms: loin(-15, 104) };
P.y_back = { ...P.f_stand, pelvis: [10, 92.6], torso: -15, flex: -40, gaze: -40, headFwd: 0, legs: hf(), arms: loin(-9, 103) };
const fold3 = d => { const a = d * 0.85 * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), T = (v, k) => { const z = v[2] * k, x = v[0]; return [x * c + z * s, v[1], (z * c - x * s) * k]; }, A = (o, k) => ({ hand: T(o.hand, k), pole: T(o.pole, k), fingers: T(o.fingers, k), palm: T(o.palm, k), grip: 0.35 });
  return { ...P.f_stand, twist: d, torso: 0, flex: -4, gaze: 0, legs: { both: { at: [0, 16], yaw: 12 } }, arms: { near: A({ hand: [30, 125, -5], pole: [0.1, 0, 1], fingers: [0.05, 0.02, -1], palm: [-0.2, -1, 0] }, 1), far: A({ hand: [27, 121, -5], pole: [0.1, 0, 1], fingers: [0.05, 0.02, -1], palm: [-0.2, -1, 0] }, -1) } }; };
P.y_fold = fold3(0); P.y_turnN = fold3(-54); P.y_turnF = fold3(54);
// wall behind him (props {mwall:{x:-35, ry:180}}): hips back until they touch it · both hands full, the hips close the fridge · deadlift down to the knees
P.y_hinge0 = { ...P.f_stand, legs: dl, arms: { both: { ...hip, hand: [3, 102, 23] } } };
P.y_hinge = { pelvis: [-20, 88.4], torso: 54, flex: -8, gaze: 36, legs: dl, arms: { both: { ...hip, hand: [-10, 97, 25] } } };
P.y_full0 = { ...P.f_stand, legs: dl, arms: { both: { hand: [30, 112, 18], pole: [-0.5, -1, 0.6], fingers: [0.9, 0.25, -0.35], palm: [-0.1, 0.5, -1], grip: 0.3 } } };
P.y_full = { ...P.y_full0, pelvis: [-21, 89], torso: 40, flex: -6, gaze: 18, arms: { both: { hand: [30, 97, 18], pole: [-0.5, -1, 0.6], fingers: [0.9, 0.25, -0.35], palm: [-0.1, 0.5, -1], grip: 0.3 } } };
// lying with the legs on a wall (props {mwall:{x:-18}}): straight up (L) · soles together (O) · wide (V)
const limp = { both: { hand: [-54, 7, 58], pole: [0.1, 0.3, 1], fingers: [0.75, 0.02, 0.65], palm: [0, 1, 0], grip: 0.25 } }, onWall = { ...P.q_lie, pelvis: [-37, 13.8], flex: 3, gaze: -76 };
P.y_L = { ...onWall, legs: { both: { ankle: [-27.5, 98.6, 10], toes: 158, pole: [-1, 0.2, 0.05] } }, arms: limp };
P.y_O = { ...onWall, legs: { both: { ankle: [-28, 63, 8.5], toes: 92, yaw: -6, roll: 82, pole: [-0.1, 0.1, 1] } }, arms: limp };
P.y_Ok = { ...onWall, legs: { both: { ankle: [-29, 74, 11], toes: 118, yaw: -2, roll: 40, pole: [-0.6, 0.1, 0.8] } }, arms: limp };      // from the O to the straight legs
P.y_V2 = { ...onWall, legs: { both: { ankle: [-27.5, 75, 67], toes: 158, yaw: 0, pole: [-1, 0.2, 0.3] } }, arms: limp };
P.y_V = { ...onWall, legs: { both: { ankle: [-27.5, 82, 60], toes: 158, yaw: 0, pole: [-1, 0.2, 0.3] } }, arms: limp };
// the feet walk up the wall step by step · toes pulled towards the head (ankle pumps in the hold)
const wf = h => ({ ankle: [-37 + (h - 40) * 0.16, h, 10], toes: 92 + (h - 40) * 0.95, pole: [-1, 0.3, 0.05] });
P.y_Lk0 = { ...onWall, legs: { both: wf(54) }, arms: limp }; P.y_LkN = { ...onWall, legs: { near: wf(70), far: wf(55) }, arms: limp }; P.y_LkF = { ...onWall, legs: { near: wf(71), far: wf(84) }, arms: limp }; P.y_LN = { ...onWall, legs: { near: wf(96), far: wf(86) }, arms: limp };
P.y_Lp = { ...onWall, legs: { both: { ankle: [-27.5, 98.6, 10], toes: 186, pole: [-1, 0.2, 0.05] } }, arms: limp };
P.y_Lk = { ...onWall, legs: { both: { ankle: [-31, 72, 10], toes: 128, pole: [-1, 0.3, 0.05] } }, arms: limp };      // knees bent, the feet walk down the wall
// in a meeting, on the block behind him (props {block:{x:-38}}): round · chest forward · lean over, one arm up · one leg long, lean in · very interested
P.y_mRound = { ...sit38, pelvis: [-40, 57.3], torso: 12, flex: 66, gaze: 62, headFwd: 4, protract: 4, arms: { both: { ...lap38, hand: [-7, 69, 16] } } };
P.y_mArch = { ...sit38, pelvis: [-37, 57.3], torso: 1, flex: -38, gaze: -18, protract: -4, arms: { both: { ...lap38, hand: [-16, 69, 17] } } };
const seatHand = { hand: [-40, 53, 26], pole: [-0.4, 0.2, 1], fingers: [0.3, -0.9, 0.1], palm: [0, -0.5, -1], grip: 0.4 };
P.y_mUp = { ...sit38, torso: -1, flex: -4, arms: { near: { sh: 177, el: 4, out: 4, grip: 0.1 }, far: seatHand } };
P.y_mSide = { ...sit38, torso: 0, flex: -4, side: -30, arms: { near: { sh: 178, el: 0, out: -20, outF: -42, grip: 0.08 }, far: { ...seatHand, hand: [-38, 52, 29] } } };
P.y_mBored = { ...sit38, torso: 16, flex: 26, gaze: 24, headFwd: 4, tilt: 12, arms: { near: { hand: [-7, 98, 11], pole: [0.2, -1, 0.5], fingers: [-0.5, 0.8, -0.2], palm: [-1, 0, 0], grip: 0.5 }, far: { hand: [-8, 70, -2], pole: [-0.2, -0.3, 1], fingers: [0.2, 0, -1], palm: [0, -1, 0], grip: 0.3 } } };      // head on the hand, falling asleep
P.y_mBored2 = { ...P.y_mBored, torso: 19, flex: 32, gaze: 36, tilt: 17, arms: { near: { ...P.y_mBored.arms.near, hand: [-4, 94, 11] }, far: P.y_mBored.arms.far } };
const edge38 = { ...sit38, pelvis: [-20, 57.6] }, longLeg = { near: { ankle: [62, 9, 11], toes: 62, pole: [0.1, 1, 0.05] }, far: { at: [4, 13], yaw: 6 } };      // he slides to the edge of the seat, otherwise the thigh of the long leg sinks into the block
P.y_mLeg = { ...edge38, torso: 2, flex: -2, legs: longLeg, arms: { near: { ...lap38, hand: [3, 59, 16], fingers: [0.9, -0.5, 0] }, far: { ...lap38, hand: [6, 67, 15] } } };
P.y_mLean = { ...edge38, torso: 38, flex: -8, gaze: 22, legs: longLeg, arms: { near: { ...lap38, hand: [13, 52, 16], fingers: [0.9, -0.5, 0] }, far: { ...lap38, hand: [13, 65, 14] } } };
P.y_mChin = { ...edge38, torso: 31, flex: 2, gaze: 8, legs: longLeg, arms: { near: { hand: [27, 101, 8], pole: [0.1, -1, 0.5], fingers: [-0.55, 0.8, -0.3], palm: [-1, 0, 0], grip: 0.9 }, far: { hand: [21, 75, -3], pole: [-0.2, -0.6, 1], fingers: [0.2, 0, -1], palm: [0, 1, 0], grip: 0.4 } } };
P.y_mEdge = { ...edge38, torso: 8, flex: 2, gaze: 4, legs: { both: { at: [6, 13], yaw: 8 } }, arms: { both: { ...lap38, hand: [7, 70, 16] } } };
// low bar (props {bar:{x:-42, sv:[1,.44,1]}}, bar 99 cm high): body row, hanging and pulled up · under it from the seat · halfway on the high bar
const rowHand = (o = {}) => ({ both: { hand: [-44.5, 91.5, 27], pole: [0.1, -1, 0.55], fingers: [-0.2, 1, 0], palm: [1, 0.2, 0], grip: 1.05, ...o } }), heel = { both: { ankle: [72, 8.5, 9], toes: 72, pole: [0, 1, 0] } };
P.y_row0 = { pelvis: [-12.5, 27.5], torso: -75, flex: 0, gaze: -72, headFwd: 1, legs: heel, arms: rowHand() };
P.y_row1 = { pelvis: [-1.5, 51.5], torso: -60, flex: -4, gaze: -50, headFwd: 1, legs: heel, arms: rowHand({ pole: [0.25, -1, 0.8] }) };
P.y_half = { ...P.t_top, pelvis: [3, 143], torso: -3, flex: -8, gaze: -12, legs: hangLeg(-10, 55), arms: { both: { hand: [9.5, 218, 30], ...grip, pole: [0.2, -1, 0.75] } } };
P.y_half2 = { ...P.y_half, pelvis: [3.5, 147, 1.5], side: 4, gaze: -16, legs: hangLeg(-6, 60) };      // he struggles
// toes: not even close · there · downward dog, one knee and the other · front leg long, hips back (far knee on the floor) · hanging with soft knees
P.y_near = { ...P.j_toes, pelvis: [-10, 91.5], torso: 66, flex: 46, gaze: 92, arms: { both: { hand: [25, 62, 13], pole: [-0.6, 0.2, 0.8], fingers: [0.05, -1, 0], palm: [-0.7, 0, -0.6], grip: 0.05 } } };
P.y_near2 = { ...P.y_near, pelvis: [-10.5, 91], torso: 69, flex: 49, gaze: 96, arms: { both: { ...P.y_near.arms.both, hand: [25, 57, 13] } } };
P.y_touch = { pelvis: [-14, 90.5], torso: 114, flex: 62, gaze: 140, headFwd: 2, legs: hf(), arms: { both: { hand: [19, 21, 13], pole: [-0.5, 0.2, 0.9], fingers: [0.1, -1, 0], palm: [-0.8, 0, -0.5], grip: 0.05 } } };
P.y_soft = { ...P.y_touch, pelvis: [-17, 74], torso: 112, flex: 58, legs: { both: { at: [0, 14], yaw: 14, pole: [1, 0.3, 0.3] } }, arms: { both: { hand: [22, 19, 15], pole: [-0.5, 0.2, 0.9], fingers: [0.3, -1, 0], palm: [-0.8, 0, -0.5], grip: 0.05 } } };
const dogLeg = (b, k) => ({ at: [-101, 13], yaw: 4, raise: b ? 46 : 4, pole: [1, 0.2, 0.15 * k] });
P.y_dogN = { ...P.n_dog, pelvis: [-49, 75, 2], side: 3, legs: { near: dogLeg(1, 1), far: dogLeg(0, 1) } };
P.y_dogF = { ...P.n_dog, pelvis: [-49, 75, -2], side: -3, legs: { near: dogLeg(0, 1), far: dogLeg(1, 1) } };
P.y_split0 = { pelvis: [-44, 50], torso: 52, flex: 4, gaze: 40, legs: { near: { at: [-6, 15], yaw: 8, pole: [1, 0.3, 0.2] }, far: { knee: [-58, 6.5, 11], shin: -90, toes: -176 } }, arms: { both: { hand: [-10, 50, 18], pole: [-0.6, 0.1, 1], fingers: [0.9, -0.3, -0.2], palm: [0, -1, 0], grip: 0.2 } } };
P.y_split = { pelvis: [-66, 49.6], torso: 47, flex: 0, gaze: 34, legs: { near: { ankle: [9, 9, 14], toes: 64, pole: [0.2, 1, 0.05] }, far: { knee: [-58, 6.5, 11], shin: -90, toes: -176 } }, arms: { both: { hand: [-17, 35, 17], pole: [-0.5, 0.4, 1], fingers: [0.95, -0.35, -0.1], palm: [0, -1, -0.1], grip: 0.3 } } };
P.y_splitup = { pelvis: [-40, 58], torso: 76, flex: 8, gaze: 66, legs: { near: P.y_split0.legs.near, far: { ankle: [-90, 24, 12], toes: -112, pole: [1, 0.1, 0.1] } }, arms: { both: { hand: [10, 24, 19], pole: [-0.5, 0.4, 0.8], fingers: [0.9, -0.4, 0], palm: [0, -1, 0], grip: 0.1 } } };      // the back foot is lifted before it is set on the toes, otherwise it turns through the floor
// ---- carved relief at the end of a reel: "frieze": ["j_quad", "j_hinge", "j_calf"] (figure3d.js places the three on their panels). dx = shift to the middle, col/block = x of the prop in pose coordinates
P.RELIEF = {
  f_lunge: { dx: 4, focus: ['near:quad'] }, g_lunge: { dx: 14, focus: ['near:quad'] }, g_chest: { dx: 0, ry: -50, col: 23, focus: ['far:chest'] }, f_chest: { dx: 0, ry: -50, col: 23, focus: ['far:chest'] }, f_side: { dx: 0, ry: -62, focus: { 'near:lats': 1, 'near:obliques': 0.8 } },
  j_quad: { dx: -22, col: 65, focus: ['near:quad'] }, j_hinge: { dx: -30, block: 78, focus: ['near:hamstring'] }, j_calf: { dx: -13, col: 65, focus: ['near:calf'] },
  f_tuck: { dx: 0, focus: ['neck'] }, f_ear: { dx: 0, ry: -68, focus: ['near:neck', 'near:trap'] }, f_behind: { dx: 4, ry: -20, focus: ['chest'] },
  f_squat: { dx: -8, focus: ['quad'] }, f_sidelunge: { dx: 4, ry: -92, focus: ['near:adductor', 'near:hamstring'] },
  f_sit_reach: { dx: -10, block: 0, focus: ['lats'] }, f_sit_twist: { dx: -10, block: 0, focus: ['obliques'] }, f_sit_fold: { dx: -10, block: 0, focus: ['lowerBack', 'lats'] },
  t_hang: { dx: 0, bar: 0, ry: -90, focus: ['forearm', 'lats'] }, t_scap: { dx: 0, bar: 0, ry: -90, focus: ['upperBack', 'lats'] }, t_top: { dx: 0, bar: 0, ry: -90, focus: ['lats', 'biceps'] },
  t_push_low: { dx: 8, sc: 0.7, focus: ['chest', 'triceps'] }, t_squat: { dx: -4, focus: ['quad'] }, t_plank: { dx: 4, sc: 0.7, focus: ['abs', 'obliques'] },
  t_dl_low: { dx: -6, db: 1, focus: ['hamstring', 'lowerBack'] }, t_row_up: { dx: -6, db: 1, focus: ['lats', 'upperBack'] }, t_press_up: { dx: 0, db: 1, ry: -50, focus: ['deltoid', 'triceps'] },
  f_cat: { dx: -6, focus: ['lowerBack', 'upperBack'] }, f_sink: { dx: -22, sc: 0.78, block: 82, focus: ['lats'] }, f_child: { dx: -2, focus: ['lats', 'lowerBack'] },
};
module.exports = P;
