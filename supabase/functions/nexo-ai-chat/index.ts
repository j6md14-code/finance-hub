import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildFinancialContext, buildComponents } from "./financial-engine.ts";
import { createNexoResponse } from "./ai-orchestrator.ts";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body:any,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
Deno.serve(async(req)=>{
  if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
  if(req.method!=="POST")return json({error:"Método não permitido."},405);
  try{
    const auth=req.headers.get("Authorization");
    if(!auth?.startsWith("Bearer "))return json({error:"Autenticação obrigatória."},401);
    const supabaseUrl=Deno.env.get("SUPABASE_URL")!;
    const publishable=Deno.env.get("SUPABASE_ANON_KEY")||JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}").default;
    if(!publishable)return json({error:"Configuração do Supabase indisponível."},500);
    const userClient=createClient(supabaseUrl,publishable,{global:{headers:{Authorization:auth}},auth:{persistSession:false,autoRefreshToken:false}});
    const {data:userData,error:userError}=await userClient.auth.getUser();
    if(userError||!userData.user)return json({error:"Sessão inválida ou expirada."},401);
    const body=await req.json(),question=String(body.question||"").trim(),scope=String(body.scope||""),topic=String(body.topic||"");
    let timezone="America/Sao_Paulo";
    try{const requested=String(body.timezone||timezone);new Intl.DateTimeFormat("en-US",{timeZone:requested});timezone=requested}catch(_){}
    let conversationId=body.conversationId?String(body.conversationId):null;
    if(!question||question.length>2000)return json({error:"Pergunta vazia ou muito longa."},400);
    if(!["joao","laura","home"].includes(scope))return json({error:"Perfil financeiro inválido."},400);
    const apiKey=Deno.env.get("OPENAI_API_KEY");
    if(!apiKey)return json({error:"A integração está pronta, mas falta configurar o segredo OPENAI_API_KEY nas Edge Function Secrets do Supabase."},503);
    const {data:canAccess,error:accessError}=await userClient.rpc("finance_hub_can_access",{target_scope:scope});
    if(accessError||canAccess!==true)return json({error:"Você não tem permissão para consultar este perfil."},403);
    const scopes=scope==="home"?["home"]:[scope,"home"];
    const {data:rows,error:stateError}=await userClient.from("finance_hub_state").select("scope,payload").in("scope",scopes);
    if(stateError)return json({error:"Não foi possível consultar os dados financeiros."},500);
    const context=buildFinancialContext((rows||[]),scope,new Date(),timezone);
    const normalizedQuestion=question.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
    const has=(pattern:RegExp)=>pattern.test(normalizedQuestion);
    let listKind=
      topic==="settlements"||has(/\b(acerto|acertos|parcelas entre|joao e laura)\b/)?"settlements":
      has(/\b(recorrencia|recorrencias|recorrente|recorrentes)\b/)?"recurring":
      has(/\b(cartao|cartoes|fatura|faturas|credito)\b/)?"cards":
      has(/\b(contas bancarias|minhas contas|saldo.*conta|saldo bancario)\b/)?"accounts":
      has(/\b(pendente|pendentes|vencida|vencidas|em aberto|a vencer)\b/)?"pending":
      has(/\b(receita|receitas|recebi|recebimentos|entradas|ganhos|renda)\b/)?"income":
      has(/\b(despesa|despesas|gastei|gastos|saidas|saida|paguei|pagamentos|compras)\b/)?"expenses":
      has(/\b(patrimonio|ativos|bens cadastrados)\b/)?"assets":
      has(/\b(visao geral|panorama|analise completa|resumo geral|todas as minhas financas)\b/)?"overview":"";
    const normalizeLabel=(value:string)=>String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
    let responseContext=context;
    if(listKind==="expenses"){
      const matchedCategory=(context.facts.categories||[]).find((item:any)=>normalizeLabel(normalizedQuestion).includes(normalizeLabel(item.label)));
      if(matchedCategory){
        const filtered=(context.facts.expenseItems||[]).filter((item:any)=>normalizeLabel(item.category)===normalizeLabel(matchedCategory.label));
        const total=filtered.reduce((sum:number,item:any)=>sum+(Number(item.value)||0),0);
        responseContext={...context,facts:{...context.facts,expenseItems:filtered,expenseCount:filtered.length,monthlyExpenseTotal:total,categories:[{label:matchedCategory.label,value:total}],metrics:{...context.facts.metrics,expense:total}}};
      }
    }
    const focusedFacts=(()=>{
      const f=responseContext.facts, m=f.metrics||{};
      if(listKind==="expenses")return {period:f.period,today:f.today,expenseCount:f.expenseCount,monthlyExpenseTotal:f.monthlyExpenseTotal,expenseItems:f.expenseItems,categories:f.categories,metrics:{expense:m.expense}};
      if(listKind==="income")return {period:f.period,incomeCount:f.incomeCount,incomeItems:f.incomeItems,metrics:{income:m.income}};
      if(listKind==="pending")return {period:f.period,today:f.today,expenseItems:f.expenseItems,metrics:{pendingRecurring:m.pendingRecurring,pendingRecurringCount:m.pendingRecurringCount,pendingTransactionValue:m.pendingTransactionValue,pendingTransactionCount:m.pendingTransactionCount}};
      if(listKind==="accounts")return {metrics:{accountBalance:m.accountBalance},accountCount:context.raw.accounts.length};
      if(listKind==="cards")return {metrics:{cardUsed:m.cardUsed,cardLimit:m.cardLimit}};
      if(listKind==="recurring")return {period:f.period,metrics:{pendingRecurring:m.pendingRecurring,pendingRecurringCount:m.pendingRecurringCount}};
      if(listKind==="assets")return {metrics:{assetValue:m.assetValue},assetCount:context.raw.assets.length};
      if(listKind==="settlements")return {settlementItems:f.settlementItems};
      return f;
    })();
    const focusedCandidates:Record<string,string[]>={expenses:["dashboard_overview"],income:["dashboard_overview"],pending:["dashboard_overview"],accounts:["dashboard_overview"],cards:["dashboard_overview"],recurring:["dashboard_overview"],assets:["dashboard_overview"],settlements:["settlement_report"]};
    const availableComponents=listKind?([...((focusedCandidates[listKind]||[]))]):[...context.candidates];
    if(listKind==="overview")availableComponents.push("dashboard_overview");
    let history:any[]=[];
    if(conversationId){
      const {data:conversation,error}=await userClient.from("nexo_ai_conversations").select("id,scope").eq("id",conversationId).maybeSingle();
      if(error||!conversation||conversation.scope!==scope)return json({error:"Conversa não encontrada para este perfil."},404);
      const {data:historyRows}=await userClient.from("nexo_ai_messages").select("role,content").eq("conversation_id",conversationId).order("created_at",{ascending:false}).limit(10);
      history=(historyRows||[]).reverse().map((m:any)=>({role:m.role,content:m.content}));
    }
    const ai=await createNexoResponse(apiKey,question,focusedFacts,availableComponents,history);
    if(listKind&&listKind!=="settlements"&&!ai.componentTypes.includes("dashboard_overview"))ai.componentTypes.unshift("dashboard_overview");
    if(listKind==="settlements"&&!ai.componentTypes.includes("settlement_report"))ai.componentTypes.unshift("settlement_report");
    const components=buildComponents(ai.componentTypes,responseContext,listKind);
    for(const component of components){if(component.type==="diagnosis"&&ai.diagnosis)component.text=ai.diagnosis;if(component.type==="recommendation"&&ai.recommendation)component.text=ai.recommendation;}
    const response={schemaVersion:"1.0",intent:ai.intent,text:ai.text,components};
    if(!conversationId){
      const {data:conversation,error}=await userClient.from("nexo_ai_conversations").insert({user_id:userData.user.id,scope,title:question.slice(0,72)}).select("id").single();
      if(error||!conversation)return json({error:"Não foi possível iniciar o histórico da conversa."},500);
      conversationId=conversation.id;
    }
    const {error:userMessageError}=await userClient.from("nexo_ai_messages").insert({conversation_id:conversationId,role:"user",content:question});
    if(userMessageError)return json({error:"Não foi possível salvar sua pergunta."},500);
    const {error:saveError}=await userClient.from("nexo_ai_messages").insert({conversation_id:conversationId,role:"assistant",content:ai.text,response_json:response});
    await userClient.from("nexo_ai_conversations").update({updated_at:new Date().toISOString()}).eq("id",conversationId);
    if(saveError)return json({error:"A resposta foi gerada, mas não foi possível salvar o histórico."},500);
    return json({conversationId,response});
  }catch(error){console.error("nexo-ai-chat:",error);return json({error:error instanceof Error?error.message:"Erro interno ao processar a pergunta."},500)}
});