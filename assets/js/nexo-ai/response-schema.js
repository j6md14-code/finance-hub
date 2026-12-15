(function(){
  const TYPES=new Set(["metric_grid","chart","progress","schedule","diagnosis","recommendation","projection","transaction_list","dashboard_overview"]);
  const CHARTS=new Set(["bar","line","doughnut"]);
  const numeric=v=>typeof v==="number"&&Number.isFinite(v);
  const text=v=>typeof v==="string"?v:String(v??"");
  function normalize(payload){
    if(!payload||typeof payload!=="object"||typeof payload.text!=="string"||!Array.isArray(payload.components))return null;
    const components=[];
    for(const raw of payload.components){
      if(!raw||!TYPES.has(raw.type))continue;
      const c={...raw};
      if(c.type==="metric_grid"){
        c.items=(Array.isArray(c.items)?c.items:[]).filter(x=>x&&typeof x.label==="string"&&numeric(x.value)).slice(0,4);
        if(!c.items.length)continue;
      }else if(c.type==="chart"){
        if(!CHARTS.has(c.chartType))continue;
        c.data=(Array.isArray(c.data)?c.data:[]).filter(x=>x&&typeof x.label==="string"&&(numeric(x.value)||numeric(x.income)||numeric(x.expense))).slice(0,12);
        if(!c.data.length)continue;
      }else if(c.type==="progress"){
        c.items=(Array.isArray(c.items)?c.items:[]).filter(x=>x&&typeof x.label==="string"&&numeric(x.percent)).slice(0,5);
        if(!c.items.length)continue;
      }else if(c.type==="schedule"){
        c.items=(Array.isArray(c.items)?c.items:[]).filter(x=>x&&typeof x.date==="string"&&typeof x.label==="string"&&numeric(x.value)).slice(0,10);
        if(!c.items.length)continue;
      }else if(c.type==="transaction_list"){
        c.title=text(c.title||"Lançamentos do período");
        c.items=(Array.isArray(c.items)?c.items:[]).filter(x=>x&&numeric(x.value)).map(x=>({...x,date:text(x.date),description:text(x.description||"Lançamento"),category:text(x.category||"Sem categoria")})); 
        c.total=numeric(c.total)?c.total:c.items.reduce((s,x)=>s+x.value,0);
        c.count=c.items.length;
        if(!c.items.length)continue;
      }else if(c.type==="dashboard_overview"){
        c.title=text(c.title||"Visão financeira");
        c.variant=text(c.variant||"overview");
        c.metrics=(Array.isArray(c.metrics)?c.metrics:[]).filter(x=>x&&typeof x.label==="string"&&numeric(x.value)).slice(0,3);
        c.rows=(Array.isArray(c.rows)?c.rows:[]).filter(x=>x&&numeric(x.value)).map(x=>({...x,title:text(x.title||"Registro financeiro"),subtitle:text(x.subtitle),date:text(x.date),status:text(x.status),note:text(x.note)}));
        c.categories=(Array.isArray(c.categories)?c.categories:[]).filter(x=>x&&typeof x.label==="string"&&numeric(x.value)).slice(0,12);
        c.emptyMessage=text(c.emptyMessage||"Não há registros disponíveis para este perfil.");
      }else{
        c.text=text(c.text);
        if(!c.text)continue;
      }
      components.push(c);
      if(components.length===6)break;
    }
    return {...payload,components};
  }
  function validate(payload){return normalize(payload)!==null;}
  window.NexoResponseSchema={validate,normalize};
})();