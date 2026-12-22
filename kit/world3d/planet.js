// Scene "planet": photoreal Earth (NASA Blue Marble incl. sea-floor relief, night lights), oceans that drain, water balls, a Moon-like
// free "ball" list at true scale. Radius 1 = 6,371 km. Parameters (script.start / keys):
//   shot "earth" | names from script.shots, either {focus,dist,az,el} or over a place {at:[lon,lat], km, tilt, dy}         drain 0..1 (oceans fall dry, shallow seas first)   ice 0..1 (ice sheets melt)
//   clouds 0..1    gather 0..1 (drops fly from the oceans to ball 1)     size1..sizeN 0..1 (balls grow to true size)
//   script.sun_follows: true = daylight wherever the camera is (use it when the reel visits several places)
//   spin (degrees of extra rotation)     sun (degrees, direction of the light)  sunel (height of the sun, 0.42; negative lights the south)    night 0..1 (city lights)
// script.balls: [{ "id": "ball1", "km": 1385, "pos": [x,y,z], "kind": "water" | "rock", "color" }]   diameter in km, position in Earth radii
// script.view: [lon, lat] that faces the camera at the start
// flat 0..1: 1 = the Mercator wall map, 0 = the real globe. Same scale at the equator, so a country visibly shrinks to its true size
//   while the map rolls up. Set clouds 0 and night 0 while flat.
// script.countries: up to 6 × { "id":"gl", "names":["Greenland"] (Natural Earth names), "color":"#…", "lon":[a,b], "lat":[a,b] (optional: only
//   the parts inside), "to":[lon,lat], "turn":deg }. Parameter = id (0..1 glow). With "to", parameter "mv_<id>" 0..1 slides the country there
//   or { "id":"dots", "dots":[[lon,lat],…], "km":900, "color" }: equal circles that show how a flat map swells things towards the poles.
//   as a rigid turn of the sphere, i.e. always at TRUE size. marks: {"type":"tag","on":"gl"} or "on":[lon,lat]
export async function build({ THREE, scene, camera, R, SC, TL }) {
  const { feature } = await import('topojson');
  const load = f => new Promise((ok, no) => new THREE.TextureLoader().load('../data/' + f, t => { t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; ok(t); }, undefined, no));
  const [day, night, water, topo, cloud] = await Promise.all(['planet/day.jpg', 'planet/night.jpg', 'planet/water.png', 'earth-topology.png', 'planet/clouds.png'].map(load));
  day.colorSpace = night.colorSpace = THREE.SRGBColorSpace;
  scene.background = new THREE.Color(0x03050c);
  const NOISE = `float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p*=2.03;a*=.5;}return s;}`;
  // --- stars
  { const n = 2600, p = new Float32Array(n * 3), c = new Float32Array(n * 3); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { const z = 2 * r() - 1, a = 6.283 * r(), q = Math.sqrt(1 - z * z); p.set([q * Math.cos(a) * 40, z * 40, q * Math.sin(a) * 40], i * 3); const b = 0.25 + 0.75 * Math.pow(r(), 6); c.set([b * (0.85 + 0.15 * r()), b * 0.93, b], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    var stars = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.6, sizeAttenuation: false, vertexColors: true, depthWrite: false })); stars.frustumCulled = false; scene.add(stars); }
  // --- Earth
  const list = SC.countries || [], TW = 4096, TH = 2048; let world = null; if (list.length) { const j = await (await fetch('../node_modules/world-atlas/countries-50m.json')).json(); world = feature(j, j.objects.countries).features; }
  const D = Math.PI / 180, vec = (lon, lat) => [Math.cos(lat * D) * Math.sin(lon * D), Math.sin(lat * D), Math.cos(lat * D) * Math.cos(lon * D)], ll = v => [Math.atan2(v.x, v.z) / D, Math.asin(Math.max(-1, Math.min(1, v.y))) / D];
  const lands = list.map(c => { const rings = []; let ax = 0, ay = 0, az = 0;
      if (c.dots) c.dots.forEach(([lo, la]) => { const ctr = new THREE.Vector3(...vec(lo, la)), t1 = new THREE.Vector3(Math.cos(lo * D), 0, -Math.sin(lo * D)), t2 = new THREE.Vector3().crossVectors(ctr, t1), a = c.km / 2 / 6371, ring = []; for (let k = 0; k <= 72; k++) { const w = k / 72 * 2 * Math.PI; ring.push(ll(ctr.clone().multiplyScalar(Math.cos(a)).addScaledVector(t1, Math.sin(a) * Math.cos(w)).addScaledVector(t2, Math.sin(a) * Math.sin(w)))); } rings.push([ring]); ax += ctr.x; ay += ctr.y; az += ctr.z; });
      (c.names || []).forEach(n => { const f = world.find(q => q.properties.name === n); if (!f) throw new Error('country not in the map data: ' + n + ' – like: ' + world.map(q => q.properties.name).filter(q => q.slice(0, 3) === n.slice(0, 3)).join(', '));
      (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).forEach(poly => { const xs = poly[0].map(q => q[0]), ys = poly[0].map(q => q[1]), mx = (Math.min(...xs) + Math.max(...xs)) / 2, my = (Math.min(...ys) + Math.max(...ys)) / 2; if ((c.lon && (mx < c.lon[0] || mx > c.lon[1])) || (c.lat && (my < c.lat[0] || my > c.lat[1]))) return; rings.push(poly); const w = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)) * Math.cos(my * D), v = vec(mx, my); ax += v[0] * w; ay += v[1] * w; az += v[2] * w; }); }); const o = new THREE.Vector3(ax, ay, az).normalize(); return { ...c, rings, o, home: ll(o) }; });
  const cvs = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = TW; c.height = TH; return c; }), ctxs = cvs.map(c => { const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, TW, TH); return g; }), hl = cvs.map(c => { const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; });
  const where = lands.map(l => l.home), moveQ = (l, k) => { const A = new THREE.Vector3(...vec(...l.home)), lat = l.home[1] + (l.to[1] - l.home[1]) * k, dl = ((l.to[0] - l.home[0] + 540) % 360) - 180, lon = l.home[0] + dl * k; // north stays up: turn around the axis, then tilt along the meridian
    const q1 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), dl * k * D), side = new THREE.Vector3(Math.cos(lon * D), 0, -Math.sin(lon * D)), q2 = new THREE.Quaternion().setFromAxisAngle(side, -(lat - l.home[1]) * D), q3 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...vec(lon, lat)), (l.turn || 0) * k * D); return [q3.multiply(q2).multiply(q1), [lon, lat]]; };
  let last = ''; function raster(mv) { const key = mv.map(v => v.toFixed(4)).join(); if (key === last) return; last = key; ctxs.forEach(g => { g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, TW, TH); g.globalCompositeOperation = 'lighter'; });
    lands.forEach((l, i) => { const g = ctxs[Math.floor(i / 3)]; g.fillStyle = ['#f00', '#0f0', '#00f'][i % 3]; let q = null; if (l.to && mv[i] > 0) { const m = moveQ(l, mv[i]); q = m[0]; where[i] = m[1]; } else where[i] = l.home; const v = new THREE.Vector3();
      for (const poly of l.rings) { const rs = poly.map(ring => { let px = null; const out = ring.map(c => { let [a, b] = c; if (q) { v.set(...vec(a, b)).applyQuaternion(q); [a, b] = ll(v); } if (px != null) { while (a - px > 180) a -= 360; while (a - px < -180) a += 360; } px = a; return [a, b]; });
          const wrap = out[out.length - 1][0] - out[0][0]; if (Math.abs(wrap) > 300) { const pole = out.reduce((k, c) => k + c[1], 0) < 0 ? -90 : 90; out.push([out[out.length - 1][0], pole], [out[0][0], pole]); } return out; });   // a ring around a pole is closed over the pole
        for (const off of [-360, 0, 360]) { g.beginPath(); rs.forEach(r => { r.forEach(([a, b], k) => { const x = (a + off + 180) / 360 * TW, y = (90 - b) / 180 * TH; k ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); }); g.fill('evenodd'); } } }); hl.forEach(t => { t.needsUpdate = true; }); }
  raster(lands.map(() => 0));
  const U = { hlA: { value: hl[0] }, hlB: { value: hl[1] }, hlK: { value: [0, 0, 0, 0, 0, 0] }, hlC: { value: Array.from({ length: 6 }, (_, i) => new THREE.Color(list[i] ? list[i].color : '#fff')) }, flatK: { value: 0 }, delta: { value: 0 }, day: { value: day }, nightT: { value: night }, wat: { value: water }, topo: { value: topo }, cloud: { value: cloud }, sun: { value: new THREE.Vector3(1, 0.4, 0.8) }, drain: { value: 0 }, ice: { value: 0 }, clouds: { value: 1 }, nightA: { value: 1 }, lod: { value: 0 }, time: { value: 0 }, cs: { value: 0 }, sh: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] } };
  const [lon0, lat0] = SC.view || [-40, 15];
  const eg = new THREE.PlaneGeometry(1, 1, 320, 200); { const uvA = eg.attributes.uv, ps = eg.attributes.position; for (let i = 0; i < uvA.count; i++) { ps.setXYZ(i, (uvA.getX(i) - 0.5) * 2 * Math.PI, (uvA.getY(i) - 0.5) * Math.PI, 0); } }
  const earth = new THREE.Mesh(eg, new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide,
    vertexShader: `uniform float flat_,delta;varying vec2 u;varying vec3 n,w,o;void main(){float la=position.x,ph=position.y,lon=la+(${(lon0 * Math.PI / 180).toFixed(6)});u=vec2(lon/6.28318530718+.5,ph/3.14159265359+.5);
      o=vec3(-cos(lon+3.14159265)*cos(ph),sin(ph),sin(lon+3.14159265)*cos(ph));float a=la+delta;vec3 s=vec3(cos(ph)*sin(a),sin(ph),cos(ph)*cos(a));float p2=clamp(ph,-1.4835,1.4835);vec3 f=vec3(la,log(tan(.78539816+p2*.5))-(${Math.log(Math.tan(Math.PI / 4 + lat0 * Math.PI / 360)).toFixed(6)}),1.);
      float k=flat_,c=1.-k;vec3 q;if(k<=0.)q=s;else if(k>=1.)q=f;else{float e=k*k*(3.-2.*k);vec3 roll=vec3(sin(la*c)/max(c,.02),0.,1.+(cos(la*c)-1.)/max(c,.02));vec3 bend=vec3(roll.x,f.y,roll.z);q=mix(s,mix(bend,f,k),smoothstep(0.,1.,e));}
      n=normalize(mix(s,vec3(0.,0.,1.),k));w=q;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`.replaceAll('flat_', 'flatK'),
    fragmentShader: `uniform sampler2D day,nightT,wat,topo,cloud,hlA,hlB;uniform float hlK[6];uniform vec3 hlC[6];uniform float flatK;uniform vec3 sun;uniform float drain,ice,clouds,nightA,lod,time,cs;uniform vec4 sh[3];varying vec2 u;varying vec3 n,w,o;${NOISE}
    float lum(vec3 c){return dot(c,vec3(.3,.5,.9));}
    void main(){
      vec3 N=normalize(n),V=normalize(cameraPosition-w),L=normalize(sun);
      vec3 c=texture2D(day,u,lod).rgb; float wm=smoothstep(.35,.65,texture2D(wat,u,lod).r); float lat=abs(u.y-.5)*180.;
      // bathymetry hides in the ocean blue: brighter = shallower
      float sea=clamp(lum(c)*2.6,0.,1.); bool rough=drain>.001||ice>.001; float fine=rough?fbm(o*38.):.5;
      float level=drain*1.35-.12; float dry=wm*smoothstep(0.,.10,level-(1.-sea)+(fine-.5)*.16); if(drain<=.001)dry=0.;
      float edge=wm*(1.-smoothstep(0.,.07,abs(level-(1.-sea)+(fine-.5)*.16)))*step(.01,drain)*step(drain,.985);
      // relief: land from elevation, sea floor from the depth shading
      vec2 e=vec2(1./2048.,1./1024.)*(1.+lod); vec3 T=normalize(cross(vec3(0,1,0),N)),B=cross(N,T);
      float hx=texture2D(topo,u+vec2(e.x,0),lod).r-texture2D(topo,u-vec2(e.x,0),lod).r, hy=texture2D(topo,u+vec2(0,e.y),lod).r-texture2D(topo,u-vec2(0,e.y),lod).r;
      float sx=lum(texture2D(day,u+vec2(e.x,0),lod).rgb)-lum(texture2D(day,u-vec2(e.x,0),lod).rgb), sy=lum(texture2D(day,u+vec2(0,e.y),lod).rgb)-lum(texture2D(day,u-vec2(0,e.y),lod).rgb);
      float g1=0.,g2=0.; if(drain>.001&&wm>.01){g1=vn(o*180.+3.)*.6+vn(o*420.)*.4-.5;g2=vn(o*180.+9.)*.6+vn(o*420.+5.)*.4-.5;}
      vec3 Nl=normalize(N-(T*hx+B*hy)*3.2), Nf=normalize(N-(T*sx+B*sy)*2.6-(T*g1+B*g2)*.55);
      vec3 floorC=mix(vec3(.105,.062,.040),vec3(.43,.30,.185),smoothstep(.05,.95,sea+ (fine-.5)*.35)); floorC*=.82+.36*fine;
      // ice sheets → bare rock
      float white=smoothstep(.55,.8,min(c.r,min(c.g,c.b)))*(1.-wm); vec3 land=mix(c,vec3(.23,.20,.17)*(.7+.6*fine),white*ice);
      vec3 sea3=c*vec3(.75,1.05,1.25)+vec3(.0,.012,.03);
      vec3 alb=mix(land,mix(sea3,floorC,dry),wm); vec3 Nn=normalize(mix(Nl,mix(N,Nf,dry),wm));
      L=normalize(mix(L,vec3(-.35,.45,.85),flatK));float d=dot(Nn,L),dg=dot(N,L); float lit=smoothstep(-.12,.35,dg)*(.35+.65*clamp(d*1.25,0.,1.35));
      alb=pow(alb,vec3(.84))*vec3(1.08,1.06,1.0);vec3 col=alb*lit*mix(1.8,1.75,flatK); float wet=wm*(1.-dry);
      vec3 ma=texture2D(hlA,u).rgb,mb=texture2D(hlB,u).rgb;float any=0.;for(int i=0;i<6;i++){float m=i==0?ma.r:i==1?ma.g:i==2?ma.b:i==3?mb.r:i==4?mb.g:mb.b;float k=hlK[i];if(k>.001&&m>.01){float aa=clamp(fwidth(m)*1.2,.02,.5);float in_=smoothstep(.5-aa,.5+aa,m),rim=1.-smoothstep(0.,.42,abs(m-.5));vec3 hc=hlC[i];float g=dot(c,vec3(.33));col=mix(col,hc*(.42+1.5*g+.55*max(d,0.))*max(lit,.55)*1.2,in_*k*.88);col+=(hc*.4+.6)*rim*k*1.1*step(.02,m);any=max(any,in_*k);}}
      vec3 H=normalize(L+V); vec3 Nw=N; if(wet>.01&&dot(N,H)>.9)Nw=normalize(N+(vec3(vn(o*60.),vn(o*60.+5.),vn(o*60.+9.))-.5)*.10); col+=wet*(vec3(1.,.90,.74)*pow(max(dot(Nw,H),0.),110.)*.045+vec3(.25,.5,.8)*pow(max(dot(N,H),0.),14.)*.10)*smoothstep(0.,.2,dg);
      col+=edge*vec3(.45,.85,1.)*.55*smoothstep(-.1,.3,dg);
      col+=texture2D(nightT,u,lod).rgb*vec3(1.5,1.1,.7)*smoothstep(.12,-.18,dg)*nightA*(1.-wet*.6);
      for(int i=0;i<3;i++){float q=distance(normalize(w),sh[i].xyz);col*=1.-.62*(1.-smoothstep(sh[i].w*.55,sh[i].w*1.55,q))*step(.00001,sh[i].w);}
      float cl=texture2D(cloud,vec2(u.x+cs,u.y),lod).r*clouds*(1.-any*.85); col=mix(col,vec3(1.)*(.10+1.5*smoothstep(-.15,.5,dg)),cl*.86);
      if(flatK>.98&&abs(u.y-.5)>.4722)discard;float f=pow(clamp(1.-dot(N,V),0.,1.),3.2)*(1.-flatK); vec3 air=mix(vec3(.75,.52,.36),vec3(.28,.58,1.),1.-drain*.75); col+=air*f*smoothstep(-.35,.45,dg)*(1.15-.5*drain);
      gl_FragColor=vec4(col,1.);}` }));
  earth.frustumCulled = false; scene.add(earth); const globe = new THREE.Group(); scene.add(globe);
  const air = new THREE.Mesh(new THREE.SphereGeometry(1.16, 128, 80), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { sun: U.sun, drain: U.drain, flatK: U.flatK },
    vertexShader: `varying vec3 n,w;void main(){n=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader: `uniform vec3 sun;uniform float drain,flatK;varying vec3 n,w;void main(){vec3 V=normalize(cameraPosition-w);float k=max(-dot(normalize(n),V),0.);float a=pow(k,3.4)*3.2;float s=smoothstep(-.5,.7,dot(normalize(n),normalize(sun)));gl_FragColor=vec4(mix(vec3(.22,.5,1.),vec3(.62,.42,.30),drain*.8)*a*s*(1.-.45*drain)*(1.-smoothstep(0.,.35,flatK)),1.);}` })); scene.add(air);
  // --- balls
  const balls = (SC.balls || []).map((b, i) => {
    const r = b.km / 2 / 6371, uni = { sun: U.sun, time: U.time, wob: { value: 0 }, day: U.day, wat: U.wat, inv: { value: new THREE.Matrix3() }, lod2: U.lod, drain: U.drain, tint: { value: new THREE.Color(b.color || (b.kind === 'rock' ? '#8d8a86' : '#1a7fd0')) }, rock: { value: b.kind === 'rock' ? 1 : 0 }, near: { value: 0 } };
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96), new THREE.ShaderMaterial({ uniforms: uni,
      vertexShader: `uniform float time,wob;varying vec3 n,w,o;void main(){o=position;vec3 p=position;float q=sin(p.x*4.+time*5.)*sin(p.y*5.-time*4.3)*sin(p.z*4.6+time*3.7);p*=1.+wob*.09*q+wob*.03*sin(p.y*9.+time*8.);n=normalize(mat3(modelMatrix)*normal);vec4 k=modelMatrix*vec4(p,1.);w=k.xyz;gl_Position=projectionMatrix*viewMatrix*k;}`,
      fragmentShader: `uniform sampler2D day,wat;uniform mat3 inv;uniform float lod2,drain;uniform vec3 sun,tint;uniform float time,rock,near;varying vec3 n,w,o;${NOISE}
      vec3 behind(vec3 p,vec3 d){float b=dot(p,d),c=dot(p,p)-1.,k=b*b-c;if(k<0.||-b-sqrt(k)<0.)return mix(vec3(.004,.008,.02),vec3(.10,.24,.42),smoothstep(-.10,.0,k));
        vec3 g=normalize(inv*(p+d*(-b-sqrt(k))));vec2 u=vec2(atan(g.z,-g.x)/6.28318530718,1.-acos(clamp(g.y,-1.,1.))/3.14159265359);u.x=fract(u.x);vec3 c3=textureLod(day,u,lod2+1.).rgb;float m=smoothstep(.35,.65,textureLod(wat,u,lod2+1.).r);
        float s=clamp(dot(c3,vec3(.3,.5,.9))*2.6,0.,1.);return mix(c3,mix(c3,mix(vec3(.105,.062,.040),vec3(.43,.30,.185),s),drain),m)*1.7;}
      void main(){vec3 V=normalize(cameraPosition-w);vec3 q=o*1.7+vec3(0,time*.22,0);float a=fbm(q),b=vn(q*3.1+a*2.6-time*.35);
        vec3 N=normalize(n);if(rock>.5){float h=fbm(o*7.),k=fbm(o*21.);vec3 M=normalize(N+(vec3(h,k,fbm(o*7.+4.))-.5)*.7);float d=max(dot(M,normalize(sun)),0.);gl_FragColor=vec4(tint*(.35+.8*h)*(.05+1.7*d),1.);return;}
        vec3 G=N;N=normalize(N+(vec3(a,vn(q*2.+3.),vn(q*2.+7.))-.5)*.13);float f=pow(clamp(1.-dot(N,V),0.,1.),2.4);vec3 L=normalize(sun),H=normalize(L+V);
        float d=dot(N,L)*.5+.5;vec3 deep=tint*vec3(.02,.16,.40),mid=tint*vec3(.55,.92,1.10);
        float thick=clamp(dot(G,V),0.,1.);vec3 rr=refract(-V,N,.75);rr=dot(rr,rr)<.01?-V:rr;vec3 back2=behind(w+rr*.02,normalize(rr+G*-.55*(1.-thick)));
        vec3 col=mix(mid,deep,smoothstep(.25,1.,thick)*(1.15-.75*d))*(.40+.80*d);col=mix(col,back2*mix(vec3(1.),tint*vec3(.55,1.05,1.25)+.12,.80)+mid*.16*d,.62);                      // body of water, light from the sun side
        float back=pow(max(dot(-L,normalize(N+V*.35)),0.),2.5);col+=vec3(.10,.55,.75)*back*1.1;   // light that crossed the ball
        float ca=smoothstep(.45,.95,b);col+=vec3(.20,.60,.80)*ca*.10*d*thick;   // caustic veins
        vec3 rf=reflect(-V,N);float sky=smoothstep(-.2,.9,dot(rf,L));col+=mix(vec3(.05,.12,.22),vec3(.75,.92,1.),sky)*f*1.05;
        col+=vec3(1.,.98,.92)*(pow(max(dot(N,H),0.),260.)*3.2+pow(max(dot(N,H),0.),28.)*.22);gl_FragColor=vec4(max(col,vec3(0.)),1.);if(any(isnan(gl_FragColor)))gl_FragColor=vec4(tint*.4,1.);}` }));
    m.position.set(...b.pos); m.scale.setScalar(1e-5); scene.add(m); return { ...b, r, m, uni };
  });
  // --- drops: from random ocean points on the visible side to ball 1
  let drops = null;
  if (balls.length && balls[0].kind !== 'rock') {
    const N = SC.drops ?? 5200, cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(water.image, 0, 0, 512, 256); const px = x.getImageData(0, 0, 512, 256).data;
    let s = 99; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const p = new Float32Array(N * 3), rn = new Float32Array(N * 3); let k = 0;
    while (k < N) { const z = 2 * r() - 1, a = 6.2832 * r(), uu = a / 6.2832, vv = Math.acos(z) / Math.PI; if (px[(Math.floor(vv * 255.9) * 512 + Math.floor(uu * 511.9)) * 4] < 128) continue; const q = Math.sqrt(1 - z * z);
      // same mapping as THREE.SphereGeometry: x = -cos(phi) sin(theta), z = sin(phi) sin(theta)
      p.set([-Math.cos(a) * q, z, Math.sin(a) * q], k * 3); rn.set([r(), r(), r()], k * 3); k++; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('rn', new THREE.BufferAttribute(rn, 3));
    const uni = { k: { value: 0 }, goal: { value: new THREE.Vector3(...balls[0].pos) }, gm: { value: new THREE.Matrix4() }, rad: { value: balls[0].r }, px: { value: 1 } };
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false,
      vertexShader: `attribute vec3 rn;uniform float k,rad,px;uniform vec3 goal;uniform mat4 gm;varying float a;void main(){vec3 s=(gm*vec4(position,1.)).xyz;float t=clamp((k*1.55-rn.x*.55),0.,1.);float e=t*t*(3.-2.*t);
        vec3 up=normalize(s)*(1.12+.35*rn.y);vec3 en=goal+normalize(up-goal+.0001)*rad*.8;vec3 side=normalize(cross(goal-s,vec3(.3,1.,.2)))*(rn.z-.5)*.5;vec3 c=mix(up,goal,.35)+side;
        vec3 q=mix(mix(s,c,e),mix(c,en,e),e);vec4 v=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*v;gl_PointSize=(1.5+4.5*rn.y)*px/ -v.z*(1.-.35*e);a=smoothstep(0.,.06,t)*(1.-smoothstep(.93,1.,t));}`,
      fragmentShader: `varying float a;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float hi=smoothstep(.35,.0,length(q-vec2(-.35,.35)*-1.*vec2(1.,-1.)*-1.));gl_FragColor=vec4(mix(vec3(.10,.42,.78),vec3(.55,.88,1.),1.-r)+hi*.6,a*(1.-r*.55));}` })); m.frustumCulled = false; scene.add(m); drops = { m, uni };
  }
  const shots = { earth: { focus: [0, 0, 0], dist: 5.4, az: 0, el: 0.12, dy: 60 }, ...(SC.shots || {}) };
  const dirOf = (lon, lat) => { const p = lat * Math.PI / 180, l = lon * Math.PI / 180; return new THREE.Vector3(Math.cos(p) * Math.sin(l), Math.sin(p), Math.cos(p) * Math.cos(l)); };
  // shots over a place: { "at":[lon,lat], "km": visible height in km, "tilt": degrees, "dy": px }. Flying from one to the next follows the
  // surface and pulls out on the way, the farther the higher.
  const near = q => { const f = place(q.at[0], q.at[1]).normalize(), dist = q.km / 6371 / (2 * Math.tan((q.fov || 28) * D / 2)); return { ...q, focus: [f.x, f.y, f.z], dist, az: Math.atan2(f.x, f.z) + (q.side || 0) * D, el: Math.asin(f.y) - (q.tilt || 0) * D }; };
  const resolved = () => Object.fromEntries(Object.entries(shots).map(([k, q]) => [k, q.at ? near(q) : q]));
  function geoShot(s) { const a = shots[s.a], b = shots[s.b]; if (!a || !b || !a.at || !b.at || s.k >= 1 || s.k <= 0) return null; const A = near(a), B = near(b), u = new THREE.Vector3(...A.focus), v = new THREE.Vector3(...B.focus), w = Math.acos(Math.max(-1, Math.min(1, u.dot(v)))), k = s.k; if (w < 0.02) return null;
    const f = u.multiplyScalar(Math.sin((1 - k) * w) / Math.sin(w)).add(v.multiplyScalar(Math.sin(k * w) / Math.sin(w))).normalize(), L = (x, y) => x + (y - x) * k, dist = Math.exp(L(Math.log(A.dist), Math.log(B.dist))) + Math.sin(Math.PI * k) * Math.min(3.2, w * 1.5);
    return { focus: [f.x, f.y, f.z], dist, az: Math.atan2(f.x, f.z) + L(a.side || 0, b.side || 0) * D, el: Math.asin(f.y) - L(a.tilt || 0, b.tilt || 0) * D, fov: L(a.fov || 28, b.fov || 28), dy: L(a.dy || 0, b.dy || 0), dx: 0 }; }
  const st = { delta: 0, flat: 0 }, m0 = Math.log(Math.tan(Math.PI / 4 + lat0 * D / 2));
  function place(lon, lat) { const la = (((lon - lon0 + 540) % 360) - 180) * D, ph = lat * D, a = la + st.delta, s = new THREE.Vector3(Math.cos(ph) * Math.sin(a), Math.sin(ph), Math.cos(ph) * Math.cos(a)), f = new THREE.Vector3(la, Math.log(Math.tan(Math.PI / 4 + ph / 2)) - m0, 1); return s.lerp(f, st.flat); }
  return {
    bloom: { strength: 0.22, radius: 0.55, threshold: 0.92 },
    update(t, { P, shotAt, aim, smooth, clamp, lerp, EASE }) {
      const lp = SC.loop ?? 0.8, home = 1 - EASE.inOut((t - TL.duration + lp) / lp);   // slow turn, back to the start for the loop
      const rot = -(lon0 + 90) * Math.PI / 180 + (P('spin', t, 0) + t * home * (SC.turn ?? 0.9)) * Math.PI / 180; globe.rotation.set(0.0, rot, 0); globe.updateMatrixWorld(); st.delta = (P('spin', t, 0) + t * home * (SC.turn ?? 0.9)) * D; st.flat = P('flat', t, 0); U.delta.value = st.delta; U.flatK.value = st.flat; air.visible = st.flat < 0.4;
      if (lands.length) { raster(lands.map(l => (l.to ? P('mv_' + l.id, t, 0) : 0))); lands.forEach((l, i) => { U.hlK.value[i] = P(l.id, t, 0); }); }
      const sa = P('sun', t, 38) * Math.PI / 180; U.sun.value.set(Math.sin(sa), P('sunel', t, 0.42), Math.cos(sa)).normalize();
      U.drain.value = P('drain', t, 0); U.ice.value = P('ice', t, 0); U.clouds.value = P('clouds', t, 1); U.nightA.value = P('night', t, 1); U.time.value = t; U.cs.value = t * home * 0.0012;
      const q = geoShot(P('shot', t, 'earth')) || shotAt(resolved(), t); aim(camera, q, t, q.sway ?? 1);
      if (SC.sun_follows) { const c = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 2), rt = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1); U.sun.value.copy(c).addScaledVector(rt, -0.75).addScaledVector(up, 0.65).normalize(); } stars.position.copy(camera.position);
      const alt = camera.position.length() - 1; U.lod.value = (SC.balls ? clamp(Math.log2(0.9 / Math.max(alt, 0.004)) * 0.9, 0, 6) * (SC.blur ?? 1) : 0);
      balls.forEach((b, i) => { const k = P('size' + (i + 1), t, 0), g = P('gather', t, 0); b.m.visible = k > 0.001; b.m.scale.setScalar(Math.max(1e-6, b.r * k)); b.m.position.set(b.pos[0], b.pos[1] + b.r * 0.06 * Math.sin(t * 1.3 + i * 2), b.pos[2]);
        b.uni.inv.value.setFromMatrix4(globe.matrixWorld).transpose(); b.uni.wob.value = 0.05 + (i === 0 ? 1.0 * smooth(g * 1.3) * (1 - smooth((g - 0.85) / 0.15)) : 0) + 0.9 * Math.max(0, 1 - k) * (k > 0 ? 1 : 0);
        if (i < 3) { const d = new THREE.Vector3(...b.pos), l = d.length(); U.sh.value[i].set(d.x / l, d.y / l, d.z / l, l - 1 < 0.5 ? b.r * k : 0); } });
      if (drops) { const g = P('gather', t, 0); drops.m.visible = g > 0.001 && g < 0.999; drops.uni.k.value = g; drops.uni.gm.value.copy(globe.matrixWorld); drops.uni.px.value = 1920 / 480; }
    },
    anchor(on) { const b = balls.find(q => q.id === on); if (b) return b.m.position.clone(); const i = lands.findIndex(l => l.id === on), p = i >= 0 ? where[i] : Array.isArray(on) ? on : null; return p ? place(p[0], p[1]) : new THREE.Vector3(); },
    span(on) { const b = balls.find(q => q.id === on), r = b ? b.m.scale.x : 1, c = b ? b.m.position : new THREE.Vector3(); const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(r); return [c.clone().sub(right), c.clone().add(right)]; },
  };
}
