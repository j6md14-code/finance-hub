(function(){
  const TYPES=new Set(["metric_grid","chart","progress","schedule","diagnosis","recommendation","projection","transaction_list","dashboard_overview"]);
  const CHARTS=new Set(["bar","line","doughnut"]);
  const numeric=v=>typeof v==="number"&&Number.isFinite(v);
  function validate(payload){
    if(!payload||typeof payload!=="object"||typeof payload.text!=="string"||!Array.isArray(payload.components)||payload.components.length>6)return false;
    return payload.components.every(c=>{
      if(!c||!TYPES.has(c.type))return false;
      if(c.type==="metric_grid")return Array.isArray(c.items)&&c.items.length<=4&&c.items.every(x=>x&&typeof x.label==="string"&&numeric(x.value));
      if(c.type==="chart")return CHARTS.has(c.chartType)&&Array.isArray(c.data)&&c.data.length<=12&&c.data.every(x=>x&&typeof x.label==="string"&&(numeric(x.value)||numeric(x.income)||numeric(x.expense)));
      if(c.type==="progress")return Array.isArray(c.items)&&c.items.length<=5&&c.items.every(x=>x&&typeof x.label==="string"&&numeric(x.percent));
      if(c.type==="schedule")return Array.isArray(c.items)&&c.items.length<=10&&c.items.every(x=>x&&typeof x.date==="string"&&typeof x.label==="string"&&numeric(x.value));
      if(c.type==="transaction_list")return typeof c.title==="string"&&Array.isArray(c.items)&&c.items.every(x=>x&&typeof x.date==="string"&&typeof x.description==="string"&&typeof x.category==="string"&&numeric(x.value));
      if(c.type==="dashboard_overview")return typeof c.title==="string"&&typeof c.variant==="string"&&Array.isArray(c.metrics)&&c.metrics.length<=3&&Array.isArray(c.rows)&&Array.isArray(c.categories);
      return typeof c.text==="string";
    });
  }
  window.NexoResponseSchema={validate};
})();