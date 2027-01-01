// Motion and pose warnings of a script without rendering (seconds instead of 20 minutes; the voice must be recorded):  node plancheck.js SCRIPT [moves,moves …]   extra arguments try other dance orders
const path=require('path'),fs=require('fs'),K=__dirname+'/';const {makeReel}=require(K+'figure3d.js'),L=require(K+'lib');
const f=process.argv[2],SC=JSON.parse(fs.readFileSync(f)),n=SC.name;const tries=process.argv.slice(3);
const run=s=>{const r=makeReel(s,K+'out/'+n+'.timeline.json');return r.plan().warnings};
if(!tries.length)console.log(n,run(f));else for(const t of tries){const b=SC.beats.find(q=>q.show.dance);b.show.dance.moves=t.split(',');const o=require('os').tmpdir()+'/plancheck.json';fs.writeFileSync(o,JSON.stringify(SC));console.log(t,run(o));}
