// Where does he stand still for more than 1.2 s? (body motion from the plan, no rendering; holds with a timer are fine, everything else should move)  node idlecheck.js SCRIPT
const fs=require('fs'),K=__dirname+'/';const {makeReel}=require(K+'figure3d.js');
const f=process.argv[2],SC=JSON.parse(fs.readFileSync(f)),tl=JSON.parse(fs.readFileSync(K+'out/'+SC.name+'.timeline.json')),r=makeReel(f,K+'out/'+SC.name+'.timeline.json'),pl=r.plan();
const P=F=>{const j=F.bodies[0].j;return [j.pel.o,j.head.o,j.A.near.wr,j.A.far.wr,j.L.near.ankle,j.L.far.ankle,j.L.near.knee,j.L.far.knee]};let s=null;const say=t=>Object.entries(tl.cues||{}).filter(([k,v])=>v<=t).sort((a,b)=>b[1]-a[1])[0];
pl.frames.forEach((F,i)=>{if(i<6)return;const a=P(pl.frames[i-6]),b=P(F),m=Math.max(...a.map((q,k)=>Math.hypot(q[0]-b[k][0],q[1]-b[k][1],q[2]-b[k][2])));if(m<2.2){if(s==null)s=i-6}else{if(s!=null&&i-s>36)console.log((s/30).toFixed(1)+'–'+(i/30).toFixed(1)+' s still, after cue',(say(s/30)||['start'])[0]);s=null}});
