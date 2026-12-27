// Mobility Minute 3D stage: studio light, props and the anatomical body. Frames come from plan (figure3d.js): bodies, camera, props, focus.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { polygonise } from './body.js';
const W = 1080, H = 1920; let R, scene, cam, key, D, bodies = [], props = {}, back, floorMat, rim1, rim2;
const U = { uT: { value: 0 }, uAcc: { value: new THREE.Color('#5CFFD2') } };

function bodyMaterial() {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.46, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.42, envMapIntensity: 0.32 });
  m.userData.u = { uGood: { value: 0 }, uDim: { value: 0 } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U, m.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 ch; attribute float ao; varying vec4 vCh; varying float vAo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCh = ch; vAo = ao;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vCh; varying float vAo; uniform float uT, uGood, uDim;')
      .replace('#include <color_fragment>', `
        float heat = smoothstep(0.12, 0.75, vCh.z), fibre = 0.5 + 0.5 * sin(vCh.w * 21.0), aoK = vAo * vAo;
        vec3 bone = vec3(0.74, 0.77, 0.80), mus = vec3(0.40, 0.47, 0.55);
        vec3 c0 = mix(bone, mus, vCh.x * 0.6); c0 *= 1.0 - 0.5 * vCh.y; c0 *= 0.93 + 0.07 * mix(1.0, fibre, vCh.x);
        vec3 red = mix(vec3(0.62, 0.015, 0.03), vec3(1.0, 0.16, 0.12), 0.35 + 0.65 * fibre); red *= 1.0 - 0.45 * vCh.y;
        diffuseColor.rgb = mix(c0, red, heat) * mix(0.28, 1.0, aoK); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.33))) * vec3(0.55, 0.6, 0.68), uDim);`)
      .replace('#include <emissivemap_fragment>', `
        float pulse = 0.72 + 0.28 * sin(uT * 5.2); totalEmissiveRadiance += heat * pulse * vec3(0.62, 0.035, 0.03) * (0.6 + 0.4 * fibre);
        float rim = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.2); totalEmissiveRadiance += rim * mix(vec3(0.05, 0.30, 0.27), vec3(0.9, 0.10, 0.08), heat) * 0.75 * vAo;`); };
  return m;
}
function makeBody() {
  const g = new THREE.BufferGeometry(), m = new THREE.Mesh(g, bodyMaterial()); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
  const mm = new THREE.MeshBasicMaterial({ color: 0x9fd8d0, transparent: true, opacity: 0.02, depthWrite: false }); const mir = new THREE.Mesh(g, mm); mir.scale.y = -1; mir.material.side = THREE.BackSide; mir.frustumCulled = false; mir.renderOrder = 3; scene.add(mir);
  return { g, m, mir };
}
const wood = () => new THREE.MeshStandardMaterial({ color: '#C99A66', roughness: 0.55, envMapIntensity: 0.6 }), steel = () => new THREE.MeshStandardMaterial({ color: '#15383C', roughness: 0.4, metalness: 0.45 }), fabric = () => new THREE.MeshStandardMaterial({ color: '#2C7F7B', roughness: 0.82 });
function box(w, h, d, r, mat, x, y, z, parent) { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
function rod(a, b, r, mat, parent) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 18), mat); m.position.copy(A).lerp(B, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
const MAKE = {   // origin on the floor; +x = forward. Sizes in cm
  mat() { const g = new THREE.Group(); box(188, 1.2, 74, 0.6, new THREE.MeshStandardMaterial({ color: '#0C3A40', roughness: 0.92 }), 0, 0.1, 0, g); return g; },
  chair() { const g = new THREE.Group(), s = steel(); box(42, 5, 44, 2.2, fabric(), 0, 43.5, 0, g); box(42, 1.6, 44, 0.7, wood(), 0, 40.4, 0, g); [[-18, -19], [-18, 19], [18, -19], [18, 19]].forEach(([x, z]) => rod([x, 40, z], [x * 1.12, 0, z * 1.08], 1.35, s, g)); [-19, 19].forEach(z => rod([-18, 40, z], [-24, 84, z], 1.35, s, g)); const b = box(3.4, 24, 41, 1.6, fabric(), -23.2, 74, 0, g); b.rotation.z = 0.13; return g; },
  stool() { const g = new THREE.Group(), s = steel(); box(38, 5, 40, 2.2, fabric(), 0, 43.5, 0, g); box(38, 1.6, 40, 0.7, wood(), 0, 40.4, 0, g); [[-16, -17], [-16, 17], [16, -17], [16, 17]].forEach(([x, z]) => rod([x, 40, z], [x * 1.12, 0, z * 1.08], 1.35, s, g)); return g; },
  desk() { const g = new THREE.Group(), s = steel(); box(76, 3.4, 104, 1.4, wood(), 38, 74.3, 0, g); [[6, -46], [6, 46], [70, -46], [70, 46]].forEach(([x, z]) => rod([x, 73, z], [x, 0, z], 1.7, s, g)); box(2, 23, 38, 0.8, new THREE.MeshStandardMaterial({ color: '#0B1D22', roughness: 0.3 }), 58, 97, -8, g); const sc = box(0.6, 20.5, 35.5, 0.3, new THREE.MeshStandardMaterial({ color: '#0d2b30', emissive: '#2fd6b4', emissiveIntensity: 0.35, roughness: 0.4 }), 56.8, 97, -8, g); sc.castShadow = false; box(13, 1, 16, 0.4, s, 58, 76.6, -8, g); rod([59, 76, -8], [59, 90, -8], 1.3, s, g); return g; },
  wall() { const g = new THREE.Group(); const m = box(14, 250, 300, 0.8, new THREE.MeshStandardMaterial({ color: '#2B6266', roughness: 0.92 }), 7, 125, -60, g); box(1.6, 9, 300, 0.5, new THREE.MeshStandardMaterial({ color: '#D9E4E2', roughness: 0.7 }), -0.6, 4.6, -60, g); return g; },
  door() { const g = new THREE.Group(), w = new THREE.MeshStandardMaterial({ color: '#D7DEDC', roughness: 0.6 }); box(9, 214, 10, 0.8, w, 0, 107, 0, g); box(9, 214, 10, 0.8, w, 0, 107, -88, g); box(9, 10, 98, 0.8, w, 0, 217, -44, g); const wl = new THREE.MeshStandardMaterial({ color: '#2B6266', roughness: 0.92 }); box(7, 222, 90, 0.5, wl, 0, 111, -138, g); return g; },
};
const backMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...U, uC: { value: new THREE.Vector2(540, 1050) } }, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position.z = gl_Position.w*0.99999; }',
  fragmentShader: `uniform float uT; uniform vec2 uC; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
  void main(){ vec2 p = gl_FragCoord.xy, q = (p - uC) / 1080.; float r = length(q * vec2(1., .82)); vec3 a = vec3(.245,.50,.485), b = vec3(.035,.125,.145), c = vec3(.012,.045,.058);
    vec3 col = mix(a, b, smoothstep(0., .72, r)); col = mix(col, c, smoothstep(.62, 1.45, r)); col += .012*sin(uT*.5 + q.x*3.); col += (h(p) - .5) / 90.; gl_FragColor = vec4(col, 1.);
  }` });
function init() {
  R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(W, H); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.02; document.body.appendChild(R.domElement);
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(28, W / H, 5, 4000); const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(new RoomEnvironment(), 0.05).texture; scene.environmentIntensity = 0.3;
  back = new THREE.Mesh(new THREE.SphereGeometry(1800, 32, 24), backMat); scene.add(back);
  key = new THREE.DirectionalLight('#FFF1E0', 2.6); key.position.set(-70, 250, 210); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -170, right: 170, top: 190, bottom: -120, near: 20, far: 700 }); key.shadow.radius = 5; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.7; scene.add(key, key.target);
  rim1 = new THREE.DirectionalLight('#5CFFD2', 1.5); rim1.position.set(-190, 130, -190); rim2 = new THREE.DirectionalLight('#9FD8FF', 1.1); rim2.position.set(230, 170, -150); scene.add(rim1, rim2, new THREE.HemisphereLight('#CFEFEC', '#0B2A2E', 0.22));
  // floor: catches the shadow and fades into the backdrop
  floorMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 w; void main(){ vec4 q = modelMatrix * vec4(position,1.); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }', fragmentShader: 'varying vec3 w; void main(){ float r = length(w.xz * vec2(1.,1.25)); vec3 c = mix(vec3(.105,.30,.30), vec3(.05,.17,.18), smoothstep(20., 300., r)); gl_FragColor = vec4(c, .85 * (1. - smoothstep(90., 420., r))); }' });
  const fl = new THREE.Mesh(new THREE.CircleGeometry(900, 64), floorMat); fl.rotation.x = -Math.PI / 2; fl.position.y = -0.55; fl.renderOrder = 1; scene.add(fl);
  const sh = new THREE.Mesh(new THREE.CircleGeometry(900, 64), new THREE.ShadowMaterial({ opacity: 0.5, transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = -0.5; sh.renderOrder = 2; sh.receiveShadow = true; scene.add(sh);
  for (const k in MAKE) { props[k] = MAKE[k](); props[k].visible = false; scene.add(props[k]); }
}
// collision check: how deep does the skin sit inside a prop or below the floor? (boxes in prop coordinates: centre, half size) → window.hits
const SOLID = { chair: [[0, 43.5, 0, 21, 2.5, 22], [-23.2, 74, 0, 1.7, 12, 20.5]], stool: [[0, 43.5, 0, 19, 2.5, 20]], desk: [[38, 74.3, 0, 38, 1.7, 52]], wall: [[7, 125, -60, 7, 125, 150]], door: [[0, 107, 0, 4.5, 107, 5]] }, LIMIT = { chair: 1.9, stool: 1.9, desk: 1.3, wall: 3.2, door: 2.6 };
window.hits = {};
function collide(m, s, f, i) { const note = (k, d) => { if (!(k in window.hits) || window.hits[k][0] < d) window.hits[k] = [Math.round(d * 10) / 10, i]; };
  for (const k in f.props) { const p = f.props[k], a = (p && p.ry || 0) * Math.PI / 180, c = Math.cos(a), n = Math.sin(a); if (!p || !SOLID[k]) continue; for (let v = 0; v < m.pos.length; v += 3) { const x = m.pos[v] + (s.dx || 0) - (p.x || 0), y = m.pos[v + 1] - (p.y || 0), z = m.pos[v + 2] + (s.dz || 0) - (p.z || 0), lx = x * c - z * n, lz = x * n + z * c; for (const b of SOLID[k]) { const d = Math.min(b[3] - Math.abs(lx - b[0]), b[4] - Math.abs(y - b[1]), b[5] - Math.abs(lz - b[2])); if (d > LIMIT[k]) note('body inside ' + k, d); } } }
  for (let v = 1; v < m.pos.length; v += 3) if (m.pos[v] < -1.6) note('body below the floor', -m.pos[v]); }
window.setData = d => { D = d; return d.frames.length; };
window.renderFrame = (i, q = 0.93) => { const f = D.frames[i]; U.uT.value = f.t;
  for (const k in props) { const p = f.props[k]; props[k].visible = !!p; if (p) { props[k].position.set(p.x || 0, p.y || 0, p.z || 0); props[k].rotation.y = (p.ry || 0) * Math.PI / 180; } }
  while (bodies.length < f.bodies.length) bodies.push(makeBody());
  bodies.forEach((b, k) => { const s = f.bodies[k]; b.m.visible = b.mir.visible = !!s; if (!s) return; const m = polygonise(s.j, s.focus || {}); collide(m, s, f, i); b.g.dispose(); b.g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3)); b.g.setAttribute('normal', new THREE.BufferAttribute(m.nor, 3)); b.g.setAttribute('ch', new THREE.BufferAttribute(m.ch, 4)); b.g.setAttribute('ao', new THREE.BufferAttribute(m.ao, 1)); b.g.setIndex(new THREE.BufferAttribute(m.idx, 1)); b.m.position.set(s.dx || 0, 0, s.dz || 0); b.mir.position.copy(b.m.position); b.m.material.userData.u.uDim.value = s.dim || 0; });
  const c = f.cam; cam.fov = c.fov; cam.position.set(...c.p); cam.lookAt(...c.l); cam.near = c.dist * 0.05; cam.far = c.dist + 2500; cam.setViewOffset(W, H, -c.dx, -c.dy, W, H); cam.updateProjectionMatrix(); const la = (f.light ?? 0) * Math.PI / 180, put = (o, x, y, z) => o.position.set(c.l[0] + x * Math.cos(la) + z * Math.sin(la), y, c.l[2] - x * Math.sin(la) + z * Math.cos(la)); key.target.position.set(c.l[0], 20, c.l[2]); put(key, -95, 235, 190); put(rim1, -190, 130, -190); put(rim2, 230, 170, -150);
  R.render(scene, cam); return q ? R.domElement.toDataURL('image/jpeg', q) : R.info.render.triangles; };
init(); window.ready = true;
