(function(){
  let busy=false;
  async function send(){
    if(busy)return;
    const input=document.getElementById("chatInput"),log=document.getElementById("chatLog");
    if(!input||!log)return;
    const question=input.value.trim();if(!question)return;
    const context=window.NexoAIGetContext?window.NexoAIGetContext():null;
    if(!context||!context.userId){window.NexoResponseRenderer.appendMessage(log,"assistant",{text:"Entre na sua conta para utilizar a inteligência financeira do NEXO.",components:[]});return}
    window.NexoResponseRenderer.appendMessage(log,"user",question);input.value="";
    busy=true;input.disabled=true;
    const pending=window.NexoResponseRenderer.appendMessage(log,"assistant",{text:"Estou analisando seus dados financeiros…",components:[]});
    try{
      const {data,error}=await context.client.functions.invoke("nexo-ai-chat",{body:{question,scope:context.scope,timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||"America/Sao_Paulo",topic:/acerto|acertos|joão e laura|joao e laura/i.test(question)?"settlements":"",conversationId:window.NexoAIConversationId||null}});
      if(error)throw error;
      const normalized=data&&data.response&&window.NexoResponseSchema.normalize(data.response);
      if(!normalized)throw new Error("O NEXO não retornou uma resposta em formato reconhecível.");
      pending.remove();window.NexoResponseRenderer.appendMessage(log,"assistant",normalized);
      if(data.conversationId)window.NexoAIConversationId=data.conversationId;if(window.NexoAIHistory)await window.NexoAIHistory.refresh();
    }catch(error){
      pending.remove();
      window.NexoResponseRenderer.appendMessage(log,"assistant",{text:"Não consegui concluir a análise agora. O chat anterior continua preservado. Detalhe: "+(error&&error.message?error.message:"falha de comunicação"),components:[]});
    }finally{busy=false;input.disabled=false;input.focus()}
  }
  window.NexoAIChat={send};
})();