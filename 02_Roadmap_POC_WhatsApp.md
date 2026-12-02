# Roadmap da POC de integração com o WhatsApp

Validar se o titular conecta seu próprio número do WhatsApp Business sem intervenção técnica no Business Manager e continua atendendo pelo celular. Estimativa de **5 a 10 dias úteis de engenharia**, além das esperas externas. [Especificação da POC](01_POC_Integracao_WhatsApp.md)

## 1. Preparar o piloto

Iniciar T01a e T01b em paralelo. Usar contas de teste enquanto a Meta avalia o acesso externo.

| Tarefa | Ação mínima | Critério de conclusão |
|---|---|---|
| **T01a · Confirmar acessos** | Conferir app, portfólio e qualificação como Tech Provider ou Solution Partner. Iniciar a verificação da empresa e solicitar no App Review o acesso avançado a `whatsapp_business_management` e `whatsapp_business_messaging` assim que houver demonstração. | Pendências identificadas e dois pilotos externos autorizados pelos titulares, um com número existente elegível e não crítico, outro com número novo. |
| **T01b · Publicar a base** | Configurar Facebook Login for Business e fixar a versão da Graph API. Publicar em HTTPS a tela de login e conexão, a política de privacidade, o callback de exclusão e o webhook. | O usuário vê o botão **Conectar WhatsApp** e o estado da conexão. Webhook verificado pela Meta, assinatura inválida rejeitada e configuração documentada. |

## 2. Provar o fluxo com o número existente

Usar contatos e mensagens de teste. Cronometrar a conexão desde o primeiro clique do titular.

| Tarefa | Ação mínima | Critério de conclusão |
|---|---|---|
| **T02 · Autorizar o número** | Confirmar a v5 na conta e abrir o Embedded Signup. Validar a origem do evento e vincular código e sessão ao titular autenticado. [Guia da v5](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/version-5) | O titular escolhe o número existente. Cancelamento ou erro permitem nova tentativa com a conexão inativa. |
| **T03 · Ativar no servidor** | Trocar o código, guardar o token criptografado e fora dos logs. Vincular portfólio, conta de mensagens e número à empresa. Inscrever o app nos webhooks da conta. Registrar o número apenas no fluxo padrão, quando exigido. | A conexão só aparece como ativa após validar permissões, inscrição, número e pagamento aplicável. |
| **T04a · Enviar uma resposta fixa** | Identificar o negócio pelo número, deduplicar pelo ID da mensagem recebida e responder pela Cloud API. | O webhook confirma a entrega. Repetir o evento gera zero respostas adicionais. |
| **T04b · Assumir pelo celular** | Ao receber `smb_message_echoes` de uma resposta humana, pausar apenas aquela conversa. Permitir retomada explícita. | A próxima mensagem fica para o titular. Depois da retomada, uma nova mensagem recebe uma resposta automática. |

Na **T03**, a coexistência requer sincronização de contatos e histórico em até 24 horas. O titular recusa compartilhar o histórico no piloto. A plataforma solicita a sincronização e guarda apenas o resultado. [Guia de coexistência da Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/#synchronizing-whatsapp-business-app-data)

## 3. Testar os dois negócios e decidir

| Tarefa | Ação mínima | Critério de conclusão |
|---|---|---|
| **T05 · Tratar falhas e desligamento** | Tratar cadastro interrompido, falha de pagamento e token revogado. Validar a empresa no servidor e permitir desconexão. | O estado indica a falha e bloqueia envios indevidos. Um titular só acessa sua conexão e conserva o número e a conta após desconectar. |
| **T06 · Conduzir os pilotos externos** | Observar os dois titulares, usando o número novo como controle. Enviar 10 textos a cada negócio com a automação ativa. Testar as falhas de T05, deixando revogação e desconexão por último. | Evidências anonimizadas registram resultados, etapas automáticas e manuais, ajuda da equipe, tempos e limitações no celular. |

A meta secundária é **até 10 minutos por titular elegível**, do clique à conexão ativa, descontando as esperas externas registradas.

- **GO** — ambos conectam por conta própria, com **10/10 respostas entregues por negócio**, zero duplicatas em reenvio e zero cruzamentos entre empresas. Ambos passam nos testes de recuperação. No número existente, a resposta pelo celular pausa o bot e a retomada explícita funciona.
- **PIVOT** — o fluxo exige suporte pontual ou um parceiro oficial com custo aceitável.
- **NO-GO** — o piloto demonstra que a conexão autônoma ou o atendimento pelo celular é inviável para o público-alvo.
- **Decisão adiada** — a aprovação da Meta impede o teste externo. Registrar a pendência e a condição de retomada.
