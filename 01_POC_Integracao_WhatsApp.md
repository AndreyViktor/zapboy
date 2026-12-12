# POC — Integração com a Meta

PROJETO  /  WHATSAPP PARA PEQUENOS NEGÓCIOS

*Especificação técnica • v0.2*

## 1. Hipótese e objetivo

Validar se um microempresário consegue conectar seu próprio WhatsApp Business a uma plataforma SaaS sem um técnico configurar manualmente cada conta no Business Manager. O resultado será uma decisão de prosseguir, ajustar ou interromper o projeto — não um chatbot comercial pronto.

Hipótese: o Embedded Signup oficial permite que a plataforma automatize as etapas posteriores à autorização do titular, mantendo a conta e o número sob propriedade do cliente. O cenário prioritário é conectar um número já usado no celular, via Coexistence.

## 2. Escopo mínimo

- Página web com autenticação simples, botão Conectar WhatsApp e estado da conexão; sem LLM, cobrança, CRM ou painel completo.

- Backend com troca de código, armazenamento seguro de credenciais, associação dos ativos ao cliente, inscrição nos webhooks e envio/recebimento de mensagem de teste.

- Resposta fixa a uma mensagem recebida e teste de atendimento humano no celular pelo mesmo número; sem dados reais de consumidores.

## 3. Pré-requisitos e dependências

- Portfólio empresarial e app Meta próprios; configuração Facebook Login for Business, domínio HTTPS, política de privacidade, callback de exclusão e webhook público.

- Iniciar o processo de Tech Provider, verificação da empresa, App Review e acesso avançado às permissões exigidas, incluindo whatsapp_business_management e whatsapp_business_messaging; confirmar os requisitos no painel. Coexistence exige qualificação como Tech Provider ou Solution Partner \[1–3\].

- Dois negócios de teste autorizados, incluindo um número de WhatsApp Business elegível e não crítico. Testar com contas externas à equipe quando houver acesso; sandbox sozinho não valida onboarding comercial.

- Stack sugerida: Next.js/TypeScript, backend Node, PostgreSQL, armazenamento de segredos e logs estruturados; n8n é opcional e não necessário para a POC.

## 4. Implementação e sequência

Enquanto o App Review estiver pendente, validar a integração real em dois ambientes oficiais. Usar o Embedded Signup Sandbox para autorização, troca do código e vínculo de ativos. Tentar o ciclo de mensagens com os ativos de sandbox e usar separadamente o número de teste da Cloud API quando necessário. Registrar por ativo a evidência de cada etapa. O App Review segue em paralelo e condiciona a validação com clientes externos.

### T01 — Preparar a integração

Configurar o aplicativo, HTTPS, webhook (desafio de verificação e validação de assinatura), permissões, logs e fluxo de login. Usar Embedded Signup v5, documentado em 20/10/2026; confirmar disponibilidade na conta e fixar uma versão suportada da Graph API \[1–3\].

### T02 — Conectar um negócio

O titular autentica sua conta Meta, aceita os termos, seleciona ou cria um portfólio e confirma o número. O front recebe o código de autorização e o evento de sessão; valida origem e vincula a sessão ao usuário. Tratar cancelamento e erro sem marcar conexão ativa.

### T03 e T03s — Preparar ativação no servidor

Reutilizar a interface de ativação para trocar o código, confirmar permissões e vínculo do número à conta no sandbox oficial, armazenar a autorização por titular e tentar a inscrição do webhook. Usar o adaptador simulado em verificações locais. A validação autenticada no painel e no Zapboy é acompanhada em T02d.

### T03r — Validar ativação real após a Meta

Trocar o código por token de negócio no servidor; verificar escopo e ativos. Persistir business_id, phone_number_id, messaging_account_ids e is_on_biz_app, com primary_waac_ids quando disponíveis. A versão 5 substitui waba_id no evento de sessão; armazenar IDs sem confundir portfólio, conta e número.

Registrar o número somente no fluxo Cloud API padrão, quando exigido; na coexistência ele já está registrado. Inscrever o app nos webhooks da conta de mensagens. Verificar pagamento, elegibilidade e situação do número antes de ativar. O cliente pode precisar inserir a forma de pagamento \[1–3\].

### T04 — Implementar mensagens e coexistência

Usar a resposta fixa, a deduplicação e o roteamento por conta e número no ambiente oficial de teste. Conferir os estados de envio e entrega pelos webhooks. Verificar o controle de pausa e retomada com eventos simulados e confirmar o uso no celular em T06. Manter a importação de histórico desabilitada por padrão.

### T05 — Robustez e desligamento

Simular token revogado, erro de pagamento, webhook repetido, cadastro interrompido e desconexão. Desativar o bot sem excluir os ativos do cliente. A validação de credenciais e ativos reais continua em T03r.

## 5. Plano de testes e decisão

A validação técnica em teste exige onboarding no sandbox oficial, troca e armazenamento da autorização, envio e recebimento reais, resposta fixa do Zapboy e status correspondente. Registrar o resultado das verificações locais e as limitações. Se os ativos forem diferentes, registrar as duas evidências separadamente e reservar a validação ponta a ponta no mesmo número para o ambiente que a suportar.

### Pilotos externos

- P0 — Onboarding: executar com número novo e, principalmente, número existente elegível; registrar todas as etapas, tempo e intervenções manuais. Se acesso externo estiver bloqueado, marcar como pendente, não aprovado.

- P0 — Mensagens: 10 testes receptivos por negócio, com confirmação de recebimento e entrega; zero cruzamentos de dados entre empresas e zero duplicações no teste de replay.

- P0 — Handoff: enviar resposta humana no celular, confirmar pausa do bot e retomada controlada; validar as alterações e limitações do aplicativo após conexão.

- P0 — Recuperação: cancelar onboarding, revogar autorização, repetir webhook e desconectar; o status deve refletir a realidade e impedir envios indevidos.

- P1 — Experiência: meta proposta de até 10 minutos de onboarding por cliente elegível, sem configuração manual de BM por nossa equipe; excluir esperas externas da métrica, mas registrá-las.

GO: todos os P0 aprovados em contas externas e coexistência funcional; pendências administrativas com caminho resolvido. PIVOT: fluxo exige suporte pontual ou provedor oficial parceiro, com custo aceitável. NO-GO: onboarding independente ou uso simultâneo do celular inviável para o público-alvo. Bloqueio de aprovação da Meta implica decisão adiada, não falha técnica demonstrada.

## 6. Entregáveis e esforço

Repositório mínimo, instruções de configuração, registros de testes anonimizados, matriz de etapas automáticas/manuais, relatório de limitações e decisão GO/PIVOT/NO-GO. Estimativa: 5–10 dias úteis de engenharia, sem contar espera por acessos, revisão ou verificação da Meta. O [backlog](docs/TASKS.md#progresso) reúne as evidências de execução.

### Referências oficiais consultadas em 12/12/2026

\[1\] Meta — Embedded Signup: https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/overview

\[2\] Meta — Embedded Signup v5: https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/version-5

\[3\] Meta — Coexistence: https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users

\[4\] WhatsApp — Política de mensagens: https://business.whatsapp.com/policy

\[5\] Meta — App Review: https://developers.facebook.com/docs/whatsapp/solution-providers/app-review/sample-submission/

\[6\] Meta — Cloud API de teste: https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started
