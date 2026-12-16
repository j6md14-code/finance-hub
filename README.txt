NEXO — Gestão Financeira Integrada
===================================

ESTADO DO PROJETO
-----------------
O NEXO está em desenvolvimento e ainda não está aprovado para entrega.
A branch main não deve ser considerada validada apenas porque a aplicação
abre no navegador. A revisão visual em desktop e os testes funcionais finais
precisam ser concluídos antes da liberação.

ARQUITETURA ATUAL
-----------------
- Aplicação web/PWA servida a partir de index.html.
- Interface e lógica principal concentradas em index.html.
- Módulos do NEXO AI em assets/js/nexo-ai/.
- Autenticação real via Supabase Auth.
- Autorização de perfis via public.finance_hub_members.
- Dados financeiros sincronizados em public.finance_hub_state, separados
  nos escopos joao, laura e home.
- Histórico do NEXO AI em nexo_ai_conversations e nexo_ai_messages.
- Edge Function nexo-ai-chat executa a integração com a OpenAI no backend.

PALETA VISUAL
-------------
A direção aprovada para o modo escuro é preto neutro com verde vivo como
cor de destaque. Os grandes fundos e cartões devem permanecer pretos/
neutros. O verde deve ser usado em ações primárias, estados positivos,
indicadores e detalhes — não como uma combinação de superfícies verde-
escuras e verde-claras.

MÓDULOS PRESENTES NO CÓDIGO
---------------------------
- Início / dashboard
- Lançamentos
- Contas e cartões
- Contas recorrentes
- Planejamento, orçamentos e metas
- Patrimônio
- Gestão imobiliária
- Área profissional
- Nossa Casa
- Acertos
- Relatórios
- NEXO AI
- Configurações e navegação Mais

SEGURANÇA E DADOS
-----------------
- Não remover, zerar ou substituir registros existentes durante auditorias.
- Não modificar credenciais, secrets ou configurações de autenticação sem
  autorização específica.
- Não alterar tabelas, funções ou políticas compartilhadas com outros
  módulos do mesmo projeto Supabase sem análise de impacto.
- Testes de escrita devem usar dados de teste controlados e identificáveis.

NOTIFICAÇÕES — SITUAÇÃO VERIFICADA EM 16/12/2026
-----------------------------------------------
O contador exibido no sino da interface representa itens pendentes dentro
do aplicativo. Ele não comprova o funcionamento de notificações Push.
Na auditoria, as Edge Functions nexo-push-send e nexo-push-scheduler
responderam com HTTP 410 informando que o Push está desativado; as tabelas
nexo_push_subscriptions e nexo_push_notifications não existem no schema
public e não foi encontrado agendamento NEXO no pg_cron. Portanto, Push
não deve ser anunciado como funcional.

LIMITAÇÕES DE VALIDAÇÃO
----------------------
A auditoria estática do código e do Supabase não substitui testes reais de
interface em desktop/mobile, testes de navegação, formulários, cálculos,
persistência, permissões, atualização de página, sessões simultâneas e
cenários de falha de rede. Esses testes ainda precisam ser executados antes
de qualquer declaração de conclusão.

PUBLICAÇÃO
----------
A branch main permanece separada da branch de auditoria
audit/nexo-pro-2026-12-16. Não publique a branch de auditoria em produção
antes da revisão visual e da validação funcional final.
