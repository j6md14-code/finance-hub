(function(){
  const C=window.NexoFinancialComponents;
  function renderComponent(c){
    switch(c.type){
      case "metric_grid":return C.metricGrid(c);
      case "chart":return window.NexoFinancialCharts.render(c);
      case "progress":return C.progress(c);
      case "schedule":return C.schedule(c);
      case "transaction_list":return C.transactionList(c);
      case "dashboard_overview":return C.dashboardOverview(c);
      case "diagnosis":return C.note(c,"diagnosis");
      case "recommendation":return C.note(c,"recommendation");
      case "projection":return C.note(c,"projection");
      default:return null;
    }
  }
  function appendRichText(target,value){
    const text=String(value||"");
    const tokens=text.split(/(\*\*[^*]+\*\*|\n)/g);
    tokens.forEach(token=>{
      if(!token)return;
      if(token==="\n"){target.append(document.createElement("br"));return;}
      if(token.startsWith("**")&&token.endsWith("**")){
        const strong=document.createElement("strong");strong.textContent=token.slice(2,-2);target.append(strong);return;
      }
      target.append(document.createTextNode(token));
    });
  }
  function appendMessage(log,role,payload){
    const bubble=document.createElement("div");bubble.className="nexo-chat-message "+(role==="user"?"user":"assistant");
    if(role==="assistant"){
      const label=document.createElement("b");label.textContent="NEXO AI";bubble.append(label);
      const content=document.createElement("div");content.className="nexo-answer-content";
      const body=document.createElement("span");body.className="nexo-ai-answer-text";appendRichText(body,payload.text||"Não foi possível montar a resposta.");content.append(body);
      if(Array.isArray(payload.components))payload.components.forEach(c=>{const node=renderComponent(c);if(node)content.append(node)});
      bubble.append(content);
      const hasPanelActions=Array.isArray(payload.components)&&payload.components.some(c=>c.type==="dashboard_overview"&&Array.isArray(c.panels)&&c.panels.length);
      if(!hasPanelActions){const expand=document.createElement("button");expand.type="button";expand.className="nexo-answer-expand";expand.style.cssText="position:static;display:inline-flex;align-self:flex-start;flex:0 0 auto;margin:10px 0 0;";expand.textContent="Ver resposta completa";expand.addEventListener("click",()=>openAnswerOverview(bubble));bubble.append(expand);}
    }else bubble.textContent=String(payload);
    log.append(bubble);log.scrollTop=log.scrollHeight;return bubble;
  }
  function openAnswerOverview(source){
    let modal=document.getElementById("nexoAnswerOverview");
    if(!modal){
      modal=document.createElement("div");modal.id="nexoAnswerOverview";modal.className="nexo-answer-overview";modal.setAttribute("role","dialog");modal.setAttribute("aria-modal","true");modal.setAttribute("aria-label","Resposta completa do NEXO AI");
      const panel=document.createElement("section");panel.className="nexo-answer-overview-panel";
      const head=document.createElement("header");head.className="nexo-answer-overview-head";
      const title=document.createElement("b");title.textContent="NEXO AI · Visão completa";
      const close=document.createElement("button");close.type="button";close.className="nexo-answer-overview-close";close.textContent="Fechar";close.addEventListener("click",()=>{modal.remove();document.body.classList.remove("nexo-answer-overview-open")});
      head.append(title,close);const content=document.createElement("div");content.className="nexo-answer-overview-content";
      panel.append(head,content);modal.append(panel);
      modal.addEventListener("click",ev=>{if(ev.target===modal){modal.remove();document.body.classList.remove("nexo-answer-overview-open")}});
      document.addEventListener("keydown",function closeOnEscape(ev){if(ev.key==="Escape"&&document.getElementById("nexoAnswerOverview")){document.getElementById("nexoAnswerOverview").remove();document.body.classList.remove("nexo-answer-overview-open");document.removeEventListener("keydown",closeOnEscape)}});
      document.body.append(modal);
    }
    const content=modal.querySelector(".nexo-answer-overview-content");content.replaceChildren();
    const clone=source.cloneNode(true);clone.classList.add("nexo-answer-overview-copy");
    const expand=clone.querySelectorAll(".nexo-answer-expand,.nexo-ai-panel-expand");expand.forEach(button=>button.remove());
    const sourceCharts=source.querySelectorAll(".nexo-ai-chart-open");
    clone.querySelectorAll(".nexo-ai-chart-open").forEach(button=>button.remove());
    content.append(clone);modal.classList.add("open");document.body.classList.add("nexo-answer-overview-open");
    modal.querySelector(".nexo-answer-overview-close").focus();
  }
  window.NexoResponseRenderer={appendMessage,openAnswerOverview};
})();