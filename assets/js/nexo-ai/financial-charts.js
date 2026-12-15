(function(){
  const NS="http://www.w3.org/2000/svg";
  function svgEl(tag,attrs){const n=document.createElementNS(NS,tag);Object.entries(attrs||{}).forEach(([k,v])=>n.setAttribute(k,String(v)));return n}
  function shortLabel(value,max=12){const label=String(value||"");return label.length>max?label.slice(0,max-1).trimEnd()+"…":label}
  function buildSvg(c,data,expanded){
    const width=1000,height=expanded?430:250,pad=expanded?58:34,plotW=width-pad*2,plotH=height-(expanded?105:62);
    const values=data.flatMap(d=>[Number(d.value)||0,Number(d.income)||0,Number(d.expense)||0]);
    const max=Math.max(1,...values),svg=svgEl("svg",{viewBox:"0 0 "+width+" "+height,role:"img","aria-label":c.title||"Gráfico financeiro",preserveAspectRatio:"xMidYMid meet"});
    if(c.chartType==="doughnut"){
      const total=data.reduce((a,d)=>a+(Number(d.value)||0),0)||1;let offset=0;const radius=expanded?118:68,circumference=2*Math.PI*radius;
      const colors=["#6d8df5","#36b69a","#e6a44b","#a58be8","#e47e8c","#69b7d3"];
      const group=svgEl("g",{transform:"translate("+width/2+" "+(expanded?height/2:112)+") rotate(-90)"});
      data.forEach((d,i)=>{const length=(Number(d.value)||0)/total*circumference;group.append(svgEl("circle",{cx:0,cy:0,r:radius,fill:"none",stroke:colors[i%colors.length],"stroke-width":expanded?42:25,"stroke-dasharray":length+" "+(circumference-length),"stroke-dashoffset":-offset}));offset+=length});
      svg.append(group);
      return svg;
    }
    const bottom=plotH+12;
    svg.append(svgEl("line",{x1:pad,y1:bottom,x2:width-pad,y2:bottom,stroke:"currentColor","stroke-opacity":".18"}));
    if(c.chartType==="line"){
      const pts=data.map((d,i)=>[pad+(data.length===1?plotW/2:i*plotW/(data.length-1)),bottom-(Number(d.value)||0)/max*(plotH-18)]);
      svg.append(svgEl("polyline",{points:pts.map(p=>p.join(",")).join(" "),fill:"none",stroke:"var(--nexo-ai-accent)","stroke-width":expanded?6:4,"stroke-linecap":"round","stroke-linejoin":"round"}));
      pts.forEach(p=>svg.append(svgEl("circle",{cx:p[0],cy:p[1],r:expanded?8:5,fill:"var(--nexo-ai-accent)"})));
    }else{
      const step=plotW/data.length,barW=Math.min(expanded?58:38,step*.27);
      data.forEach((d,i)=>{
        const series=Number.isFinite(Number(d.income))||Number.isFinite(Number(d.expense))?[{key:"income",color:"#36b69a"},{key:"expense",color:"#6d8df5"}]:[{key:"value",color:"var(--nexo-ai-accent)"}];
        series.forEach((s,j)=>{const v=Number(d[s.key])||0,h=Math.abs(v)/max*(plotH-18),x=pad+i*step+step/2-(series.length*barW+(series.length-1)*5)/2+j*(barW+5),y=bottom-h;svg.append(svgEl("rect",{x,y,width:barW,height:h,rx:6,fill:s.color,opacity:.9}))});
      });
    }
    if(!expanded){
      data.forEach((d,i)=>{const x=pad+(i+.5)*plotW/data.length,t=svgEl("text",{x,y:height-14,"text-anchor":"middle",fill:"currentColor","font-size":12,opacity:.72});t.textContent=shortLabel(d.label,12);svg.append(t)});
    }
    if(c.chartType==="bar"&&data.some(d=>"income" in d)){const legend=svgEl("g",{});[["Receitas","#36b69a"],["Despesas","#6d8df5"]].forEach((x,i)=>{legend.append(svgEl("rect",{x:width-290+i*145,y:10,width:10,height:10,rx:2,fill:x[1]}));const t=svgEl("text",{x:width-274+i*145,y:20,fill:"currentColor","font-size":14});t.textContent=x[0];legend.append(t)});svg.append(legend)}
    return svg;
  }
  function render(c){
    const wrap=document.createElement("div");wrap.className="nexo-ai-chart";
    const title=document.createElement("b");title.className="nexo-ai-chart-title";title.textContent=c.title||"Análise";wrap.append(title);
    const data=(c.data||[]).slice(0,12);
    if(!data.length){const p=document.createElement("p");p.className="nexo-ai-muted";p.textContent="Não há dados suficientes para este gráfico.";wrap.append(p);return wrap}
    const svg=buildSvg(c,data,false);wrap.append(svg);
    const open=document.createElement("button");open.type="button";open.className="nexo-ai-chart-open";open.textContent="Ampliar gráfico e visualizar dados";open.setAttribute("aria-label","Abrir gráfico ampliado com dados detalhados");
    open.addEventListener("click",()=>{
      let modal=document.getElementById("nexoChartLightbox");
      if(!modal){
        modal=document.createElement("div");modal.id="nexoChartLightbox";modal.className="nexo-chart-lightbox";modal.setAttribute("role","dialog");modal.setAttribute("aria-modal","true");modal.setAttribute("aria-label","Gráfico financeiro ampliado");
        const panel=document.createElement("div");panel.className="nexo-chart-lightbox-panel";
        const head=document.createElement("div");head.className="nexo-chart-lightbox-head";
        const heading=document.createElement("b");heading.className="nexo-chart-lightbox-title";
        const close=document.createElement("button");close.type="button";close.className="nexo-chart-lightbox-close";close.textContent="Fechar";close.addEventListener("click",()=>{modal.classList.remove("open");document.body.classList.remove("nexo-chart-lightbox-open")});
        head.append(heading,close);const visual=document.createElement("div");visual.className="nexo-chart-lightbox-visual";
        const table=document.createElement("div");table.className="nexo-chart-lightbox-table";
        panel.append(head,visual,table);modal.append(panel);
        modal.addEventListener("click",ev=>{if(ev.target===modal){modal.classList.remove("open");document.body.classList.remove("nexo-chart-lightbox-open")}});
        document.addEventListener("keydown",function esc(ev){if(ev.key==="Escape"&&modal.classList.contains("open")){modal.classList.remove("open");document.body.classList.remove("nexo-chart-lightbox-open")}});
        document.body.append(modal);
      }
      modal.querySelector(".nexo-chart-lightbox-title").textContent=c.title||"Análise financeira";
      const visual=modal.querySelector(".nexo-chart-lightbox-visual");visual.replaceChildren(buildSvg(c,data,true));
      const table=modal.querySelector(".nexo-chart-lightbox-table");table.replaceChildren();
      data.forEach(d=>{
        const row=document.createElement("div");row.className="nexo-chart-lightbox-row";
        const name=document.createElement("span");name.textContent=String(d.label||"Categoria não informada");
        const value=document.createElement("b");value.textContent=("income" in d||"expense" in d)?("Receitas: "+window.NexoFormat.money(d.income||0)+" · Despesas: "+window.NexoFormat.money(d.expense||0)):window.NexoFormat.money(d.value||0);
        row.append(name,value);table.append(row);
      });
      modal.classList.add("open");document.body.classList.add("nexo-chart-lightbox-open");
      modal.querySelector(".nexo-chart-lightbox-close").focus();
    });
    wrap.append(open);
    if(c.chartType==="doughnut"){
      const legend=document.createElement("div");legend.className="nexo-ai-chart-legend";
      const colors=["#6d8df5","#36b69a","#e6a44b","#a58be8","#e47e8c","#69b7d3"];
      data.forEach((d,i)=>{const item=document.createElement("div");item.className="nexo-ai-chart-legend-item";const dot=document.createElement("span");dot.style.background=colors[i%colors.length];const label=document.createElement("span");label.textContent=String(d.label||"Categoria");const value=document.createElement("b");value.textContent=window.NexoFormat.money(d.value);item.append(dot,label,value);legend.append(item)});
      wrap.append(legend);
    }
    return wrap;
  }
  window.NexoFinancialCharts={render};
})();