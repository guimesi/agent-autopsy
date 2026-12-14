(async function(){
'use strict';
const $=id=>document.getElementById(id);
const {icon,bot}=Art, {bit,agents,tables}=Autopsy;
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const url=new URL(location.href);
let en=url.searchParams.get('lang')==='en', c=Number(url.searchParams.get('case'))-1;
if(![0,1,2].includes(c))c=0;
let db,SQL,w,t,mode='investigate',mask=0,selected=2,pane='decision',dataTab=0,run,exp,previous=null,records=[],listFilter='all';
const routes=['investigate','experiments','project'];
const dialog=$('dialog');
function sync(){
 const u=new URL(location.href);
 u.searchParams.set('lang',en?'en':'pt');u.searchParams.set('case',c+1);
 try{history.replaceState(null,'',u.href)}catch{}
}
function setup(){
 db?.close();db=Autopsy.create(SQL,c);
 exp=db.all();mask=0;run=exp.results[0];previous=null;records=[run];selected=2;dataTab=0;pane='decision';listFilter='all';
}
function translate(){
 w=copyFor(en,c);t=w.t;
 document.documentElement.lang=en?'en':'pt-BR';
 $('nav').innerHTML=routes.map((v,i)=>'<a href="#'+v+'" '+(mode===v?'aria-current="page"':'')+'>'+t(['Investigação','Experimentos','O projeto'],['Investigation','Experiments','Project'])[i]+'</a>').join('');
 document.querySelectorAll('[data-lang]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.lang===(en?'en':'pt')));
 $('code').innerHTML=icon('code')+t('Código','Code');$('code').setAttribute('aria-label',t('Baixar código e testes','Download code and tests'));
 $('foot').textContent=t('Simulação determinística · Dados sintéticos','Deterministic simulation · Synthetic data');
 $('close').innerHTML=icon('close');$('close').setAttribute('aria-label',t('Fechar','Close'));
}
function dropdown(){
 return '<div class="choose">'+icon('folder')+'<select id="cases" aria-label="'+t('Escolher caso','Choose case')+'">'+w.titles.map((name,i)=>'<option value="'+i+'" '+(i===c?'selected':'')+'>'+t('Caso ','Case ')+'0'+(i+1)+' · '+name+'</option>').join('')+'</select>'+icon('chev')+'</div>';
}
function heading(title,subtitle){
 return '<div class="intro"><div><h1>'+title+'</h1><p>'+subtitle+'</p></div>'+dropdown()+'</div>';
}
function flow(){
 const signals=w.signals(run);
 const nodes=signals.map((out,i)=>{
  const applied=bit(mask,i);
  const title=w.roles[i]+', '+out+(applied?t(', com intervenção',', with intervention'):'');
  return (i?'<div class="wire" aria-hidden="true"><span></span></div>':'')+'<button class="node '+(i===selected?'selected ':'')+(applied?'patched ':'')+(i===4?(run.ok?'valid':'invalid'):'')+'" data-agent="'+i+'" aria-pressed="'+(selected===i)+'" aria-label="'+title+'">'+
    (applied?'<span class="flag">'+icon('check')+'</span>':'')+bot(i)+'<strong>'+w.roles[i]+'</strong><b>'+w.short[i]+'</b><small>'+out+'</small></button>';
 }).join('');
 return '<section class="panel flow"><div class="panelhead"><h2>'+icon('graph')+t('Fluxo de execução','Execution trace')+'</h2><div class="headtools"><button data-action="history" class="link" title="'+t('Histórico','History')+'">'+icon('history')+t('Histórico','History')+' <span>'+records.length+'</span></button><button data-action="reset" class="link" title="'+t('Reiniciar','Reset')+'">'+icon('reset')+t('Reiniciar','Reset')+'</button></div></div><div class="field"><div class="nodes">'+nodes+'</div></div></section>';
}
function labelsFor(m){
 return w.roles.filter((_,i)=>bit(m,i)).join(' + ')||t('Original','Original');
}
function colorize(s){
 return esc(s).replace(/\b(SELECT|SUM|FROM|WHERE|GROUP|BY|ORDER|AS|JOIN|COUNT|DISTINCT|EXISTS|LEFT|ON|AND|IN|IS|NOT|NULL|BETWEEN)\b|'[^'\n]*'/g,v=>'<b class="'+(v.startsWith("'")?'literal':'keyword')+'">'+v+'</b>');
}
function table(cols,rows,compact=false){
 const h=cols.map(name=>'<th scope="col">'+esc(name)+'</th>').join('');
 const data=rows.map(row=>'<tr>'+row.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('');
 return '<div class="tablewrap '+(compact?'compact':'')+'" tabindex="0"><table><thead><tr>'+h+'</tr></thead><tbody>'+data+'</tbody></table></div>';
}
function tabBody(){
 const d=w.decision(run,selected), r=run.steps[2], audit=run.steps[3].audit;
 if(pane==='decision')return '<div class="decision"><p>'+d.line+'</p><div class="snippet"><code>'+colorize(d.proof)+'</code></div></div>';
 if(pane==='io'){
  const fields=[t('Ferramenta','Tool'),t('Entrada','Input'),t('Saída','Output'),t('Saída original','Original output')];
  return '<dl>'+[d.tool,d.input,d.output,w.decision(exp.results[0],selected).output].map((val,j)=>'<div><dt>'+fields[j]+'</dt><dd>'+esc(val)+'</dd></div>').join('')+'</dl>';
 }
 if(pane==='sql'){
  const view=q=>'<pre tabindex="0"><code>'+colorize(q.query)+'</code></pre>'+table(q.columns,q.rows,true);
  return '<p class="subline">'+t('Consulta executada pelo agente SQL','Query run by the SQL developer')+'</p>'+view(r)+(audit?'<p class="subline">'+t('Conferência do revisor','Reviewer reconciliation')+'</p>'+view(audit):'');
 }
 const names=Object.keys(tables[c]),[cols,rows]=tables[c][names[dataTab]];
 return '<p class="subline">'+w.contract+'</p><div class="tabs data">'+names.map((name,i)=>'<button data-table="'+i+'" aria-pressed="'+(i===dataTab)+'">'+name+' ('+tables[c][name][1].length+')</button>').join('')+'</div>'+table(cols,rows);
}
function inspector(){
 const present=bit(mask,selected);
 const tabs=['decision','sql','data','io'].map((id,i)=>'<button data-pane="'+id+'" aria-pressed="'+(id===pane)+'">'+t(['Decisão','SQL','Dados','Entrada e saída'],['Decision','SQL','Data','Input & output'])[i]+'</button>').join('');
 return '<section class="panel inspect" id="inspector"><div class="panelhead"><h2>'+icon(['graph','tune','code','search','file'][selected])+w.roles[selected]+'</h2><span class="tool">'+run.steps[selected].tool+'</span></div>'+
 '<div class="tabs">'+tabs+'</div><div class="body">'+tabBody()+'</div>'+
 '<div class="actionbox"><div><h3>'+(present?t('Intervenção ativa','Active intervention'):t('Intervenção proposta','Proposed intervention'))+'</h3><p>'+w.fix[selected]+'</p></div><button class="'+(present?'secondary':'primary')+'" data-action="apply">'+icon(present?'reset':'play')+(present?t('Desfazer','Undo'):t('Reexecutar','Run again'))+'</button></div></section>';
}
function result(){
 const max=Math.max(exp.results[0].value,run.value,run.target)*1.12;
 const bar=(name,n,color)=>'<div class="bar '+color+'"><div><span>'+name+'</span><strong>'+w.metric(n)+'</strong></div><div class="track"><span style="width:'+Math.min(100,n/max*100)+'%"></span></div></div>';
 const delta=previous?previous.error-run.error:0;
 let msg='';
 if(previous){
  msg='<div class="feedback '+(delta>1e-8?'better':'')+'"><b>'+w.metric(previous.value)+' → '+w.metric(run.value)+'</b> '+(Math.abs(delta)<1e-8?t('O erro não mudou.','The error stayed the same.'):delta>0?t('O erro caiu ','Error decreased by ')+w.pp(delta)+(en?'.':''):t('O erro aumentou ','Error increased by ')+w.pp(-delta)+(en?'.':''))+'</div>';
 }else{
  msg='<p class="hint">'+t('Selecione um agente e reexecute o fluxo para testar sua hipótese.','Select an agent and run the workflow again to test your hypothesis.')+'</p>';
 }
 return '<section class="panel output" aria-live="polite"><div class="panelhead"><h2>'+icon('chart')+t('Resultado','Outcome')+'</h2><span class="badge '+(run.ok?'green':'red')+'">'+icon(run.ok?'check':'alert')+(run.ok?t('Correto','Correct'):t('Divergente','Mismatch'))+'</span></div>'+
 '<div class="bars">'+bar(t('Relatório','Report'),run.value,run.ok?'teal':'coral')+bar(t('Referência','Reference'),run.target,'teal')+'</div>'+
 '<div class="diff"><span>'+t('Erro absoluto','Absolute error')+'</span><strong>'+w.pp(run.error)+'</strong></div>'+msg+
 '<div class="outfoot"><button data-action="diagnose" class="textbtn">'+icon('search')+t('Ver diagnóstico','View diagnosis')+'</button><a href="#experiments" class="textbtn">'+icon('flask')+t('Comparar correções','Compare fixes')+'</a></div></section>';
}
function investigate(){
 const top=heading(t('Onde surgiu o erro?','Where did it go wrong?'),w.brief.replace(/(\d+(?:[.,]\d+)?%)/g,'<strong>$1</strong>'));
 return top+flow()+'<div class="columns">'+inspector()+result()+'</div>';
}
function groupRow(r,h=false,at=0){
 return '<tr><td><button class="textbtn" data-replay="'+r.mask+'">'+(h?'#'+at+' · ':'')+labelsFor(r.mask)+'</button></td><td>'+w.metric(r.value)+'</td><td>'+w.pp(r.error)+'</td><td>'+(r.ok?icon('check')+t('Correto','Correct'):t('Divergente','Mismatch'))+'</td></tr>';
}
function combinations(list,h=false){
 return '<div class="tablewrap batch" tabindex="0"><table><thead><tr><th scope="col">'+t('Intervenções','Interventions')+'</th><th scope="col">'+t('Relatório','Report')+'</th><th scope="col">'+t('Erro','Error')+'</th><th scope="col">'+t('Status','Status')+'</th></tr></thead><tbody>'+list.map((r,i)=>groupRow(r,h,list.length-i)).join('')+'</tbody></table></div>';
}
function experiments(){
 const chart=exp.impact.map((n,i)=>'<div class="impact">'+bot(i)+'<span>'+w.roles[i]+'</span><div class="track"><span style="width:'+Math.max(0,n/exp.results[0].error*100)+'%"></span></div><b>'+w.pp(n)+'</b></div>').join('');
 const fixes=exp.repairs.map(m=>'<button class="repair" data-replay="'+m+'"><div>'+agents.map((a,i)=>bit(m,i)?bot(i):'').join('')+'</div><span>'+labelsFor(m)+'</span><b>'+w.metric(exp.results[m].value)+'</b>'+icon('play')+'</button>').join('');
 const filtered=exp.results.filter(r=>listFilter==='all'||(listFilter==='ok'?r.ok:!r.ok));
 return heading(t('Quais correções funcionam?','Which fixes work?'),t('Os cinco agentes têm duas políticas cada. O navegador executa todas as 32 combinações.','Each of the five agents has two policies. Your browser runs all 32 combinations.'))+
 '<div class="columns lab"><section class="panel"><h2>'+icon('chart')+t('Contribuição por intervenção','Contribution by intervention')+'</h2><p>'+t('Redução média do erro ao ativar cada correção em todas as ordens possíveis.','Average error reduction when each fix is enabled across all possible orders.')+'</p>'+chart+'<div class="sum">'+t('Redução total do erro','Total error reduction')+'<b>'+w.pp(exp.impact.reduce((a,b)=>a+b,0))+'</b></div></section>'+
 '<section class="panel"><h2>'+icon('bolt')+t('Correções mínimas','Minimal repairs')+'</h2><p>'+t('Cada opção resolve o caso. Remover qualquer uma das suas intervenções faz o erro voltar. Selecione para reproduzir.','Each option fixes the case. Removing any intervention in it brings the error back. Select one to replay it.')+'</p>'+fixes+'<p class="note">'+t('Uma revisão pode interceptar a falha antes da publicação. O valor de Shapley mede o efeito da correção, sem atribuir culpa.','A review can catch a failure before publication. The Shapley value measures the impact of a fix without assigning blame.')+'</p></section></div>'+
 '<section class="panel batchpanel"><div class="panelhead"><h2>'+icon('grid')+t('Todas as execuções','All runs')+'</h2><div class="filters">'+['all','ok','fail'].map((v,i)=>'<button data-group="'+v+'" aria-pressed="'+(listFilter===v)+'">'+t(['Todas','Corretas','Com erro'],['All','Correct','Errors'])[i]+' · '+[32,exp.results.filter(x=>x.ok).length,exp.results.filter(x=>!x.ok).length][i]+'</button>').join('')+'</div></div><p>'+t('Escolha uma combinação para abri-la na investigação.','Pick a combination to open it in the investigation.')+'</p>'+combinations(filtered)+'</section>';
}
function openModal(kind){
 if(kind==='history'){
  $('modal').innerHTML='<h2 id="modalTitle">'+t('Histórico do caso','Case history')+'</h2><p>'+t('Selecione uma execução para restaurar suas intervenções.','Select a run to restore its interventions.')+'</p>'+combinations([...records].reverse(),true);
 }else{
  $('modal').innerHTML='<h2 id="modalTitle">'+t('Diagnóstico','Diagnosis')+'</h2><h3>'+w.original.map(i=>w.roles[i]).join(' + ')+'</h3><p>'+w.root+'</p><h3>'+t('Papel do revisor','Role of the reviewer')+'</h3><p>'+w.prevention+'</p><h3>'+t('Regra de cálculo','Metric definition')+'</h3><p>'+w.contract+'</p><button class="primary" data-replay="'+exp.repairs[0]+'">'+icon('play')+t('Corrigir na origem','Fix at the source')+'</button>';
 }
 dialog.showModal();dialog.scrollTop=0;
}
function render(focus){
 translate();
 $('page').innerHTML=mode==='investigate'?investigate():mode==='experiments'?experiments():study(w,icon,bot,exp);
 if(focus)document.querySelector(focus)?.focus({preventScroll:true});
}
function announce(){
 $('status').textContent=t('Execução ','Run ')+records.length+'. '+labelsFor(mask)+'. '+t('Relatório ','Report ')+w.metric(run.value)+'. '+t('Erro ','Error ')+w.pp(run.error);
}
function simulate(next,focus=null){
 previous=run;
 run=db.run(next);mask=next;records.push(run);
 render(focus);announce();
 const mobile=matchMedia('(max-width:760px)').matches;
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  document.querySelectorAll('.node').forEach((el,i)=>{if(i>=selected)el.animate([{transform:'translateY(0)'},{transform:'translateY(-4px)'},{transform:'translateY(0)'}],{duration:260,delay:(i-selected)*70})});
 }
 if(mobile&&focus)document.querySelector('.output').scrollIntoView({block:'nearest'});
}
function route(){
 if(dialog.open)dialog.close();
 mode=location.hash.slice(1);if(!routes.includes(mode))mode='investigate';
 render();window.scrollTo(0,0);
}
document.addEventListener('click',event=>{
 if(!db)return;
 const b=event.target.closest('button');
 if(!b)return;
 const d=b.dataset;
 if(d.lang){
  en=d.lang==='en';sync();render('[data-lang="'+d.lang+'"]');
 }else if(d.agent!==undefined){
  selected=+d.agent;pane='decision';render('[data-agent="'+selected+'"]');
 }else if(d.pane!==undefined){
  pane=d.pane;render('[data-pane="'+pane+'"]');
 }else if(d.table!==undefined){
  dataTab=+d.table;render('[data-table="'+dataTab+'"]');
 }else if(d.action==='reset'){
  setup();render('[data-action="reset"]');announce();
 }else if(d.action==='history'||d.action==='diagnose'){
  openModal(d.action);
 }else if(d.action==='apply'){
  simulate(mask^(1<<selected),'[data-action="apply"]');
 }else if(d.group){
  listFilter=d.group;render('[data-group="'+listFilter+'"]');
 }else if(d.replay!==undefined){
  dialog.close();const next=+d.replay;
  selected=next?agents.findIndex((a,i)=>bit(next,i)):2;pane='decision';dataTab=0;
  mode='investigate';
  if(location.hash!=='#investigate')location.hash='investigate';
  simulate(next);window.scrollTo(0,0);
 }else if(b.id==='close')dialog.close();
});
document.addEventListener('change',e=>{
 if(e.target.id==='cases'){c=+e.target.value;sync();setup();render('#cases');announce()}
});
dialog.addEventListener('click',e=>{
 if(e.target!==dialog)return;
 const rect=dialog.getBoundingClientRect();
 if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dialog.close();
});
try{
 SQL=await initSqlJs();setup();route();window.addEventListener('hashchange',route);
}catch(e){
 $('page').innerHTML='<p class="loading">'+(en?'Could not open SQLite. Reload to retry.':'Não foi possível iniciar o SQLite. Recarregue a página para tentar de novo.')+'</p>';
 console.error(e);
}
})();