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
  function dashboardOverview(c,expanded=false){
    if(Array.isArray(c.panels)&&c.panels.length){
      const grid=el("div","nexo-ai-six-panel-grid");
      const colors=["#7356d8","#4c9df0","#43c99c","#e6a44b","#a58be8","#e47f99"];
      c.panels.slice(0,6).forEach(panel=>{
        const card=el("section","nexo-ai-panel-card nexo-ai-panel-"+String(panel.id||"generic"));
        const head=el("header","nexo-ai-panel-head"),identity=el("div","nexo-ai-panel-identity",panel.icon||"✦"),heading=el("div","nexo-ai-panel-heading");
        heading.append(el("b","",panel.title||"Resumo financeiro"),el("small","",panel.subtitle||"Dados do período selecionado."));
        head.append(identity,heading);card.append(head);
        const metrics=el("div","nexo-ai-panel-metrics");
        (panel.metrics||[]).slice(0,3).forEach(item=>{
          const tile=el("article","nexo-ai-panel-metric "+(item.tone==="danger"?"is-danger":""));
          const value=item.format==="number"?Number(item.value||0).toLocaleString("pt-BR"):item.format==="percent"?window.NexoFormat.percent(item.value):window.NexoFormat.money(item.value||0);
          tile.append(el("small","",item.label||"Indicador"),el("strong","",value));metrics.append(tile);
        });
        if(metrics.childElementCount)card.append(metrics);
        if(Array.isArray(panel.categories)&&panel.categories.length){
          const categories=panel.categories.slice(0,12),total=categories.reduce((sum,x)=>sum+(Number(x.value)||0),0);
          const area=el("div","nexo-ai-panel-category-area"),donut=el("div","nexo-ai-panel-donut");
          let offset=0;const stops=[];
          categories.forEach((item,index)=>{const share=total>0?(Number(item.value)||0)/total*100:0;stops.push(colors[index%colors.length]+" "+offset+"% "+(offset+share)+"%");offset+=share});
          donut.style.background=total>0?"conic-gradient("+stops.join(",")+")":"#e9eaf2";
          const center=el("div","nexo-ai-panel-donut-center");center.append(el("b","",window.NexoFormat.money(total)),el("small","",panel.id==="income"?"Receitas":panel.id==="accounts"?"Contas":"Despesas"));donut.append(center);
          const legend=el("div","nexo-ai-panel-legend");
          categories.forEach((item,index)=>{const row=el("div","nexo-ai-panel-legend-row"),dot=el("i","");dot.style.background=colors[index%colors.length];row.append(dot,el("span","",item.label),el("small","",window.NexoFormat.percent(total?Number(item.value||0)/total*100:0)),el("b","",window.NexoFormat.money(item.value)));legend.append(row)});
          area.append(donut,legend);card.append(area);
        }
        const rows=Array.isArray(panel.rows)?panel.rows:[];
        if(rows.length){
          const table=el("div","nexo-ai-panel-rows");
          const visibleRows=expanded?rows:rows.slice(0,3);
          visibleRows.forEach(item=>{
            const row=el("article","nexo-ai-panel-row"),main=el("div","nexo-ai-panel-row-main"),side=el("div","nexo-ai-panel-row-side");
            main.append(el("b","",item.title||"Registro financeiro"));
            if(item.subtitle)main.append(el("small","",item.subtitle));
            side.append(el("strong","",window.NexoFormat.money(item.value||0)));
            if(item.date)side.append(el("small","",window.NexoFormat.date(item.date)));
            const status=el("em","nexo-ai-panel-status "+(/paga|pago|recebida|recebido|ativa/i.test(item.status||"")?"is-paid":/pendente|vencida/i.test(item.status||"")?"is-pending":""));
            status.textContent=item.status||"";if(item.status)side.append(status);
            row.append(main,side);table.append(row);
          });
          if(!expanded&&rows.length>3)table.append(el("small","nexo-ai-panel-more",String(rows.length-3)+" registro(s) adicionais"));
          card.append(table);
        }else if(!(panel.categories||[]).length){card.append(el("div","nexo-ai-panel-empty",panel.emptyMessage||"Nenhum registro cadastrado."))}
        grid.append(card);
      });
      return grid;
    }
    const wrap=el("section","nexo-ai-dashboard-overview nexo-ai-overview-"+c.variant);
    const head=el("header","nexo-ai-overview-head"),identity=el("div","nexo-ai-overview-identity");
    identity.append(el("span","nexo-ai-overview-icon",c.icon||"✦"));
    const heading=el("div","nexo-ai-overview-heading");heading.append(el("b","",c.title||"Visão financeira"),el("small","",c.subtitle||"Resumo financeiro"));
    head.append(identity,heading);wrap.append(head);
    const metrics=el("div","nexo-ai-overview-metrics");
    (c.metrics||[]).slice(0,3).forEach(item=>{const tile=el("article","nexo-ai-overview-metric "+(item.tone==="danger"?"is-danger":""));const value=item.format==="number"?Number(item.value||0).toLocaleString("pt-BR"):item.format==="percent"?window.NexoFormat.percent(item.value):window.NexoFormat.money(item.value||0);tile.append(el("small","",item.label||"Indicador"),el("strong","",value));metrics.append(tile)});
    if(metrics.childElementCount)wrap.append(metrics);
    if(Array.isArray(c.categories)&&c.categories.length){
      const total=c.categories.reduce((sum,x)=>sum+(Number(x.value)||0),0);
      const area=el("div","nexo-ai-panel-category-area"),donut=el("div","nexo-ai-panel-donut"),colors=["#7356d8","#4c9df0","#43c99c","#e6a44b","#a58be8","#e47f99"];
      let offset=0;const stops=[];c.categories.slice(0,12).forEach((item,index)=>{const share=total>0?Number(item.value||0)/total*100:0;stops.push(colors[index%colors.length]+" "+offset+"% "+(offset+share)+"%");offset+=share});
      donut.style.background=total>0?"conic-gradient("+stops.join(",")+")":"#e9eaf2";
      const center=el("div","nexo-ai-panel-donut-center");center.append(el("b","",window.NexoFormat.money(total)),el("small","","Total"));donut.append(center);
      const legend=el("div","nexo-ai-panel-legend");c.categories.forEach((item,index)=>{const row=el("div","nexo-ai-panel-legend-row"),dot=el("i","");dot.style.background=colors[index%colors.length];row.append(dot,el("span","",item.label),el("b","",window.NexoFormat.money(item.value)));legend.append(row)});area.append(donut,legend);wrap.append(area);
    }
    if(Array.isArray(c.rows)&&c.rows.length){
      const rows=el("div","nexo-ai-panel-rows");(expanded?c.rows:c.rows.slice(0,3)).forEach(item=>{const row=el("article","nexo-ai-panel-row"),main=el("div","nexo-ai-panel-row-main"),side=el("div","nexo-ai-panel-row-side");main.append(el("b","",item.title));if(item.subtitle)main.append(el("small","",item.subtitle));side.append(el("strong","",window.NexoFormat.money(item.value)));if(item.date)side.append(el("small","",window.NexoFormat.date(item.date)));if(item.status)side.append(el("em","nexo-ai-panel-status",item.status));row.append(main,side);rows.append(row)});wrap.append(rows);
    }
    return wrap;
  }
  function note(c,kind){const n=el("div","nexo-ai-note nexo-ai-"+kind);if(c.title)n.append(el("b","",c.title));n.append(el("p","",c.text||""));return n}
  window.NexoFinancialComponents={metricGrid,progress,schedule,transactionList,dashboardOverview,note,el};
})();