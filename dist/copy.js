(function(){
window.copyFor=function(en,c){
 const t=(a,b)=>en?b:a;
 const fmt=(x,d=2)=>x.toLocaleString(t('pt-BR','en-US'),{maximumFractionDigits:d});
 const metric=n=>(n>0&&c===0?'+':'')+fmt(n)+'%';
 const money=n=>'R$ '+fmt(n);
 const cash=n=>'R$ '+fmt(n/1000)+t(' mil','k');
 const pp=n=>fmt(n)+' '+t('p.p.','pp');
 const titles=t(['Receita trimestral','Taxa de conversão','Margem bruta'],['Quarterly revenue','Conversion rate','Gross margin']);
 const roles=t(['Planejador','Analista','Agente SQL','Revisor','Redator'],['Planner','Data analyst','SQL developer','Reviewer','Report writer']);
 const short=t(['Plano','Análise','SQL','Revisão','Texto'],['Plan','Data','SQL','Review','Write']);
 const brief=t([
  'O relatório original aponta alta de 32% na receita, mas o crescimento real foi de 8%.',
  'O relatório original indica conversão de 40%, mas apenas 25% das sessões humanas geraram compras.',
  'A margem bruta do trimestre é de 20%. O relatório original diz 42,86%.'
 ],[
  'The original report shows 32% revenue growth, but revenue grew by 8%.',
  'The original report claims 40% conversion, but only 25% of human sessions led to purchases.',
  'Quarterly gross margin is 20%. The original report says 42.86%.'
 ])[c];
 const contract=t([
  'Compare o total de pedidos pagos no segundo trimestre com o primeiro. Cada pedido entra uma vez.',
  'Calcule a proporção de sessões humanas com pelo menos uma compra no segundo trimestre.',
  'Calcule a margem bruta de abril a junho. Divida a receita menos o custo pela receita.'
 ],[
  'Compare paid order revenue in the second quarter with the first. Count each order once.',
  'Calculate the share of human sessions with at least one purchase in the second quarter.',
  'Calculate gross margin from April through June. Divide revenue minus cost by revenue.'
 ])[c];
 const fix=t([
  ['Fixar os dois trimestres no calendário.','Validar o status de pedido pago.','Contar cada pedido pago uma única vez.','Conferir os totais diretamente nos pedidos.','Recalcular a variação a partir dos totais recebidos.'],
  ['Fixar o segundo trimestre no calendário.','Excluir sessões de robôs da população.','Contar sessões por existência de compra.','Recontar as sessões humanas na fonte.','Dividir as conversões pelo total de sessões recebido.'],
  ['Incluir todos os meses do trimestre.','Verificar a presença da receita por loja.','Agregar por mês antes de calcular os totais.','Conferir os totais nos três meses do trimestre.','Dividir o lucro bruto pela receita.']
 ],[
  ['Lock both quarters in the calendar.','Validate paid order status.','Count each paid order only once.','Reconcile totals against the orders table.','Recalculate growth from the supplied totals.'],
  ['Lock the second quarter in the calendar.','Exclude bot sessions from the population.','Count sessions using purchase existence.','Recount human sessions at the source.','Divide conversions by the supplied session count.'],
  ['Include all three months in the quarter.','Check for missing sales per store.','Aggregate by month before summing.','Reconcile totals across the entire quarter.','Divide gross profit by revenue.']
 ])[c];
 const root=t([
  'O pedido 205 vale R$ 24 mil e tem dois eventos de pagamento. O JOIN criou uma linha para cada evento. A receita do segundo trimestre passou de R$ 108 mil para R$ 132 mil. A duplicação explica os 24 pontos percentuais de erro.',
  'O analista incluiu cinco sessões de robôs. Todas fizeram compras. O agente SQL contou corretamente as sessões que recebeu, mas a proporção mudou de 5 em 20 para 10 em 25.',
  'O planejador selecionou só junho. O redator dividiu o lucro pelo custo e calculou o markup. Mesmo com o trimestre completo, essa fórmula produz 25%. Mesmo com a fórmula correta, junho sozinho produz 30%.'
 ],[
  'Order 205 is worth R$ 24,000 and has two payment events. The JOIN produced one row per event. Second-quarter revenue rose from R$ 108,000 to R$ 132,000. The duplicate accounts for the entire 24-point error.',
  'The analyst included five bot sessions. Every bot made a purchase. The SQL developer correctly counted the supplied sessions, but the ratio changed from 5 in 20 to 10 in 25.',
  'The planner selected June alone. The writer divided profit by cost and calculated markup. Even with the full quarter, this formula gives 25%. Even with the right formula, June alone yields 30%.'
 ])[c];
 const prevention=c===2?t('A revisão pode recuperar os meses ausentes. O redator ainda precisa usar a fórmula de margem, pois escreve depois da revisão.','The reviewer can restore missing months. The writer still needs the margin formula because it runs after review.'):t('Uma revisão independente também corrige o total antes da publicação. Essa intervenção evita que o erro chegue ao relatório, mas a decisão original continua no fluxo.','An independent review can also correct the total before publication. This prevents the error from reaching the report while leaving the original decision in place.');
 const original=c===0?[2]:c===1?[1]:[0,4];
 const rateFields=t([['1º trimestre','2º trimestre'],['Com compra','Sessões'],['Receita','Custo']],[['Q1','Q2'],['Converted','Sessions'],['Revenue','Cost']])[c];
 const pair=a=>a.map((x,i)=>rateFields[i]+' · '+(c===1?fmt(x):money(x))).join('   /   ');
 function signals(r){
  const [p,a,x,v,w]=r.steps;
  const plan=c===0?t('T2 vs. T1','Q2 vs. Q1'):c===1?t('2º trimestre','Q2'):p.periods.length===1?t('Junho','June'):t('Abril a junho','April to June');
  const cohort=c===0?t('Pedidos pagos','Paid orders'):c===1?(a.scope==='all'?t('Todas as sessões','All sessions'):t('Só humanos','Humans only')):t('Todas as lojas','All stores');
  return [plan,cohort,c===0?cash(x.pair[1]):c===1?x.pair.join(' / '):cash(x.pair[0]),v.changed?t('Corrigido','Corrected'):t('Aprovado','Approved'),metric(w.value)];
 }
 function decision(r,i){
  const [p,a,x,v,w]=r.steps, fixed=Autopsy.bit(r.mask,i);
  const summaries=signals(r);
  const lines=[
   t('O planejador escolheu o período da análise a partir do pedido original.','The planner selected the reporting window from the original request.'),
   [t('O analista filtrou os pedidos pagos e manteve o valor total de cada venda.','The analyst selected paid orders and kept the full amount of each sale.'),
   a.scope==='all'?t('O analista enviou todas as sessões do trimestre para o cálculo.','The analyst submitted all sessions from the quarter.'):t('O analista selecionou somente sessões humanas.','The analyst selected only human sessions.'),
   t('O analista escolheu as colunas de receita e custo de todas as lojas.','The analyst selected revenue and cost for every store.')][c],
   [fixed?t('A consulta verifica se há um pagamento para cada pedido antes de somar os valores.','The query checks for a payment before adding each order amount.'):t('A consulta cruza pedidos e eventos de pagamento antes de somar a receita.','The query joins orders to payment events before adding up revenue.'),
   t('A consulta conta cada sessão uma vez, mesmo quando há duas compras.','The query counts each session once, even with two purchases.'),
   t('A consulta soma a receita e o custo dos meses selecionados pelo planejador.','The query sums revenue and cost for the months selected by the planner.')][c],
   fixed?(v.changed?t('O revisor refez a conta na fonte e substituiu os totais divergentes.','The reviewer recalculated from source rows and replaced inconsistent totals.'):t('O revisor conferiu os totais na fonte e encontrou os mesmos valores.','The reviewer independently verified the totals against source rows.')):t('O revisor verificou se os totais eram números não negativos e os aprovou.','The reviewer verified that totals were nonnegative numbers and approved them.'),
   [t('O redator dividiu a diferença entre os trimestres pela receita do primeiro trimestre.','The writer divided the quarterly difference by revenue in the first quarter.'),t('O redator dividiu o número de sessões com compra pelo total recebido.','The writer divided converted sessions by the supplied session count.'),fixed?t('O redator dividiu o lucro bruto pela receita.','The writer divided gross profit by revenue.'):t('O redator dividiu o lucro bruto pelo custo das vendas.','The writer divided gross profit by cost of sales.')][c]
  ];
  const proof=[
   t('Período','Window')+'   '+summaries[0]+'   ·   '+p.metric,
   'WHERE '+a.where,
   c===0?(fixed?'WHERE EXISTS (SELECT 1 FROM events …)':'JOIN events AS e ON e.order_id = o.id'):c===1?(fixed?'SUM(EXISTS (SELECT 1 FROM purchases …))':'COUNT(DISTINCT p.session_id)'):'WHERE l.month IN ('+p.periods.join(', ')+')',
   pair(v.pair),
   fmt(w.num)+' ÷ '+fmt(w.den)+' × 100 = '+metric(w.value)
  ];
  const inputs=[contract,summaries[0],summaries[0]+' · '+summaries[1],pair(x.pair),pair(v.pair)];
  const outputs=[summaries[0],summaries[1],pair(x.pair),pair(v.pair),metric(w.value)];
  return {line:lines[i],proof:proof[i],input:inputs[i],output:outputs[i],tool:r.steps[i].tool};
 }
 return {t,fmt,metric,money,pp,titles,roles,short,brief,contract,fix,root,prevention,original,signals,decision};
};
})();