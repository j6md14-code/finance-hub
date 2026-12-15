export type Row = Record<string, any>;
const n=(v:unknown)=>Number.isFinite(Number(v))?Number(v):0;
const monthKey=(d:Date)=>d.toISOString().slice(0,7);
const moneyRound=(v:number)=>Math.round(v*100)/100;

export function buildFinancialContext(rows:Row[],scope:string,now=new Date()){
  const merged:Row={transactions:[],accounts:[],cards:[],recurring:[],goals:[],assets:[],settlements:[],budgets:[]};
  for(const row of rows){const p=row.payload||{};const sourceScope=String(row.scope||scope);for(const k of Object.keys(merged))if(Array.isArray(p?.[k]))merged[k].push(...p[k].map((item:Row)=>({...item,profile:item.profile||sourceScope})));}
  const profileRows=(rows:Row[])=>rows.filter(x=>scope==="home"?x.profile==="home":(!x.profile||x.profile===scope||x.profile==="home"));
  const tx=profileRows(merged.transactions).filter(t=>!["Cancelado","Cancelada","Estornado","Estornada"].includes(String(t.status||"")));
  const current=monthKey(now), currentTx=tx.filter(t=>String(t.date||"").slice(0,7)===current);
  const incomes=currentTx.filter(t=>t.type==="Receita"), expenses=currentTx.filter(t=>t.type==="Despesa");
  const income=moneyRound(incomes.reduce((a,t)=>a+n(t.value),0));
  const expense=moneyRound(expenses.reduce((a,t)=>a+n(t.value),0));
  const result=moneyRound(income-expense);
  const savingsPercent=income>0?moneyRound(result/income*100):null;
  const categoryMap=new Map<string,number>();
  for(const t of expenses){const k=String(t.category||"Sem categoria");categoryMap.set(k,(categoryMap.get(k)||0)+n(t.value))}
  const categories=[...categoryMap.entries()].map(([label,value])=>({label,value:moneyRound(value)})).sort((a,b)=>b.value-a.value).slice(0,8);
  const accounts=profileRows(merged.accounts);
  const accountBalance=moneyRound(accounts.reduce((a,x)=>a+n(x.balance),0));
  const cards=profileRows(merged.cards);
  const cardUsed=moneyRound(cards.reduce((a,x)=>a+n(x.used),0));
  const cardLimit=moneyRound(cards.reduce((a,x)=>a+n(x.limit),0));
  const pendingTransactions=tx.filter(t=>t.status==="Pendente");
  const pendingTransactionValue=moneyRound(pendingTransactions.reduce((a,t)=>a+n(t.value),0));
  const assets=profileRows(merged.assets);
  const assetValue=moneyRound(assets.reduce((a,x)=>a+n(x.value??x.currentValue??x.amount),0));
  const goals=profileRows(merged.goals);
  const goalItems=goals.map(g=>{const target=n(g.target??g.amount),currentValue=n(g.current??g.saved);return {label:String(g.name||"Meta"),percent:target>0?Math.max(0,Math.min(100,moneyRound(currentValue/target*100))):0,detail:target>0?currentValue.toLocaleString("pt-BR")+" de "+target.toLocaleString("pt-BR"):"Meta sem valor-alvo definido"}});
  const budgets=profileRows(merged.budgets);
  const budgetItems=budgets.map(b=>{const target=n(b.amount),used=moneyRound(expenses.filter(t=>String(t.category||"").toLowerCase()===String(b.category||"").toLowerCase()).reduce((a,t)=>a+n(t.value),0));return {label:"Orçamento · "+String(b.category||"Categoria"),percent:target>0?moneyRound(used/target*100):0,detail:used.toLocaleString("pt-BR",{style:"currency",currency:"BRL"})+" de "+target.toLocaleString("pt-BR",{style:"currency",currency:"BRL"})}});
  const recurring=profileRows(merged.recurring);
  const pendingRecurring=recurring.filter(r=>!(r.paidMonths&&r.paidMonths[current]));
  const pendingValue=moneyRound(pendingRecurring.reduce((a,r)=>a+n(r.value),0));
  const lastSix=Array.from({length:6},(_,i)=>{const d=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-(5-i),1));const key=monthKey(d);const rows=tx.filter(t=>String(t.date||"").slice(0,7)===key);return {label:d.toLocaleDateString("pt-BR",{month:"short",timeZone:"UTC"}),income:moneyRound(rows.filter(t=>t.type==="Receita").reduce((a,t)=>a+n(t.value),0)),expense:moneyRound(rows.filter(t=>t.type==="Despesa").reduce((a,t)=>a+n(t.value),0))}});
  const recent=lastSix.filter(x=>x.income>0||x.expense>0).slice(-3);
  const avgIncome=recent.reduce((a,x)=>a+x.income,0)/Math.max(1,recent.length);
  const avgExpense=recent.reduce((a,x)=>a+x.expense,0)/Math.max(1,recent.length);
  const projection=recent.length===3?{months:12,monthlyNet:moneyRound(avgIncome-avgExpense),estimatedNetChange:moneyRound((avgIncome-avgExpense)*12),assumption:"Média dos três últimos meses com movimentações, mantida constante por 12 meses."}:null;
  const today=now.toISOString().slice(0,10);
  const recurringSchedule=pendingRecurring.map(r=>{const day=Math.max(1,Math.min(28,n(r.due)||1));const d=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),day));if(d.toISOString().slice(0,10)<today)d.setUTCMonth(d.getUTCMonth()+1);return {date:d.toISOString().slice(0,10),label:String(r.desc||"Conta recorrente"),value:n(r.value)};});
  const transactionSchedule=pendingTransactions.filter(t=>String(t.date||"").slice(0,10)>=today).map(t=>({date:String(t.date).slice(0,10),label:String(t.desc||"Lançamento pendente"),value:n(t.value)}));
  const installmentSchedule=merged.settlements.flatMap(item=>{
    const totalCents=Math.max(0,Math.round(n(item.value)*100)),count=Math.max(1,Math.floor(n(item.installments)||1));
    const baseCents=Math.floor(totalCents/count),first=String(item.firstDue||item.date||today).slice(0,10),firstDate=new Date(first+"T12:00:00Z");
    let paidLeft=Math.max(0,Math.round(n(item.paid)*100));const parts=[];
    for(let i=0;i<count;i++){const amountCents=i===count-1?totalCents-baseCents*(count-1):baseCents;const paidHere=Math.min(amountCents,paidLeft);paidLeft-=paidHere;const due=new Date(Date.UTC(firstDate.getUTCFullYear(),firstDate.getUTCMonth()+i,firstDate.getUTCDate()));const manuallyPaid=!!(item.paidInstallments&&item.paidInstallments[i]);const remaining=manuallyPaid?0:Math.max(0,amountCents-paidHere)/100;if(remaining>0&&due.toISOString().slice(0,10)>=today)parts.push({date:due.toISOString().slice(0,10),label:"Parcela · "+String(item.desc||"Acerto"),value:remaining});}
    return parts;
  });
  const upcoming=[...recurringSchedule,...transactionSchedule,...installmentSchedule].sort((a,b)=>a.date.localeCompare(b.date)).slice(0,10);
  const hasTx=tx.length>0;
  const settlementItems=merged.settlements.map(x=>{const total=moneyRound(n(x.value)),paid=moneyRound(n(x.paid)),remaining=moneyRound(Math.max(0,total-paid));return {label:String(x.desc||"Acerto"),total,paid,remaining,installments:Math.max(1,Math.floor(n(x.installments)||1)),date:String(x.firstDue||x.date||"")};}).filter(x=>x.total>0||x.label);\n  const facts={period:current,transactionCount:currentTx.length,hasFinancialHistory:hasTx,settlementItems,metrics:{income,expense,result,savingsPercent,accountBalance,assetValue,cardUsed,cardLimit,pendingRecurring:pendingValue,pendingRecurringCount:pendingRecurring.length,pendingTransactionValue,pendingTransactionCount:pendingTransactions.length},categories,lastSix,goals:goalItems,progressItems:[...goalItems,...budgetItems],upcoming,projection,dataLimitations:[!hasTx?"Não há lançamentos financeiros suficientes para uma análise de transações.":null,accounts.length===0?"Não há contas bancárias cadastradas neste escopo.":null,assets.length===0?"Não há ativos cadastrados; patrimônio líquido não pode ser calculado com segurança.":null,income===0?"Não há receitas registradas no mês; percentual de economia não foi calculado.":null,"Não existe uma estrutura consolidada de dívidas; cartões, lançamentos pendentes e parcelas são apresentados separadamente."].filter(Boolean)};
  const candidates:string[]=["diagnosis","recommendation"];
  if(hasTx)candidates.push("metric_grid");
  if(categories.length)candidates.push("category_chart");
  if(lastSix.some(x=>x.income||x.expense))candidates.push("trend_chart");
  if(goalItems.length||budgetItems.length)candidates.push("progress");
  if(upcoming.length)candidates.push("schedule");
  if(projection)candidates.push("projection");
  if(accounts.length||assets.length||cards.length||pendingTransactions.length)candidates.push("balance_metrics");\n  if(settlementItems.length)candidates.push("settlement_report");
  return {facts,candidates,raw:{transactions:tx,accounts,assets,goals,recurring,settlements:merged.settlements}};
}
export function buildComponents(types:string[],context:ReturnType<typeof buildFinancialContext>){
  const {facts}=context,m=facts.metrics,out:any[]=[];
  for(const type of types){
    if(type==="metric_grid"&&facts.hasFinancialHistory)out.push({type:"metric_grid",items:[{label:"Receitas no mês",value:m.income},{label:"Despesas no mês",value:m.expense},{label:"Resultado do mês",value:m.result,note:m.result>=0?"Saldo positivo":"Resultado negativo"},...(m.savingsPercent!==null?[{label:"Economia",value:m.savingsPercent,format:"percent"}]:[])]});
    if(type==="balance_metrics")out.push({type:"metric_grid",items:[...(arr(raw.accounts).length?[{label:"Saldo em contas",value:m.accountBalance}]:[]),...(arr(raw.assets).length?[{label:"Ativos cadastrados",value:m.assetValue}]:[]),...(arr(raw.cards).length?[{label:"Utilizado em cartões",value:m.cardUsed,note:"De "+m.cardLimit.toLocaleString("pt-BR",{style:"currency",currency:"BRL"})+" de limite"}]:[]),...(m.pendingTransactionCount?[{label:"Lançamentos pendentes",value:m.pendingTransactionValue,note:m.pendingTransactionCount+" registro(s)"}]:[])]});
    if(type==="category_chart"&&arr(facts.categories).length)out.push({type:"chart",chartType:"doughnut",title:"Despesas por categoria · mês atual",data:arr(facts.categories).map(x=>({label:x.label,value:x.value}))});
    if(type==="trend_chart"&&arr(facts.lastSix).some(x=>x.income||x.expense))out.push({type:"chart",chartType:"bar",title:"Receitas x despesas · últimos seis meses",data:arr(facts.lastSix).map(x=>({label:x.label,income:x.income,expense:x.expense}))});
    if(type==="progress"&&arr(facts.progressItems).length)out.push({type:"progress",items:arr(facts.progressItems)});
    if(type==="schedule"&&arr(facts.upcoming).length)out.push({type:"schedule",items:arr(facts.upcoming)});
    if(type==="projection"&&facts.projection)out.push({type:"projection",title:"Cenário estimado para 12 meses",text:"Mantida a média recente, a variação estimada seria de "+facts.projection.estimatedNetChange.toLocaleString("pt-BR",{style:"currency",currency:"BRL"})+". Premissa: "+facts.projection.assumption});
    if(type==="diagnosis")out.push({type:"diagnosis",title:"Leitura financeira",text:arr(facts.dataLimitations).length?arr(facts.dataLimitations).join(" "):"Resultado do mês: "+m.result.toLocaleString("pt-BR",{style:"currency",currency:"BRL"})+"."});
    if(type==="settlement_report"&&arr(facts.settlementItems).length){const items=arr(facts.settlementItems);out.push({type:"metric_grid",items:[{label:"Total dos acertos",value:moneyRound(items.reduce((a,x)=>a+n(x.total),0))},{label:"Já pago",value:moneyRound(items.reduce((a,x)=>a+n(x.paid),0))},{label:"Saldo pendente",value:moneyRound(items.reduce((a,x)=>a+n(x.remaining),0))}]});out.push({type:"schedule",items:items.filter(x=>x.remaining>0).slice(0,10).map(x=>({date:x.date||today,label:x.label+" · "+x.installments+" parcela(s)",value:x.remaining}))});}\n    if(type==="recommendation")out.push({type:"recommendation",title:"Próximo passo",text:m.pendingRecurringCount?"Revise as "+m.pendingRecurringCount+" recorrências ainda não marcadas como pagas neste mês, totalizando "+m.pendingRecurring.toLocaleString("pt-BR",{style:"currency",currency:"BRL"})+".":"Continue registrando as movimentações para melhorar a precisão das comparações e projeções."});
  }
  return out.slice(0,6);
}