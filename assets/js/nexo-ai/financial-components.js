(function(){
  function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);return n}
  function metricGrid(c){
    const wrap=el("div","nexo-ai-metrics");
    (c.items||[]).slice(0,4).forEach(m=>{const value=m.format==="percent"?window.NexoFormat.percent(m.value):window.NexoFormat.money(m.value);const card=el("div","nexo-ai-metric");card.append(el("span","nexo-ai-muted",m.label||"Indicador"),el("strong","",value),m.note?el("small","nexo-ai-muted",m.note):el("span",""));wrap.append(card)});
    return wrap;
  }
  function progress(c){
    const wrap=el("div","nexo-ai-progress-list");
    (c.items||[]).slice(0,5).forEach(x=>{const row=el("div","nexo-ai-progress-item"),head=el("div","nexo-ai-progress-head");head.append(el("b","",x.label||"Meta"),el("span","",window.NexoFormat.percent(x.percent||0)));const track=el("div","nexo-ai-track"),fill=el("span","");fill.style.width=Math.max(0,Math.min(100,Number(x.percent)||0))+"%";track.append(fill);row.append(head,track);if(x.detail)row.append(el("small","nexo-ai-muted",x.detail));wrap.append(row)});
    return wrap;
  }
  function schedule(c){
    const wrap=el("div","nexo-ai-schedule");
    (c.items||[]).slice(0,8).forEach(x=>{const row=el("div","nexo-ai-schedule-row");row.append(el("span","nexo-ai-date",window.NexoFormat.date(x.date)),el("span","nexo-ai-schedule-name",x.label||"Compromisso"),el("b","",window.NexoFormat.money(x.value)));wrap.append(row)});
    return wrap;
  }
  function transactionList(c){
    const wrap=el("section","nexo-ai-transaction-list"),head=el("div","nexo-ai-transaction-list-head");
    head.append(el("b","",c.title||"Lançamentos do mês"),el("strong","",window.NexoFormat.money(c.total||0)));
    head.append(el("small","nexo-ai-muted",String(c.count||0)+" lançamento(s) no período"));wrap.append(head);
    (c.items||[]).forEach(item=>{
      const row=el("article","nexo-ai-transaction-row"),main=el("div","nexo-ai-transaction-main"),side=el("div","nexo-ai-transaction-side");
      main.append(el("b","",item.description||"Lançamento sem descrição"),el("span","nexo-ai-muted",[(item.category||"Sem categoria"),(item.status||""), (item.paymentMethod||"")].filter(Boolean).join(" · ")));
      side.append(el("strong","",window.NexoFormat.money(item.value||0)),el("small","nexo-ai-muted",window.NexoFormat.date(item.date)));
      row.append(main,side);wrap.append(row);
    });
    if(Number(c.remainingCount)>0)wrap.append(el("p","nexo-ai-muted",String(c.remainingCount)+" lançamento(s) adicionais não exibidos nesta prévia."));
    return wrap;
  }
  function dashboardOverview(c){
    const wrap=el("section","nexo-ai-dashboard-overview nexo-ai-overview-"+c.variant);
    const head=el("header","nexo-ai-overview-head"),identity=el("div","nexo-ai-overview-identity");
    identity.append(el("span","nexo-ai-overview-icon",c.icon||"✦"));
    const heading=el("div","nexo-ai-overview-heading");heading.append(el("b","",c.title||"Visão financeira"),el("small","",c.subtitle||"Resumo financeiro"));
    head.append(identity,heading);wrap.append(head);
    const metrics=el("div","nexo-ai-overview-metrics");
    (c.metrics||[]).slice(0,3).forEach(item=>{const tile=el("article","nexo-ai-overview-metric "+(item.tone==="danger"?"is-danger":""));tile.append(el("small","",item.label||"Indicador"));const value=item.format==="number"?Number(item.value||0).toLocaleString("pt-BR"):item.format==="percent"?window.NexoFormat.percent(item.value):window.NexoFormat.money(item.value||0);tile.append(el("strong","",value));if(item.note)tile.append(el("span","",item.note));metrics.append(tile)});
    if(metrics.childElementCount)wrap.append(metrics);
    if(Array.isArray(c.categories)&&c.categories.length){
      const section=el("div","nexo-ai-overview-categories");section.append(el("b","nexo-ai-overview-section-title","Distribuição por categoria"));
      const total=c.categories.reduce((sum,x)=>sum+(Number(x.value)||0),0)||1,colors=["#7356d8","#4c9df0","#43c99c","#f2b64c","#b49af2","#e47f99"],stops=[];let offset=0;
      c.categories.forEach((x,i)=>{const share=Math.max(0,Number(x.value)||0)/total*100;stops.push(colors[i%colors.length]+" "+offset+"% "+(offset+share)+"%");offset+=share});
      const chart=el("div","nexo-ai-overview-donut-wrap"),donut=el("div","nexo-ai-overview-donut");donut.style.background="conic-gradient("+stops.join(",")+")";
      const center=el("div","nexo-ai-overview-donut-center");center.append(el("b","",window.NexoFormat.money(total)),el("small","",c.variant==="income"?"Receitas":"Despesas"));donut.append(center);chart.append(donut);
      const legend=el("div","nexo-ai-overview-legend");c.categories.slice(0,8).forEach((x,i)=>{const row=el("div","nexo-ai-overview-legend-row"),dot=el("i","");dot.style.background=colors[i%colors.length];row.append(dot,el("span","",x.label),el("b","",window.NexoFormat.money(x.value)));legend.append(row)});chart.append(legend);section.append(chart);wrap.append(section);
    }
    if(Array.isArray(c.rows)&&c.rows.length){
      const table=el("div","nexo-ai-overview-table"),tableHead=el("div","nexo-ai-overview-table-head");tableHead.append(el("span","","Descrição"),el("span","","Valor"),el("span","","Vencimento / situação"));table.append(tableHead);
      c.rows.forEach(item=>{const row=el("article","nexo-ai-overview-row"),main=el("div","nexo-ai-overview-row-main"),value=el("b","nexo-ai-overview-row-value",window.NexoFormat.money(item.value||0)),meta=el("div","nexo-ai-overview-row-meta");main.append(el("strong","",item.title||"Registro financeiro"));if(item.subtitle)main.append(el("small","",item.subtitle));if(item.note)main.append(el("small","",item.note));meta.append(el("span","",item.date?window.NexoFormat.date(item.date):""),el("em","nexo-ai-overview-status "+(/paga|pago|ativa/i.test(item.status||"")?"is-paid":/pendente|vencida/i.test(item.status||"")?"is-pending":""),item.status||""));row.append(main,value,meta);table.append(row)});
      wrap.append(table);
    }else if(!c.categories?.length){wrap.append(el("p","nexo-ai-overview-empty",c.emptyMessage||"Não há dados disponíveis para esta análise."))}
    return wrap;
  }
  function note(c,kind){const n=el("div","nexo-ai-note nexo-ai-"+kind);if(c.title)n.append(el("b","",c.title));n.append(el("p","",c.text||""));return n}
  window.NexoFinancialComponents={metricGrid,progress,schedule,transactionList,dashboardOverview,note,el};
})();