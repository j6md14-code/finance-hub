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
  function makeSingleExportPage(answer){
    // A captura é recomposta na largura real da foto 4:5, nunca na largura estreita do celular.
    const exportWidth=1024,exportHeight=1294;
    const page=document.createElement("div");
    page.className="nexo-export-single-page";
    page.style.cssText="position:fixed;left:-12000px;top:0;z-index:-1;box-sizing:border-box;width:1080px;height:1350px;min-height:1350px;max-height:1350px;overflow:hidden;background:#f5f6fb;padding:28px;color:#20243a;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif";
    const content=document.createElement("div");
    content.className="nexo-export-single-content";
    content.style.cssText="width:"+exportWidth+"px;max-width:none;transform-origin:top left;display:block;box-sizing:border-box";
    const exportStyles=document.createElement("style");
    exportStyles.textContent=`
      .nexo-export-single-page,.nexo-export-single-page *{box-sizing:border-box!important}
      .nexo-export-single-page .nexo-answer-overview-copy{display:block!important;width:100%!important;max-width:none!important;min-width:0!important;padding:18px!important;gap:12px!important;grid-template-columns:minmax(0,1fr)!important;align-self:stretch!important;justify-self:stretch!important}
      .nexo-export-single-page .nexo-answer-overview-copy>*,.nexo-export-single-page .nexo-answer-overview-copy>.nexo-ai-dashboard-overview{width:100%!important;max-width:none!important;min-width:0!important;grid-column:1/-1!important;justify-self:stretch!important;align-self:stretch!important}
      .nexo-export-single-page .nexo-ai-dashboard-overview{width:100%!important;max-width:none!important;min-width:0!important;padding:18px!important;gap:12px!important;grid-column:1/-1!important;justify-self:stretch!important}
      .nexo-export-single-page .nexo-ai-overview-metrics{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:10px!important}
      .nexo-export-single-page .nexo-ai-overview-metric{min-width:0!important;padding:12px!important}
      .nexo-export-single-page .nexo-ai-overview-metric strong{font-size:clamp(17px,2vw,22px)!important;white-space:nowrap!important;overflow-wrap:normal!important;letter-spacing:-.45px!important}
      .nexo-export-single-page .nexo-ai-overview-donut-wrap{grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr)!important;gap:18px!important}
      .nexo-export-single-page .nexo-ai-overview-donut{width:min(100%,190px)!important}
      .nexo-export-single-page .nexo-ai-overview-legend{min-width:0!important}
      .nexo-export-single-page .nexo-ai-overview-table-head,.nexo-export-single-page .nexo-ai-overview-row{grid-template-columns:minmax(0,1.6fr) minmax(110px,.7fr) minmax(120px,.8fr)!important;gap:10px!important;padding:9px 12px!important}
      .nexo-export-single-page .nexo-ai-overview-row-value,.nexo-export-single-page .nexo-ai-overview-row-meta>span{white-space:nowrap!important;font-variant-numeric:tabular-nums!important}
      .nexo-export-single-page .nexo-ai-overview-row-main strong{overflow-wrap:normal!important}
      .nexo-export-single-page .nexo-ai-chart{padding:12px!important}
      .nexo-export-single-page .nexo-ai-chart svg{max-height:250px!important}
      .nexo-export-single-page .nexo-ai-transaction-row{padding:8px 12px!important}
      .nexo-export-single-page .nexo-ai-transaction-side>strong{white-space:nowrap!important}
      .nexo-export-single-page .nexo-ai-metric strong{white-space:nowrap!important;overflow-wrap:normal!important;font-variant-numeric:tabular-nums!important}
      .nexo-export-single-page .nexo-ai-six-panel-grid{display:grid!important;width:100%!important;max-width:none!important;min-width:0!important;grid-template-columns:minmax(0,1fr)!important;gap:10px!important;grid-column:1/-1!important;justify-self:stretch!important}
      .nexo-export-single-page .nexo-answer-overview-copy.nexo-export-fill-height{display:flex!important;flex-direction:column!important;min-height:1258px!important;height:1258px!important;justify-content:flex-start!important}
      .nexo-export-single-page .nexo-answer-overview-copy.nexo-export-fill-height>.nexo-ai-six-panel-grid{display:flex!important;flex:1 1 auto!important;flex-direction:column!important;min-height:0!important;height:100%!important;gap:0!important}
      .nexo-export-single-page .nexo-answer-overview-copy.nexo-export-fill-height .nexo-ai-panel-card{display:flex!important;flex:1 1 auto!important;flex-direction:column!important;justify-content:flex-start!important;align-items:stretch!important;min-height:0!important;height:100%!important;gap:15px!important;padding:22px!important}
      .nexo-export-single-page .nexo-answer-overview-copy.nexo-export-fill-height .nexo-ai-panel-head{gap:14px!important}
      .nexo-export-single-page .nexo-answer-overview-copy.nexo-export-fill-height .nexo-ai-panel-identity{width:62px!important;height:62px!important;flex-basis:62px!important;font-size:30px!important}
      .nexo-export-single-page .nexo-answer-overview-copy.nexo-export-fill-height .nexo-ai-panel-heading b{font-size:29px!important}
      .nexo-export-single-page .nexo-answer-overview-copy.nexo-export-fill-height .nexo-ai-panel-heading small{font-size:15px!important}
      .nexo-export-single-page .nexo-answer-overview-copy.nexo-export-fill-height .nexo-ai-panel-metrics{gap:12px!important}
      .nexo-export-single-page .nexo-answer-overview-copy.nexo-export-fill-height .nexo-ai-panel-metric{min-height:116px!important;padding:15px!important;gap:8px!important}
      .nexo-export-single-page .nexo-answer-overview-copy.nexo-export-fill-height .nexo-ai-panel-metric small{font-size:15px!important}
      .nexo-export-single-page .nexo-answer-overview-copy.nexo-export-fill-height .nexo-ai-panel-metric strong{font-size:25px!important;letter-spacing:-.3px!important}
      .nexo-export-single-page .nexo-answer-overview-copy.nexo-export-fill-height .nexo-ai-panel-category-area{grid-template-columns:minmax(220px,.78fr) minmax(0,1.22fr)!important;gap:22px!important;min-height:285px!important}
      .nexo-export-single-page .nexo-answer-overview-copy.nexo-export-fill-height .nexo-ai-panel-donut{width:min(100%,238px)!important}
      .nexo-export-single-page .nexo-answer-overview-copy.nexo-export-fill-height .nexo-ai-panel-donut-center b{font-size:18px!important}
      .nexo-export-single-page .nexo-answer-overview-copy.nexo-export-fill-height .nexo-ai-panel-donut-center small{font-size:14px!important}
      .nexo-export-single-page .nexo-answer-overview-copy.nexo-export-fill-height .nexo-ai-panel-legend{gap:9px!important}
      .nexo-export-single-page .nexo-answer-overview-copy.nexo-export-fill-height .nexo-ai-panel-legend-row{grid-template-columns:13px minmax(0,1fr) auto!important;gap:9px!important;padding-bottom:7px!important;font-size:15px!important}
      .nexo-export-single-page .nexo-answer-overview-copy.nexo-export-fill-height .nexo-ai-panel-legend-row i{width:11px!important;height:11px!important}
      .nexo-export-single-page .nexo-answer-overview-copy.nexo-export-fill-height .nexo-ai-panel-legend-row b{font-size:15px!important}
      .nexo-export-single-page .nexo-answer-overview-copy.nexo-export-fill-height .nexo-ai-panel-rows{margin-top:0!important;padding-top:8px!important}
      .nexo-export-single-page .nexo-answer-overview-copy.nexo-export-fill-height .nexo-ai-panel-row{min-height:68px!important;padding:11px 0!important;gap:12px!important}
      .nexo-export-single-page .nexo-answer-overview-copy.nexo-export-fill-height .nexo-ai-panel-row-main>b{font-size:17px!important;line-height:1.3!important}
      .nexo-export-single-page .nexo-answer-overview-copy.nexo-export-fill-height .nexo-ai-panel-row-main>small{font-size:14px!important}
      .nexo-export-single-page .nexo-answer-overview-copy.nexo-export-fill-height .nexo-ai-panel-row-side>strong{font-size:17px!important}
      .nexo-export-single-page .nexo-answer-overview-copy.nexo-export-fill-height .nexo-ai-panel-row-side>small{font-size:13px!important}
      .nexo-export-single-page .nexo-answer-overview-copy.nexo-export-fill-height .nexo-ai-panel-status{font-size:11px!important;padding:4px 9px!important}
      .nexo-export-single-page .nexo-answer-overview-copy.nexo-export-fill-height .nexo-ai-panel-card>*{flex:0 0 auto!important}
      .nexo-export-single-page .nexo-ai-panel-card{display:block!important;width:100%!important;max-width:none!important;min-width:0!important;grid-column:1/-1!important;justify-self:stretch!important;box-sizing:border-box!important}
      .nexo-export-single-page .nexo-ai-panel-card{padding:11px!important;gap:8px!important}
    `;
    const clone=answer.cloneNode(true);
    clone.querySelectorAll(".nexo-answer-download,.nexo-ai-panel-more").forEach(node=>node.remove());
    clone.style.width=exportWidth+"px";
    clone.style.maxWidth="none";
    clone.style.margin="0";
    clone.style.flex="0 0 "+exportWidth+"px";
    clone.style.display="block";
    clone.style.gridTemplateColumns="minmax(0,1fr)";
    clone.style.alignSelf="stretch";
    clone.style.justifySelf="stretch";
    clone.style.boxSizing="border-box";
    const singlePanelGrid=clone.querySelector(".nexo-ai-six-panel-grid");
    if(singlePanelGrid&&singlePanelGrid.children.length===1){
      clone.classList.add("nexo-export-fill-height");
      clone.style.minHeight="1258px";
      clone.style.height="1258px";
      clone.style.display="flex";
      clone.style.flexDirection="column";
    }
    content.append(clone);page.append(exportStyles,content);document.body.append(page);
    // Aguarda o layout síncrono do clone em 1024 px antes de medir a altura natural.
    clone.getBoundingClientRect();
    const naturalWidth=Math.max(exportWidth,clone.scrollWidth,content.scrollWidth);
    const naturalHeight=Math.max(clone.scrollHeight,clone.getBoundingClientRect().height,content.scrollHeight);
    const scale=Math.min(1,exportHeight/Math.max(1,naturalHeight));
    content.style.transform="scale("+scale+")";
    content.style.marginLeft=Math.max(0,(exportWidth-(exportWidth*scale))/2)+"px";
    return {page,scale,naturalHeight,naturalWidth};
  }
  async function downloadAnswerImage(button,answer){
    const original=button.textContent;
    button.disabled=true;button.textContent="Preparando foto única…";
    let exportPage=null;
    try{
      const html2canvas=await loadHtml2Canvas();
      exportPage=makeSingleExportPage(answer);
      button.textContent="Gerando imagem…";
      const canvas=await html2canvas(exportPage.page,{backgroundColor:"#f5f6fb",scale:1.35,width:1080,height:1350,windowWidth:1080,useCORS:true,logging:false,scrollX:0,scrollY:0});
      const blob=await new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error("Falha ao gerar a imagem.")),"image/jpeg",0.94));
      const file=new File([blob],"nexo-resposta-"+new Date().toISOString().slice(0,10)+".jpg",{type:"image/jpeg"});
      if(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]})){
        button.textContent="Abrindo opções para salvar…";
        await navigator.share({files:[file],title:"Resposta do NEXO AI"});
        button.textContent="Foto pronta";
      }else{
        const url=URL.createObjectURL(file),link=document.createElement("a");
        link.href=url;link.download=file.name;document.body.append(link);link.click();link.remove();
        setTimeout(()=>URL.revokeObjectURL(url),30000);
        button.textContent="Foto baixada";
      }
      setTimeout(()=>{if(button.isConnected){button.textContent=original;button.disabled=false}},2500);
    }catch(error){
      if(error&&error.name==="AbortError"){button.textContent=original;button.disabled=false;return}
      button.textContent="Tentar novamente";button.disabled=false;
      console.error("NEXO AI image export:",error);
      window.alert("Não foi possível gerar a foto agora. Verifique sua conexão e tente novamente.");
    }finally{if(exportPage&&exportPage.page)exportPage.page.remove()}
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