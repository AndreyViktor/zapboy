# Roadmap da POC de integração com o WhatsApp

Validar se o titular conecta seu próprio número do WhatsApp Business sem intervenção técnica no Business Manager e continua atendendo pelo celular. Estimativa de **5 a 10 dias úteis de engenharia**, além das esperas externas. [Especificação da POC](01_POC_Integracao_WhatsApp.md)

## 1. Preparar o piloto

Iniciar T01a e T01b em paralelo. Usar contas de teste enquanto a Meta avalia o acesso externo.

| Tarefa | Ação mínima | Critério de conclusão |
|---|---|---|
| **T01a · Confirmar acessos** | Conferir app, portfólio e qualificação como Tech Provider ou Solution Partner. Iniciar a verificação da empresa e solicitar no App Review o acesso avançado a `whatsapp_business_management` e `whatsapp_business_messaging` assim que houver demonstração. | Pendências identificadas e dois pilotos externos autorizados pelos titulares, um com número existente elegível e não crítico, outro com número novo. |
| **T01b · Publicar a base** | Configurar Facebook Login for Business e fixar a versão da Graph API. Publicar em HTTPS a tela de login e conexão, a política de privacidade, o callback de exclusão e o webhook. | O usuário vê o botão **Conectar WhatsApp** e o estado da conexão. Webhook verificado pela Meta, assinatura inválida rejeitada e configuração documentada. |

## 2. Preparar o fluxo enquanto a Meta analisa o app

O Embedded Signup do número empresarial está bloqueado pelo erro `3441107` até a Meta liberar o app. Manter essa validação como pendência externa e avançar o código com respostas simuladas. Não marcar conexão real como validada.

| Tarefa | Ação mínima | Critério de conclusão |
|---|---|---|
| **T02 · Autorizar o número** | Confirmar a v5 na conta e abrir o Embedded Signup. Validar a origem do evento e vincular código e sessão ao titular autenticado. [Guia da v5](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/version-5) | O titular escolhe o número existente. Cancelamento ou erro permitem nova tentativa com a conexão inativa. |
| **T03 · Preparar ativação no servidor (sandbox)** | Isolar a troca de código, validação de ativos, credenciais e inscrição de webhook atrás de uma integração substituível. Implementar e verificar sucesso e falhas com respostas simuladas, sem usar credenciais reais. | A conexão simulada só fica pronta com permissões e ativos válidos; falhas mantêm estado inativo e segredos não aparecem nos logs. |
| **T04a · Enviar uma resposta fixa** | Identificar o negócio pelo número, deduplicar pelo ID da mensagem recebida e responder pela integração substituível. Verificar com API simulada. | Resposta simulada aceita; replay gera zero envios adicionais. |
| **T04b · Assumir pelo celular** | Implementar pausa e retomada por conversa ao receber `smb_message_echoes`; verificar com eventos simulados. Validar uso no celular após T03r. | Evento humano pausa a resposta automática apenas naquela conversa; retomada explícita permite nova resposta simulada. |
| **T03r · Validar ativação real após a Meta** | Após a liberação do App Review, trocar código real, vincular portfólio, conta e número, inscrever webhooks e verificar pagamento/elegibilidade. | O número empresarial real fica ativo somente após validação da Graph API e dos requisitos da Meta. |

Na **T03r**, após a liberação da Meta, a coexistência requer sincronização de contatos e histórico em até 24 horas. O titular recusa compartilhar o histórico no piloto. A plataforma solicita a sincronização e guarda apenas o resultado. [Guia de coexistência da Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/#synchronizing-whatsapp-business-app-data)

## 3. Testar os dois negócios e decidir

| Tarefa | Ação mínima | Critério de conclusão |
|---|---|---|
| **T05 · Tratar falhas e desligamento** | Simular cadastro interrompido, falha de pagamento e token revogado. Permitir desconexão autenticada e conservar IDs dos ativos. | O estado simulado indica a falha e bloqueia envios. Um titular só altera sua conexão; os ativos permanecem após desconectar. A validação real fica para T03r/T06. |
| **T06 · Conduzir os pilotos externos** | Após T03r, observar os dois titulares, usando o número novo como controle. Enviar 10 textos a cada negócio com a automação ativa. Testar as falhas de T05, deixando revogação e desconexão por último. | Evidências anonimizadas registram resultados, etapas automáticas e manuais, ajuda da equipe, tempos e limitações no celular. |

A meta secundária é **até 10 minutos por titular elegível**, do clique à conexão ativa, descontando as esperas externas registradas.

- **GO** — ambos conectam por conta própria, com **10/10 respostas entregues por negócio**, zero duplicatas em reenvio e zero cruzamentos entre empresas. Ambos passam nos testes de recuperação. No número existente, a resposta pelo celular pausa o bot e a retomada explícita funciona.
- **PIVOT** — o fluxo exige suporte pontual ou um parceiro oficial com custo aceitável.
- **NO-GO** — o piloto demonstra que a conexão autônoma ou o atendimento pelo celular é inviável para o público-alvo.
- **Decisão adiada** — a aprovação da Meta impede o teste externo. Registrar a pendência e a condição de retomada.
