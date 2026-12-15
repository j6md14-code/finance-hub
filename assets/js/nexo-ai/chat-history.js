(function(){
  async function refresh(){
    const ctx=window.NexoAIGetContext&&window.NexoAIGetContext(),select=document.getElementById("nexoConversationSelect");
    if(!ctx||!ctx.userId||!select)return;
    const {data,error}=await ctx.client.from("nexo_ai_conversations").select("id,title").eq("scope",ctx.scope).order("updated_at",{ascending:false}).limit(20);
    if(error)return;
    const previous=window.NexoAIConversationId||"";
    select.replaceChildren(new Option("Nova conversa",""));
    (data||[]).forEach(c=>select.add(new Option(c.title||"Conversa",c.id)));
    if(previous&&[...select.options].some(o=>o.value===previous))select.value=previous;
  }
  async function open(id){
    const ctx=window.NexoAIGetContext&&window.NexoAIGetContext(),log=document.getElementById("chatLog");
    if(!ctx||!log||!id){window.NexoAIConversationId=null;log.replaceChildren();return}
    const {data:rows,error}=await ctx.client.from("nexo_ai_messages").select("role,content,response_json").eq("conversation_id",id).order("created_at",{ascending:true}).limit(100);
    if(error)return;
    window.NexoAIConversationId=id;log.replaceChildren();
    (rows||[]).forEach(m=>window.NexoResponseRenderer.appendMessage(log,m.role,m.role==="assistant"?(m.response_json||{text:m.content,components:[]}):m.content));
    log.scrollTop=log.scrollHeight;
  }
  function init(){
    const select=document.getElementById("nexoConversationSelect"),button=document.getElementById("nexoNewChat");
    if(select)select.addEventListener("change",()=>open(select.value));
    if(button)button.addEventListener("click",()=>{window.NexoAIConversationId=null;if(select)select.value="";const log=document.getElementById("chatLog");if(log)log.replaceChildren()});
    refresh();
  }
  window.NexoAIHistory={refresh,open,init};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();