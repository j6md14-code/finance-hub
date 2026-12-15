const ALLOWED=new Set(["metric_grid","category_chart","trend_chart","balance_metrics","progress","schedule","projection","diagnosis","recommendation","settlement_report","transaction_list","dashboard_overview"]);
export function validateIntentResult(value:any,candidates:string[]){
  if(!value||typeof value.text!=="string"||typeof value.intent!=="string"||!Array.isArray(value.componentTypes))throw new Error("Resposta da IA inválida.");
  const allowed=new Set(candidates);
  const componentTypes=value.componentTypes.filter((x:string)=>ALLOWED.has(x)&&allowed.has(x));
  return {text:value.text.slice(0,5000),intent:value.intent,componentTypes:[...new Set(componentTypes)].slice(0,5),diagnosis:typeof value.diagnosis==="string"?value.diagnosis.slice(0,1200):"",recommendation:typeof value.recommendation==="string"?value.recommendation.slice(0,1200):""};
}