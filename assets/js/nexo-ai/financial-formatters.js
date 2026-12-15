(function(){
  const currency=new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"});
  const number=new Intl.NumberFormat("pt-BR",{maximumFractionDigits:1});
  function money(v){return currency.format(Number.isFinite(Number(v))?Number(v):0)}
  function percent(v){return number.format(Number.isFinite(Number(v))?Number(v):0)+"%"}
  function date(v){if(!v)return "Data não informada";const d=new Date(v+"T12:00:00");return Number.isNaN(d.getTime())?String(v):d.toLocaleDateString("pt-BR")}
  window.NexoFormat={money,percent,date};
})();