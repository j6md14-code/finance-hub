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
  function note(c,kind){const n=el("div","nexo-ai-note nexo-ai-"+kind);if(c.title)n.append(el("b","",c.title));n.append(el("p","",c.text||""));return n}
  window.NexoFinancialComponents={metricGrid,progress,schedule,note,el};
})();