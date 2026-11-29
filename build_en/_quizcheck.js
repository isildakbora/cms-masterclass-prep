const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');
const data=src.split('// ---------- state')[0].replace('(function(){','');
const f=new Function(data+';return {MODULES,SM,QUIZ};');const {MODULES,QUIZ}=f();
let total=0,bad=[];const pos={};
for(const [k,qs] of Object.entries(QUIZ)){for(const [i,q] of qs.entries()){total++;
 const n=q.o.length; if(!(Number.isInteger(q.a)&&q.a>=0&&q.a<n)) bad.push(k+i+' bad a');
 if(n<3) bad.push(k+i+' few opts'); for(const o of q.o){ if(o.length!==2||!o[0]||!o[1]) bad.push(k+i+' missing why'); }
 const correctWhy=q.o.filter(o=>/^Correct/.test(o[1])).length; const aCor=/^Correct/.test(q.o[q.a][1]);
 if(correctWhy!==1||!aCor) bad.push(k+i+' Correct-marker mismatch');
 pos[q.a]=(pos[q.a]||0)+1;}
 console.log(k,qs.length);}
for(const m of MODULES) if(!QUIZ[m.id]) bad.push('no quiz '+m.id);
console.log('total',total,'answer position dist',pos,'problems',bad);
