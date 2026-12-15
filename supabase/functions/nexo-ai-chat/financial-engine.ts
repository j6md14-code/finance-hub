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
  const categories=[...categoryMap.entries()].map(([label,value])=>({label,value:moneyRound(value)})).sort((a,b)=>b.value-a.value);
  const transactionDetails=(items:Row[])=>items.map(t=>({date:String(t.date||""),description:String(t.desc||t.description||"Lançamento sem descrição"),category:String(t.category||"Sem categoria"),value:moneyRound(n(t.value)),status:String(t.status||"Não informado"),paymentMethod:String(t.paymentMethod||t.method||t.accountName||"")})).sort((a,b)=>b.date.localeCompare(a.date));
  const incomeItems=transactionDetails(incomes);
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
  // Reproduz a mesma composição de getMonthlyBillsForImage(): despesas lançadas,
  // contas recorrentes do mês e parcelas de acertos ainda devidas no mês.
  const [currentYear,currentMonth]=current.split("-").map(Number);
  const daysInCurrentMonth=new Date(Date.UTC(currentYear,currentMonth,0)).getUTCDate();
  const pad=(v:number)=>String(v).padStart(2,"0");
  const monthlyExpenseItems:any[]=[];
  for(const t of profileRows(merged.transactions).filter(t=>t.type==="Despesa"&&String(t.date||"").slice(0,7)===current)){
    monthlyExpenseItems.push({
      date:String(t.date||"").slice(0,10),
      description:String(t.desc||t.description||t.category||"Despesa"),
      category:String(t.category||"Sem categoria"),
      value:moneyRound(n(t.value)),
      status:String(t.status||"Pendente"),
      paymentMethod:String(t.payment||t.paymentMethod||t.method||"")
    });
  }
  for(const r of recurring){
    const day=Math.max(1,Math.min(daysInCurrentMonth,n(r.due)||1));
    monthlyExpenseItems.push({
      date:current+"-"+pad(day),
      description:String(r.desc||r.name||"Conta recorrente"),
      category:String(r.category||"Conta recorrente"),
      value:moneyRound(n(r.value)),
      status:String(r.status||"Pendente"),
      paymentMethod:String(r.payment||r.paymentMethod||"")
    });
  }
  if(scope!=="home"){
    for(const item of merged.settlements){
      const totalCents=Math.max(0,Math.round(n(item.value)*100));
      const count=Math.max(1,Math.floor(n(item.installments)||1));
      const baseCents=Math.floor(totalCents/count);
      const firstDate=new Date(String(item.firstDue||item.date||now.toISOString().slice(0,10)).slice(0,10)+"T12:00:00Z");
      if(!Number.isFinite(firstDate.getTime()))continue;
      let paidLeft=Math.max(0,Math.round(n(item.paid)*100));
      for(let i=0;i<count;i++){
        const amountCents=i===count-1?totalCents-baseCents*(count-1):baseCents;
        const paidHere=Math.min(amountCents,paidLeft);paidLeft-=paidHere;
        const due=new Date(Date.UTC(firstDate.getUTCFullYear(),firstDate.getUTCMonth()+i,firstDate.getUTCDate()));
        const dueMonthKey=monthKey(due);
        const manuallyPaid=!!(item.paidInstallments&&item.paidInstallments[i]);
        const remaining=manuallyPaid?0:Math.max(0,amountCents-paidHere)/100;
        if(dueMonthKey!==current||remaining<=0)continue;
        monthlyExpenseItems.push({
          date:due.getUTCFullYear()+"-"+pad(due.getUTCMonth()+1)+"-"+pad(due.getUTCDate()),
          description:"Acerto com "+(scope==="joao"?"Laura":"João")+": "+String(item.desc||"Compra")+" ("+(i+1)+"/"+count+")",
          category:"Acertos",
          value:moneyRound(remaining),
          status:"Pendente",
          paymentMethod:String(item.card||"")
        });
      }
    }
  }
  monthlyExpenseItems.sort((a,b)=>a.date.localeCompare(b.date)||a.description.localeCompare(b.description,"pt-BR"));
  const expenseItems=monthlyExpenseItems;
  const monthlyExpenseTotal=moneyRound(expenseItems.reduce((sum,item)=>sum+n(item.value),0));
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
  const settlementItems=merged.settlements.map(x=>{const total=moneyRound(n(x.value)),paid=moneyRound(n(x.paid)),remaining=moneyRound(Math.max(0,total-paid));return {label:String(x.desc||"Acerto"),total,paid,remaining,installments:Math.max(1,Math.floor(n(x.installments)||1)),date:String(x.firstDue||x.date||"")};}).filter(x=>x.total>0||x.label);
  const facts={period:current,today,transactionCount:currentTx.length,hasFinancialHistory:hasTx,expenseCount:expenseItems.length,incomeCount:incomeItems.length,monthlyExpenseTotal,expenseItems,incomeItems,settlementItems,metrics:{income,expense,result,savingsPercent,accountBalance,assetValue,cardUsed,cardLimit,pendingRecurring:pendingValue,pendingRecurringCount:pendingRecurring.length,pendingTransactionValue,pendingTransactionCount:pendingTransactions.length},categories,lastSix,goals:goalItems,progressItems:[...goalItems,...budgetItems],upcoming,projection,dataLimitations:[!hasTx?"Não há lançamentos financeiros suficientes para uma análise de transações.":null,accounts.length===0?"Não há contas bancárias cadastradas neste escopo.":null,assets.length===0?"Não há ativos cadastrados; patrimônio líquido não pode ser calculado com segurança.":null,income===0?"Não há receitas registradas no mês; percentual de economia não foi calculado.":null,"Não existe uma estrutura consolidada de dívidas; cartões, lançamentos pendentes e parcelas são apresentados separadamente."].filter(Boolean)};
  const candidates:string[]=["diagnosis","recommendation"];
  if(hasTx)candidates.push("metric_grid");
  if(categories.length)candidates.push("category_chart");
  if(lastSix.some(x=>x.income||x.expense))candidates.push("trend_chart");
  if(goalItems.length||budgetItems.length)candidates.push("progress");
  if(upcoming.length)candidates.push("schedule");
  if(projection)candidates.push("projection");
  if(accounts.length||assets.length||cards.length||pendingTransactions.length)candidates.push("balance_metrics");
  if(settlementItems.length)candidates.push("settlement_report");
  return {facts,candidates,raw:{transactions:tx,accounts,assets,goals,recurring,settlements:merged.settlements}};
}
export function buildComponents(types:string[],context:ReturnType<typeof buildFinancialContext>,listKind:string=""){
  const facts=context?.facts||{},metrics=facts.metrics||{},raw=context?.raw||{};
  const list=(v:any)=>Array.isArray(v)?v:[];
  const money=(v:number)=>Number(v||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
  const out:any[]=[];
  if(list(types).includes("dashboard_overview")&&listKind){
    const paidStatus=(value:any)=>["paga","pago","quitada","quitado","paid","liquidada","liquidado"].includes(String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase());
    const expenseRows=list(facts.expenseItems),incomeRows=list(facts.incomeItems);
    let report:any={variant:listKind,icon:"✦",title:"Visão financeira",subtitle:"Resumo do período selecionado.",metrics:[],categories:[],rows:[],emptyMessage:"Não há registros disponíveis para este perfil."};
    const toRow=(x:any)=>({title:String(x.description||x.desc||x.name||x.label||"Registro financeiro"),subtitle:[x.category,x.bank,x.accountType,x.paymentMethod].filter(Boolean).join(" · "),value:Number(x.value??x.balance??x.used??x.remaining)||0,date:String(x.date||x.dueDate||x.due||""),status:String(x.status||"Não informado"),note:String(x.note||"")});
    if(listKind==="expenses"||listKind==="income"){
      const source=listKind==="expenses"?expenseRows:incomeRows,total=listKind==="expenses"?Number(facts.monthlyExpenseTotal)||0:Number(metrics.income)||0;
      const paid=source.filter((x:any)=>paidStatus(x.status)).reduce((sum:number,x:any)=>sum+(Number(x.value)||0),0),pending=source.filter((x:any)=>!paidStatus(x.status)).reduce((sum:number,x:any)=>sum+(Number(x.value)||0),0);
      const grouped=new Map<string,number>();source.forEach((x:any)=>{const key=String(x.category||"Sem categoria");grouped.set(key,(grouped.get(key)||0)+(Number(x.value)||0))});
      const categories=[...grouped.entries()].map(([label,value])=>({label,value,percent:total>0?value/total*100:0})).sort((a,b)=>b.value-a.value);
      report={...report,icon:listKind==="expenses"?"◉":"✦",title:listKind==="expenses"?"Despesas do mês":"Receitas do mês",subtitle:listKind==="expenses"?"Todas as despesas, por categoria e situação de pagamento.":"Tudo o que entrou no período e suas fontes de renda.",metrics:listKind==="expenses"?[{label:"Total de despesas",value:total,format:"currency"},{label:"Já pagas",value:paid,format:"currency"},{label:"Pendentes",value:pending,format:"currency",tone:"danger"}]:[{label:"Total recebido",value:total,format:"currency"},{label:"Lançamentos",value:source.length,format:"number"},{label:"Média por entrada",value:source.length?total/source.length:0,format:"currency"}],categories,rows:source.map(toRow),emptyMessage:listKind==="expenses"?"Nenhuma despesa registrada no mês.":"Nenhuma receita registrada no mês."};
    }else if(listKind==="pending"){
      const rows=expenseRows.filter((x:any)=>!paidStatus(x.status)),overdue=rows.filter((x:any)=>String(x.date||"").slice(0,10)&&String(x.date).slice(0,10)<String(facts.today||"")),late=overdue.reduce((sum:number,x:any)=>sum+(Number(x.value)||0),0),total=rows.reduce((sum:number,x:any)=>sum+(Number(x.value)||0),0);
      report={...report,icon:"▦",title:"Contas pendentes",subtitle:"Contas em aberto, vencidas e próximos vencimentos.",metrics:[{label:"Total pendente",value:total,format:"currency"},{label:"Vencidas",value:late,format:"currency",tone:"danger"},{label:"A vencer",value:total-late,format:"currency"}],rows:rows.map(toRow),emptyMessage:"Não há contas pendentes identificadas no período."};
    }else if(listKind==="accounts"){
      const accounts=list(raw.accounts),total=accounts.reduce((sum:number,x:any)=>sum+(Number(x.balance)||0),0);
      report={...report,icon:"▤",title:"Minhas contas",subtitle:"Saldos atuais e movimentação por conta bancária.",metrics:[{label:"Saldo total",value:total,format:"currency"},{label:"Contas ativas",value:accounts.length,format:"number"},{label:"Saldo médio",value:accounts.length?total/accounts.length:0,format:"currency"}],rows:accounts.map((x:any)=>({title:String(x.name||"Conta bancária"),subtitle:[x.bank,x.accountType].filter(Boolean).join(" · "),value:Number(x.balance)||0,status:"Ativa"})),emptyMessage:"Nenhuma conta bancária cadastrada neste perfil."};
    }else if(listKind==="cards"){
      const cards=list(raw.cards),used=cards.reduce((sum:number,x:any)=>sum+(Number(x.used)||0),0),limit=cards.reduce((sum:number,x:any)=>sum+(Number(x.limit)||0),0);
      report={...report,icon:"▱",title:"Cartões",subtitle:"Faturas, limites, uso e vencimentos.",metrics:[{label:"Total utilizado",value:used,format:"currency"},{label:"Limite total",value:limit,format:"currency"},{label:"Limite disponível",value:limit-used,format:"currency"}],rows:cards.map((x:any)=>({title:String(x.name||"Cartão"),subtitle:"Fecha dia "+String(x.close||"—")+" · Vence dia "+String(x.due||"—"),value:Number(x.used)||0,note:"Limite: "+money(Number(x.limit)||0)+" · Disponível: "+money((Number(x.limit)||0)-(Number(x.used)||0)),status:"Em uso"})),emptyMessage:"Nenhum cartão cadastrado neste perfil."};
    }else if(listKind==="recurring"||listKind==="settlements"){
      const recurring=list(raw.recurring),settlements=list(raw.settlements),recurringRows=recurring.map((x:any)=>({title:String(x.desc||x.name||"Conta recorrente"),subtitle:"Recorrência · vencimento dia "+String(x.due||"—"),value:Number(x.value)||0,status:x.paidMonths&&x.paidMonths[facts.period]?"Paga":"Pendente"})),settlementRows=settlements.map((x:any)=>({title:String(x.desc||"Acerto financeiro"),subtitle:"Acerto · "+String(x.installments||1)+" parcela(s)",value:Math.max(0,(Number(x.value)||0)-(Number(x.paid)||0)),date:String(x.firstDue||x.date||""),status:"Em andamento"})),rows=listKind==="recurring"?recurringRows:settlementRows;
      report={...report,icon:listKind==="recurring"?"↻":"⇄",title:listKind==="recurring"?"Recorrências":"Acertos João e Laura",subtitle:listKind==="recurring"?"Contas recorrentes, valores e situação de pagamento.":"Valores combinados, pagamentos realizados e saldo em aberto.",metrics:listKind==="recurring"?[{label:"Total recorrente",value:recurring.reduce((sum:number,x:any)=>sum+(Number(x.value)||0),0),format:"currency"},{label:"Contas cadastradas",value:recurring.length,format:"number"},{label:"Pendentes",value:recurring.filter((x:any)=>!(x.paidMonths&&x.paidMonths[facts.period])).length,format:"number",tone:"danger"}]:[{label:"Total dos acertos",value:settlements.reduce((sum:number,x:any)=>sum+(Number(x.value)||0),0),format:"currency"},{label:"Já pago",value:settlements.reduce((sum:number,x:any)=>sum+(Number(x.paid)||0),0),format:"currency"},{label:"Saldo pendente",value:settlements.reduce((sum:number,x:any)=>sum+Math.max(0,(Number(x.value)||0)-(Number(x.paid)||0)),0),format:"currency",tone:"danger"}],rows,emptyMessage:listKind==="recurring"?"Nenhuma conta recorrente cadastrada.":"Nenhum acerto cadastrado neste perfil."};
    }
    out.push({type:"dashboard_overview",...report});
  }
  if(list(types).includes("transaction_list")&&(listKind==="expenses"||listKind==="income")){
    const source=listKind==="expenses"?list(facts.expenseItems):list(facts.incomeItems);
    if(source.length)out.push({type:"transaction_list",title:listKind==="expenses"?"Despesas registradas no mês":"Receitas registradas no mês",kind:listKind,total:listKind==="expenses"?Number(facts.monthlyExpenseTotal)||0:Number(metrics.income)||0,count:source.length,items:source,remainingCount:0});
  }
  for(const type of list(types)){
    if(type==="metric_grid"&&facts.hasFinancialHistory)out.push({type:"metric_grid",items:[
      {label:"Receitas no mês",value:Number(metrics.income)||0},
      {label:"Despesas no mês",value:Number(metrics.expense)||0},
      {label:"Resultado do mês",value:Number(metrics.result)||0,note:(Number(metrics.result)||0)>=0?"Saldo positivo":"Resultado negativo"},
      ...(metrics.savingsPercent!==null&&metrics.savingsPercent!==undefined?[{label:"Economia",value:Number(metrics.savingsPercent)||0,format:"percent"}]:[])
    ]});
    if(type==="balance_metrics"){
      const items:any[]=[];
      if(list(raw.accounts).length)items.push({label:"Saldo em contas",value:Number(metrics.accountBalance)||0});
      if(list(raw.assets).length)items.push({label:"Ativos cadastrados",value:Number(metrics.assetValue)||0});
      if(list(raw.cards).length)items.push({label:"Utilizado em cartões",value:Number(metrics.cardUsed)||0,note:"De "+money(metrics.cardLimit)+" de limite"});
      if(Number(metrics.pendingTransactionCount)>0)items.push({label:"Lançamentos pendentes",value:Number(metrics.pendingTransactionValue)||0,note:metrics.pendingTransactionCount+" registro(s)"});
      if(items.length)out.push({type:"metric_grid",items:items.slice(0,4)});
    }
    if(type==="category_chart"&&list(facts.categories).length)out.push({type:"chart",chartType:"doughnut",title:"Despesas por categoria · mês atual",data:[...list(facts.categories).slice(0,11).map((x:any)=>({label:String(x.label||"Categoria"),value:Number(x.value)||0})),...(list(facts.categories).length>11?[{label:"Demais categorias",value:list(facts.categories).slice(11).reduce((sum:number,x:any)=>sum+(Number(x.value)||0),0)}]:[])]});
    if(type==="trend_chart"&&list(facts.lastSix).some((x:any)=>Number(x.income)||Number(x.expense)))out.push({type:"chart",chartType:"bar",title:"Receitas x despesas · últimos seis meses",data:list(facts.lastSix).map((x:any)=>({label:String(x.label||""),income:Number(x.income)||0,expense:Number(x.expense)||0}))});
    if(type==="progress"&&list(facts.progressItems).length)out.push({type:"progress",items:list(facts.progressItems).slice(0,5)});
    if(type==="schedule"&&list(facts.upcoming).length)out.push({type:"schedule",items:list(facts.upcoming).slice(0,10)});
    if(type==="projection"&&facts.projection)out.push({type:"projection",title:"Cenário estimado para 12 meses",text:"Mantida a média recente, a variação estimada seria de "+money(facts.projection.estimatedNetChange)+". Premissa: "+String(facts.projection.assumption||"Média recente mantida constante.")});
    if(type==="diagnosis")out.push({type:"diagnosis",title:"Leitura financeira",text:list(facts.dataLimitations).length?list(facts.dataLimitations).join(" "):"Resultado do mês: "+money(metrics.result)+"."});
    if(type==="settlement_report"&&list(facts.settlementItems).length){
      const items=list(facts.settlementItems);
      out.push({type:"metric_grid",items:[
        {label:"Total dos acertos",value:items.reduce((a:number,x:any)=>a+(Number(x.total)||0),0)},
        {label:"Já pago",value:items.reduce((a:number,x:any)=>a+(Number(x.paid)||0),0)},
        {label:"Saldo pendente",value:items.reduce((a:number,x:any)=>a+(Number(x.remaining)||0),0)}
      ]});
      const schedule=items.filter((x:any)=>Number(x.remaining)>0).slice(0,10).map((x:any)=>({date:String(x.date||new Date().toISOString().slice(0,10)),label:String(x.label||"Acerto")+" · "+Number(x.installments||1)+" parcela(s)",value:Number(x.remaining)||0}));
      if(schedule.length)out.push({type:"schedule",items:schedule});
    }
    if(type==="recommendation")out.push({type:"recommendation",title:"Próximo passo",text:Number(metrics.pendingRecurringCount)>0?"Revise as "+metrics.pendingRecurringCount+" recorrências ainda não marcadas como pagas neste mês, totalizando "+money(metrics.pendingRecurring)+".":"Continue registrando as movimentações para melhorar a precisão das comparações e projeções."});
  }
  return out.slice(0,6);
}