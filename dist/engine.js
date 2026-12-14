/* Five deterministic agents. Each receives the previous message, not the evaluation target. */
(function(scope){
'use strict';
const agents=['plan','analyst','sql','review','writer'];
const bit=(mask,i)=>!!(mask&(1<<i));
const ratio=(a,b)=>b?100*a/b:0;
const EPS=1e-8;
const orders=[
 [101,1,'paid',18000],[102,1,'paid',26000],[103,1,'paid',12000],
 [104,1,'paid',22000],[105,1,'paid',22000],[106,1,'void',8000],
 [201,2,'paid',18000],[202,2,'paid',21000],[203,2,'paid',19000],
 [204,2,'paid',26000],[205,2,'paid',24000],[206,2,'void',12000]
];
const events=orders.map(([id,q,status],i)=>[i+1,id,status==='paid'?'capture':'cancel']);
events.push([13,205,'capture']);
const sessions=Array.from({length:25},(_,i)=>[301+i,2,+(i>=20)]);
const purchases=[301,304,308,311,320,321,322,323,324,325,325].map((id,i)=>[401+i,id]);
const ledger=[[4,'A',16000,14000],[4,'B',14000,12000],[5,'A',12000,10000],
 [5,'B',18000,16000],[6,'A',25000,17000],[6,'B',15000,11000]];
const tables=[
 {orders:[['id','quarter','status','amount'],orders],events:[['id','order_id','kind'],events]},
 {sessions:[['id','quarter','is_bot'],sessions],purchases:[['id','session_id'],purchases]},
 {ledger:[['month','store','revenue','cost'],ledger]}
];
function seed(c){
 return Object.entries(tables[c]).map(([name,[fields,rows]])=>{
  const schema=fields.map((f,i)=>f+' '+(typeof rows[0][i]==='string'?'TEXT':'INTEGER')+' NOT NULL');
  return 'CREATE TABLE '+name+' ('+schema.join(', ')+');\nINSERT INTO '+name+' VALUES\n'+
    rows.map(row=>'('+row.map(v=>typeof v==='string'?"'"+v+"'":v).join(', ')+')').join(',\n')+';'
 }).join('\n');
}
function goal(c){
 // Independent evaluator: no access from the SQL, review or reporting policies.
 if(c===0){
  const revenue=q=>orders.filter(r=>r[1]===q&&r[2]==='paid').reduce((n,r)=>n+r[3],0);
  return ratio(revenue(2)-revenue(1),revenue(1));
 }
 if(c===1){
  const people=sessions.filter(r=>!r[2]);
  const bought=new Set(purchases.map(r=>r[1]));
  return ratio(people.filter(r=>bought.has(r[0])).length,people.length);
 }
 const sums=ledger.reduce(([x,y],r)=>[x+r[2],y+r[3]],[0,0]);
 return ratio(sums[0]-sums[1],sums[0]);
}
function plan(c,patch){
 const periods=c===0?[1,2]:c===1?[2]:patch?[4,5,6]:[6];
 return {metric:['revenue_growth','conversion','gross_margin'][c],periods,tool:patch?'calendar.contract':'calendar.infer'};
}
function analyze(c,task,patch){
 const where=c===0?(patch?"o.status IN ('paid')":"o.status = 'paid'"):c===1?(patch?'s.is_bot = 0':'1 = 1'):(patch?'l.revenue IS NOT NULL':'1 = 1');
 return {periods:task.periods,scope:c===0?'paid':c===1?(patch?'human':'all'):'stores',where,tool:patch?'schema.validate':'schema.infer'};
}
function compile(c,source,patch){
 const where=source.where,periods=source.periods.join(', ');
 if(c===0){
  const from=patch?'FROM orders AS o':"FROM orders AS o\nJOIN events AS e ON e.order_id = o.id";
  const capture=patch?"EXISTS (\n    SELECT 1 FROM events AS e\n    WHERE e.order_id = o.id\n      AND e.kind = 'capture'\n  )":"e.kind = 'capture'";
  return ['SELECT o.quarter, SUM(o.amount) AS revenue',from,'WHERE '+where,'  AND o.quarter IN ('+periods+')','  AND '+capture,'GROUP BY o.quarter ORDER BY o.quarter;'].join('\n');
 }
 if(c===1){
  const select=patch?'SELECT SUM(EXISTS (\n  SELECT 1 FROM purchases AS p\n  WHERE p.session_id = s.id\n)) AS conversions, COUNT(*) AS visits\nFROM sessions AS s':
   'SELECT COUNT(DISTINCT p.session_id) AS conversions,\n       COUNT(DISTINCT s.id) AS visits\nFROM sessions AS s\nLEFT JOIN purchases AS p ON s.id = p.session_id';
  return select+'\nWHERE '+where+'\n  AND s.quarter IN ('+periods+');';
 }
 const body='FROM ledger AS l\nWHERE '+where+'\n  AND l.month IN ('+periods+')';
 return patch?'SELECT SUM(sales) AS revenue, SUM(cogs) AS cost\nFROM (\n  SELECT l.month, SUM(l.revenue) AS sales,\n         SUM(l.cost) AS cogs\n  '+body.replaceAll('\n','\n  ')+'\n  GROUP BY l.month\n);':'SELECT SUM(l.revenue) AS revenue,\n       SUM(l.cost) AS cost\n'+body+';';
}
const auditQueries=[
 "SELECT quarter, SUM(amount) AS revenue\nFROM orders\nWHERE status = 'paid' AND quarter IN (1, 2)\nGROUP BY quarter ORDER BY quarter;",
 "SELECT SUM(id IN (SELECT session_id FROM purchases))\n       AS conversions, COUNT(*) AS visits\nFROM sessions WHERE is_bot = 0 AND quarter = 2;",
 "SELECT SUM(revenue) AS revenue, SUM(cost) AS cost\nFROM ledger WHERE month BETWEEN 4 AND 6;"
];
function execute(db,c,query){
 const r=db.exec(query)[0];
 if(!r||!r.values.length)throw Error('No rows returned');
 const pair=c===0?r.values.map(row=>row[1]):r.values[0];
 if(pair.length!==2||pair.some(v=>!Number.isFinite(v)))throw Error('Invalid aggregate');
 return {tool:'sqlite.query',query,pair,columns:r.columns,rows:r.values};
}
function review(c,db,actual,patch){
 if(!patch){
  if(actual.pair.some(x=>x<0))throw Error('Negative amount');
  return {tool:'check.format',changed:false,pair:actual.pair};
 }
 // Rebuild from the data contract, never from the evaluation target.
 const audit=execute(db,c,auditQueries[c]);
 return {tool:'check.reconcile',changed:audit.pair.some((v,i)=>v!==actual.pair[i]),pair:audit.pair,audit};
}
function write(c,r,patch){
 const [a,b]=r.pair;
 const num=c===0?b-a:c===1?a:a-b;
 const den=c===0?a:c===1?b:patch?a:b;
 const value=patch?ratio(num,den):num/den*100;
 return {tool:patch?'report.contract':'report.template',num,den,value};
}
function create(SQL,c){
 if(!Number.isInteger(c)||!tables[c])throw RangeError('Unknown case');
 const db=new SQL.Database();db.run(seed(c));
 const target=goal(c);
 function run(mask=0){
  if(!Number.isInteger(mask)||mask<0||mask>=32)throw RangeError('Unknown intervention');
  const task=plan(c,bit(mask,0));
  const source=analyze(c,task,bit(mask,1));
  const query=execute(db,c,compile(c,source,bit(mask,2)));
  const check=review(c,db,query,bit(mask,3));
  const report=write(c,check,bit(mask,4));
  const error=Math.abs(report.value-target);
  return {c,mask,target,value:report.value,error,ok:error<EPS,steps:[task,source,query,check,report]};
 }
 return {run,all:()=>experiment(run),close:()=>db.close()};
}
function experiment(run){
 const results=Array.from({length:32},(_,mask)=>run(mask));
 const repairs=results.filter(r=>r.ok&&!results.some(p=>p.ok&&p.mask!==r.mask&&(p.mask&r.mask)===p.mask));
 const impact=agents.map((_,i)=>{
  let value=0;
  for(const r of results){
   if(bit(r.mask,i))continue;
   const size=agents.filter((v,j)=>bit(r.mask,j)).length;
   const weight=1/(5*[1,4,6,4,1][size]);
   value+=weight*(r.error-results[r.mask|(1<<i)].error);
  }
  return Math.abs(value)<EPS?0:value;
 });
 return {results,repairs:repairs.map(r=>r.mask),impact};
}
const api={create,seed,agents,bit,tables,goal,auditQueries};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else scope.Autopsy=api;
})(globalThis);
