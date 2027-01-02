// Camera maths shared by the plan and the 2D overlay (must match scene.js). az: 0 = pure side view, + = swings toward the front of the body, el = height angle, span = centimetres that fill the picture area (780 px)
const { V } = require('./rig'); const W = 1080, H = 1920, D = Math.PI / 180, AREA = 780;
function camera({ l, span, az = 18, el = 6, fov = 26, cx = 540, cy = 800 }) { const dist = (span / AREA * H / 2) / Math.tan(fov / 2 * D), a = az * D, e = el * D; return { l, p: [l[0] + dist * Math.cos(e) * Math.sin(a), l[1] + dist * Math.sin(e), l[2] + dist * Math.cos(e) * Math.cos(a)], dist, fov, dx: cx - W / 2, dy: cy - H / 2 }; }
function project(c, q) { const f = V.norm(V.sub(c.l, c.p)), r = V.norm(V.cross(f, [0, 1, 0])), u = V.cross(r, f), v = V.sub(q, c.p), z = V.dot(v, f), k = (H / 2) / Math.tan(c.fov / 2 * D) / z; const x = W / 2 + V.dot(v, r) * k + c.dx; return [c.mirror ? W - x : x, H / 2 - V.dot(v, u) * k + c.dy, k]; }
module.exports = { camera, project };
