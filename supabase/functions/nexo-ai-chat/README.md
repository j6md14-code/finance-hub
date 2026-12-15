# NEXO AI — configuração

A Edge Function `nexo-ai-chat` utiliza a OpenAI Responses API com Structured Outputs.

## Segredos necessários

No Supabase Dashboard, abra **Project Settings → Edge Function Secrets** e configure:

- `OPENAI_API_KEY`: chave privada da API OpenAI.

A chave não deve ser adicionada ao frontend, ao GitHub ou a arquivos `.env` versionados.

Opcional:
- `NEXO_OPENAI_MODEL`: modelo compatível com Structured Outputs. O padrão atual é `gpt-4o-mini`.

## Implantação

A função requer JWT válido (`verify_jwt=true`) e consulta dados com o token do usuário, respeitando RLS. O histórico é armazenado em `nexo_ai_conversations` e `nexo_ai_messages`.

## Teste inicial

1. Configure `OPENAI_API_KEY` nas Edge Function Secrets.
2. Entre na aplicação com um usuário autorizado.
3. Envie uma pergunta como "Como está minha situação financeira neste mês?".
4. Confirme que a resposta apresenta texto e componentes visuais.
5. Faça logout/login e confirme o isolamento do histórico.
6. Troque o perfil e confirme que as conversas do perfil anterior não são reutilizadas.

Se a chave estiver ausente, a função retorna HTTP 503 sem expor ou solicitar credenciais no navegador.
