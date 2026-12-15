(function(){
  const TYPES=new Set(["metric_grid","chart","progress","schedule","diagnosis","recommendation","projection"]);
  const CHARTS=new Set(["bar","line","doughnut"]);
  function validate(payload){
    if(!payload||typeof payload!=="object"||typeof payload.text!=="string"||!Array.isArray(payload.components))return false;
    if(payload.components.length>6)return false;
    return payload.components.every(c=>c&&TYPES.has(c.type)&&
      (c.type!=="chart"||CHARTS.has(c.chartType))&&
      (c.type!=="metric_grid"||Array.isArray(c.items))&&
      (c.type!=="progress"||Array.isArray(c.items))&&
      (c.type!=="schedule"||Array.isArray(c.items))&&
      (c.type!=="chart"||Array.isArray(c.data)));
  }
  window.NexoResponseSchema={validate};
})();