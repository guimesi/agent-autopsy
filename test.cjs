'use strict';
const assert=require('node:assert/strict');
const init=require('./dist/sql-asm.js');
const e=require('./dist/engine.js');
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b);
async function outputs(){
 const SQL=await init();
 const cases=[];
 for(let c=0;c<3;c++){
  const env=e.create(SQL,c);
  const {results,repairs,impact}=env.all();
  assert.equal(results.length,32);
  assert.deepEqual(repairs,[[4,8],[2,8],[17,24]][c]);
  assert.equal(results.filter(s=>s.ok).length,[24,24,12][c]);
  eq(results[0].value,[32,40,300/7][c]);
  eq(results[0].target,[8,25,20][c]);
  eq(impact.reduce((a,b)=>a+b,0),results[0].error-results[31].error);
  for(const row of results){
   assert.deepEqual(env.run(row.mask),row);
   assert.equal(row.steps.length,5);
   if(c===0)eq(row.value,(row.mask&12)?8:32);
   if(c===1)eq(row.value,(row.mask&10)?25:40);
   if(c===2)eq(row.value,(row.mask&9)?((row.mask&16)?20:25):((row.mask&16)?30:300/7));
   assert.equal(row.ok,repairs.some(m=>(row.mask&m)===m));
  }
  assert.throws(()=>env.run(32),RangeError);
  assert.throws(()=>env.run(-1),RangeError);
  assert.throws(()=>env.run(1.5),RangeError);
  cases.push({seed:e.seed(c),results,repairs,impact});
  if(!process.argv.includes('--json'))console.log('case',c+1,'OK | minimal masks',repairs,'| credit (pp)',impact.map(x=>x.toFixed(4)));
  env.close();
 }
 if(process.argv.includes('--json'))process.stdout.write(JSON.stringify(cases));
}
outputs().catch(err=>{console.error(err);process.exitCode=1});