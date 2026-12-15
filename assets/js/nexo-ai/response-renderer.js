(function(){
  const C=window.NexoFinancialComponents;
  function renderComponent(c){
    switch(c.type){
      case "metric_grid":return C.metricGrid(c);
      case "chart":return window.NexoFinancialCharts.render(c);
      case "progress":return C.progress(c);
      case "schedule":return C.schedule(c);
      case "diagnosis":return C.note(c,"diagnosis");
      case "recommendation":return C.note(c,"recommendation");
      case "projection":return C.note(c,"projection");
      default:return null;
    }
  }
  function appendMessage(log,role,payload){
    const bubble=document.createElement("div");bubble.className="nexo-chat-message "+(role==="user"?"user":"assistant");
    if(role==="assistant"){
      const label=document.createElement("b");label.textContent="NEXO AI";bubble.append(label);
      const body=document.createElement("span");body.className="nexo-ai-answer-text";body.textContent=payload.text||"Não foi possível montar a resposta.";bubble.append(body);
      if(Array.isArray(payload.components))payload.components.forEach(c=>{const node=renderComponent(c);if(node)bubble.append(node)});
    }else bubble.textContent=String(payload);
    log.append(bubble);log.scrollTop=log.scrollHeight;return bubble;
  }
  window.NexoResponseRenderer={appendMessage};
})();