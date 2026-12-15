(function(){
  const C=window.NexoFinancialComponents;
  function renderComponent(c,expanded=false){
    switch(c.type){
      case "metric_grid":return C.metricGrid(c);
      case "chart":return window.NexoFinancialCharts.render(c);
      case "progress":return C.progress(c);
      case "schedule":return C.schedule(c);
      case "transaction_list":return C.transactionList(c);
      case "dashboard_overview":return C.dashboardOverview(c,expanded);
      case "diagnosis":return C.note(c,"diagnosis");
      case "recommendation":return C.note(c,"recommendation");
      case "projection":return C.note(c,"projection");
      default:return null;
    }
  }
  function appendRichText(target,value){
    const tokens=String(value||"").split(/(\*\*[^*]+\*\*|\n)/g);
    tokens.forEach(token=>{
      if(!token)return;
      if(token==="\n"){target.append(document.createElement("br"));return;}
      if(token.startsWith("**")&&token.endsWith("**")){const strong=document.createElement("strong");strong.textContent=token.slice(2,-2);target.append(strong);return;}
      target.append(document.createTextNode(token));
    });
  }
  function renderPayload(target,payload,expanded=false){
    const components=Array.isArray(payload.components)?payload.components:[];
    if(components.length){components.forEach(c=>{const node=renderComponent(c,expanded);if(node)target.append(node)})}
    else{const body=document.createElement("div");body.className="nexo-ai-answer-text";appendRichText(body,payload.text||"Não foi possível montar a resposta.");target.append(body)}
  }
  function appendMessage(log,role,payload){
    const bubble=document.createElement("div");bubble.className="nexo-chat-message "+(role==="user"?"user":"assistant");
    if(role==="assistant"){
      const label=document.createElement("b");label.textContent="NEXO AI";bubble.append(label);
      const content=document.createElement("div");content.className="nexo-answer-content nexo-ai-visual-content";
      if(Array.isArray(payload.components)&&payload.components.length)bubble.classList.add("has-visual-components");
      renderPayload(content,payload,false);bubble.append(content);
      const expand=document.createElement("button");expand.type="button";expand.className="nexo-answer-expand";expand.textContent="Visualizar resposta completa";
      bubble.__nexoPayload=payload;expand.addEventListener("click",()=>openAnswerOverview(bubble));bubble.append(expand);
    }else bubble.textContent=String(payload);
    log.append(bubble);log.scrollTop=log.scrollHeight;return bubble;
  }

  function loadHtml2Canvas(){
    if(window.html2canvas)return Promise.resolve(window.html2canvas);
    if(window.__nexoHtml2CanvasPromise)return window.__nexoHtml2CanvasPromise;
    window.__nexoHtml2CanvasPromise=new Promise((resolve,reject)=>{
      const script=document.createElement("script");
      script.src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";
      script.onload=()=>window.html2canvas?resolve(window.html2canvas):reject(new Error("Biblioteca de imagem indisponível."));
      script.onerror=()=>reject(new Error("Não foi possível carregar o recurso de geração da imagem."));
      document.head.append(script);
    });
    return window.__nexoHtml2CanvasPromise;
  }
  function createExportPage(){
    const page=document.createElement("div");
    page.className="nexo-export-page";
    page.style.cssText="position:absolute;left:-100000px;top:0;z-index:-1;box-sizing:border-box;width:800px;height:1000px;min-height:1000px;max-height:1000px;overflow:hidden;background:#fff;padding:26px;color:#20243a;display:flex;flex-direction:column;";
    return page;
  }
  function makeExportPages(answer){
    const pages=[];
    const cards=Array.from(answer.querySelectorAll(".nexo-ai-panel-card"));
    if(cards.length){
      cards.forEach(card=>{
        const sourceRows=card.querySelector(".nexo-ai-panel-rows");
        const rows=sourceRows?Array.from(sourceRows.children).filter(node=>node.classList.contains("nexo-ai-panel-row")):[];
        const makeCard=(continued)=>{
          const clone=card.cloneNode(true);
          const table=clone.querySelector(".nexo-ai-panel-rows");
          if(table)table.replaceChildren();
          if(continued){
            const head=clone.querySelector(".nexo-ai-panel-head");
            Array.from(clone.children).forEach(child=>{if(child!==head&&child!==table)child.remove()});
            if(head){const note=document.createElement("small");note.className="nexo-export-continuation";note.textContent="Continuação";head.append(note)}
            if(table)clone.append(table);
          }
          return {clone,table};
        };
        let current=createExportPage(),built=makeCard(false);
        current.append(built.clone);
        document.body.append(current);
        if(!rows.length){
          pages.push(current);return;
        }
        let count=0;
        rows.forEach(row=>{
          const copy=row.cloneNode(true);
          built.table&&built.table.append(copy);
          if(current.scrollHeight>current.clientHeight&&built.table&&built.table.children.length>1){
            copy.remove();
            pages.push(current);current.remove();
            current=createExportPage();built=makeCard(true);current.append(built.clone);document.body.append(current);
            built.table&&built.table.append(row.cloneNode(true));
          }
          count++;
        });
        if(built.table&&!built.table.children.length&&sourceRows)built.table.append(sourceRows.cloneNode(true));
        pages.push(current);current.remove();
      });
      return pages;
    }
    const nodes=Array.from(answer.children);
    let page=createExportPage(),content=document.createElement("div");
    content.style.cssText="display:flex;flex-direction:column;gap:18px;width:100%";
    page.append(content);document.body.append(page);
    nodes.forEach(node=>{
      const copy=node.cloneNode(true);content.append(copy);
      if(page.scrollHeight>page.clientHeight&&content.children.length>1){
        copy.remove();pages.push(page);page.remove();
        page=createExportPage();content=document.createElement("div");
        content.style.cssText="display:flex;flex-direction:column;gap:18px;width:100%";
        page.append(content);document.body.append(page);content.append(node.cloneNode(true));
      }
    });
    pages.push(page);return pages;
  }
  async function downloadAnswerImage(button,answer){
    const original=button.textContent;
    button.disabled=true;button.textContent="Preparando fotos…";
    let pages=[];
    try{
      const html2canvas=await loadHtml2Canvas();
      pages=makeExportPages(answer);
      const files=[];
      for(let i=0;i<pages.length;i++){
        button.textContent="Gerando foto "+(i+1)+"/"+pages.length+"…";
        const canvas=await html2canvas(pages[i],{backgroundColor:"#ffffff",scale:1.35,width:800,height:1000,windowWidth:800,useCORS:true,logging:false,scrollX:0,scrollY:0});
        const blob=await new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error("Falha ao gerar a imagem.")),"image/jpeg",0.94));
        files.push(new File([blob],"nexo-resposta-"+String(i+1).padStart(2,"0")+"-de-"+String(pages.length).padStart(2,"0")+".jpg",{type:"image/jpeg"}));
      }
      if(navigator.share&&navigator.canShare&&navigator.canShare({files})){
        button.textContent="Abrindo opções para salvar…";
        await navigator.share({files,title:"Resposta do NEXO AI"});
        button.textContent=files.length>1?"Fotos prontas":"Foto pronta";
      }else{
        files.forEach(file=>{
          const url=URL.createObjectURL(file),link=document.createElement("a");
          link.href=url;link.download=file.name;document.body.append(link);link.click();link.remove();
          setTimeout(()=>URL.revokeObjectURL(url),30000);
        });
        button.textContent=files.length>1?"Fotos baixadas":"Foto baixada";
      }
      setTimeout(()=>{if(button.isConnected){button.textContent=original;button.disabled=false}},2500);
    }catch(error){
      if(error&&error.name==="AbortError"){button.textContent=original;button.disabled=false;return}
      button.textContent="Tentar novamente";button.disabled=false;
      console.error("NEXO AI image export:",error);
      window.alert("Não foi possível gerar as fotos agora. Verifique sua conexão e tente novamente.");
    }finally{pages.forEach(page=>page.remove())}
  }
  function openAnswerOverview(source){
    const payload=source&&source.__nexoPayload||null;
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
    const full=document.createElement("div");full.className="nexo-answer-overview-copy nexo-ai-visual-content";
    if(payload)renderPayload(full,payload,true);else renderPayload(full,{text:"Não foi possível recuperar os dados desta resposta.",components:[]},true);
    content.append(full);
    let download=content.querySelector(".nexo-answer-download");
    if(!download){
      download=document.createElement("button");download.type="button";download.className="nexo-answer-download";
      download.textContent="⇩  Baixar resposta como imagem";
      content.append(download);
    }
    download.onclick=()=>downloadAnswerImage(download,full);
    modal.classList.add("open");document.body.classList.add("nexo-answer-overview-open");modal.querySelector(".nexo-answer-overview-close").focus();
  }
  window.NexoResponseRenderer={appendMessage,openAnswerOverview};
})();