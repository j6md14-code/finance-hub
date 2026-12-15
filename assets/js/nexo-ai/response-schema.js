(function(){
  const TYPES=new Set(["metric_grid","chart","progress","schedule","diagnosis","recommendation","projection","transaction_list","dashboard_overview"]);
  const text=v=>typeof v==="string"?v:String(v??"");
  const num=v=>Number.isFinite(Number(v))?Number(v):null;
  function normalize(payload){
    if(!payload||typeof payload!=="object"||Array.isArray(payload))return null;
    const answerText=typeof payload.text==="string"?payload.text:(typeof payload.answer==="string"?payload.answer:(typeof payload.message==="string"?payload.message:""));
    if(!answerText.trim())return null;
    const components=[];
    const incoming=Array.isArray(payload.components)?payload.components:[];
    for(const raw of incoming){
      if(!raw||typeof raw!=="object"||!TYPES.has(raw.type))continue;
      const c={...raw};
      if(c.type==="metric_grid"){
        c.items=(Array.isArray(c.items)?c.items:[]).filter(x=>x&&text(x.label).trim()&&num(x.value)!==null).slice(0,4).map(x=>({...x,label:text(x.label),value:num(x.value)}));
        if(!c.items.length)continue;
      }else if(c.type==="chart"){
        c.chartType=["bar","line","doughnut","pie"].includes(c.chartType)?c.chartType:"bar";
        c.data=(Array.isArray(c.data)?c.data:[]).filter(x=>x&&text(x.label).trim()&&[x.value,x.income,x.expense].some(v=>num(v)!==null)).slice(0,12).map(x=>({...x,label:text(x.label),...(num(x.value)!==null?{value:num(x.value)}:{}),...(num(x.income)!==null?{income:num(x.income)}:{}),...(num(x.expense)!==null?{expense:num(x.expense)}:{})}));
        if(!c.data.length)continue;
      }else if(c.type==="progress"){
        c.items=(Array.isArray(c.items)?c.items:[]).filter(x=>x&&text(x.label).trim()&&num(x.percent)!==null).slice(0,5).map(x=>({...x,label:text(x.label),percent:num(x.percent)}));
        if(!c.items.length)continue;
      }else if(c.type==="schedule"){
        c.items=(Array.isArray(c.items)?c.items:[]).filter(x=>x&&text(x.date).trim()&&text(x.label).trim()&&num(x.value)!==null).slice(0,10).map(x=>({...x,date:text(x.date),label:text(x.label),value:num(x.value)}));
        if(!c.items.length)continue;
      }else if(c.type==="transaction_list"){
        c.title=text(c.title||"Lançamentos do período");
        c.items=(Array.isArray(c.items)?c.items:[]).filter(x=>x&&num(x.value)!==null).map(x=>({...x,value:num(x.value),date:text(x.date),description:text(x.description||x.title||"Lançamento"),category:text(x.category||"Sem categoria"),status:text(x.status)})).slice(0,100);
        c.total=num(c.total)!==null?num(c.total):c.items.reduce((s,x)=>s+x.value,0);
        c.count=c.items.length;
        if(!c.items.length)continue;
      }else if(c.type==="dashboard_overview"){
        c.title=text(c.title||"Visão financeira");c.variant=text(c.variant||"overview");
        c.metrics=(Array.isArray(c.metrics)?c.metrics:[]).filter(x=>x&&text(x.label).trim()&&num(x.value)!==null).slice(0,4).map(x=>({...x,label:text(x.label),value:num(x.value)}));
        c.rows=(Array.isArray(c.rows)?c.rows:[]).filter(x=>x&&num(x.value)!==null).slice(0,100).map(x=>({...x,value:num(x.value),title:text(x.title||x.description||"Registro financeiro"),subtitle:text(x.subtitle),date:text(x.date),status:text(x.status),note:text(x.note)}));
        c.categories=(Array.isArray(c.categories)?c.categories:[]).filter(x=>x&&text(x.label).trim()&&num(x.value)!==null).slice(0,12).map(x=>({...x,label:text(x.label),value:num(x.value)}));
        c.emptyMessage=text(c.emptyMessage||"Não há registros disponíveis para este perfil.");
        c.panels=(Array.isArray(c.panels)?c.panels:[]).slice(0,6).map(p=>({
          ...p,id:text(p.id),title:text(p.title||"Resumo financeiro"),subtitle:text(p.subtitle),
          icon:text(p.icon||"✦"),
          metrics:(Array.isArray(p.metrics)?p.metrics:[]).filter(x=>x&&text(x.label).trim()&&num(x.value)!==null).slice(0,3).map(x=>({...x,label:text(x.label),value:num(x.value)})),
          categories:(Array.isArray(p.categories)?p.categories:[]).filter(x=>x&&text(x.label).trim()&&num(x.value)!==null).slice(0,8).map(x=>({...x,label:text(x.label),value:num(x.value)})),
          rows:(Array.isArray(p.rows)?p.rows:[]).filter(x=>x&&num(x.value)!==null).slice(0,100).map(x=>({...x,value:num(x.value),title:text(x.title||x.description||"Registro financeiro"),subtitle:text(x.subtitle),date:text(x.date),status:text(x.status),note:text(x.note)})),
          emptyMessage:text(p.emptyMessage||"Nenhum registro cadastrado.")
        }));
        if(!c.metrics.length&&!c.rows.length&&!c.categories.length&&!c.panels.length)continue;
      }else{
        c.text=text(c.text||c.description||c.message);
        if(!c.text)continue;
      }
      components.push(c);if(components.length===8)break;
    }
    return {...payload,text:answerText,components};
  }
  function validate(payload){return normalize(payload)!==null;}
  window.NexoResponseSchema={validate,normalize};
})();