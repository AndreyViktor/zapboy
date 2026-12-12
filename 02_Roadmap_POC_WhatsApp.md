# Roadmap da POC de integração com o WhatsApp

Validar se o titular conecta seu próprio número do WhatsApp Business sem intervenção técnica no Business Manager e continua atendendo pelo celular. Estimativa de **5 a 10 dias úteis de engenharia**, além das esperas externas. [Especificação da POC](01_POC_Integracao_WhatsApp.md)

## 1. Preparar o piloto

Iniciar T01a e T01b em paralelo. Usar contas de teste enquanto a Meta avalia o acesso externo.

| Tarefa | Ação mínima | Critério de conclusão |
|---|---|---|
| **T01a · Confirmar acessos** | Conferir app, portfólio e qualificação como Tech Provider ou Solution Partner. Iniciar a verificação da empresa e solicitar no App Review o acesso avançado a `whatsapp_business_management` e `whatsapp_business_messaging` assim que houver demonstração. | Pendências identificadas e dois pilotos externos autorizados pelos titulares, um com número existente elegível e não crítico, outro com número novo. |
| **T01b · Publicar a base** | Configurar Facebook Login for Business e fixar a versão da Graph API. Publicar em HTTPS a tela de login e conexão, a política de privacidade, o callback de exclusão e o webhook. | O usuário vê o botão **Conectar WhatsApp** e o estado da conexão. Webhook verificado pela Meta, assinatura inválida rejeitada e configuração documentada. |

## 2. Validar em ambientes oficiais de teste

Development Mode restringe quem usa o app. O Embedded Signup Sandbox gera ativos próprios e um código trocável por token. A Cloud API oferece um número de teste para validar a comunicação com destinatários cadastrados. O passo a passo fica na [base](docs/base-whatsapp.md#validar-com-a-meta).

| Tarefa | Ação mínima | Critério de conclusão |
|---|---|---|
| **T02s · Validar a comunicação** | Usar a WABA e o número de teste da Cloud API. | Mensagem real recebida pelo webhook, resposta entregue e correlação de status. |
| **T03 e T03s · Ligar a ativação** | Reutilizar o cadastro v5 e verificar o token, as permissões e o vínculo do número. Persistir a autorização por titular e tentar inscrever o webhook. | Rejeições mantêm o envio desabilitado e a autorização validada permanece no servidor após reinício. |
| **T02d · Validar o onboarding oficial** | Resgatar o sandbox e concluir a autorização pelo Zapboy com a conta de desenvolvedor que o resgatou. Tentar comunicação com os mesmos ativos. | Evidência da autorização e do resultado da inscrição. Se o ciclo de mensagens depender de outro número de teste, registrar os pares usados. |
| **T04a, T04b e T05 · Cobrir resposta e recuperação** | Verificar resposta fixa, replay, desconexão, erros e pausa por conversa. | Os testes locais cobrem as falhas e a lógica de atendimento humano. T06 comprova coexistência com o celular. |

## 3. Validar com titulares externos após a liberação

| Tarefa | Ação mínima | Critério de conclusão |
|---|---|---|
| **T02 · Autorizar o número empresarial existente** | Retomar o Embedded Signup v5 com um titular externo e um número elegível. | A Meta aceita a seleção do número. Cancelamento ou erro permitem nova tentativa. |
| **T03r · Validar ativação comercial** | Vincular portfólio, conta e número, confirmar inscrição, pagamento e elegibilidade e registrar o número Cloud API padrão quando exigido. | A conexão comercial só fica ativa quando todos os requisitos aplicáveis forem cumpridos. |

Na **T03r**, após a liberação da Meta, a coexistência requer sincronização de contatos e histórico em até 24 horas. O titular recusa compartilhar o histórico no piloto. A plataforma solicita a sincronização e guarda apenas o resultado. [Guia de coexistência da Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/#synchronizing-whatsapp-business-app-data)

### Testar os dois negócios e decidir

| Tarefa | Ação mínima | Critério de conclusão |
|---|---|---|
| **T06 · Conduzir os pilotos externos** | Após T03r, observar os dois titulares, usando o número novo como controle. Enviar 10 textos a cada negócio com a automação ativa. Testar as falhas de T05, deixando revogação e desconexão por último. | Evidências anonimizadas registram resultados, etapas automáticas e manuais, ajuda da equipe, tempos e limitações no celular. |

A meta secundária é **até 10 minutos por titular elegível**, do clique à conexão ativa, descontando as esperas externas registradas.

- **GO** — ambos conectam por conta própria, com **10/10 respostas entregues por negócio**, zero duplicatas em reenvio e zero cruzamentos entre empresas. Ambos passam nos testes de recuperação. No número existente, a resposta pelo celular pausa o bot e a retomada explícita funciona.
- **PIVOT** — o fluxo exige suporte pontual ou um parceiro oficial com custo aceitável.
- **NO-GO** — o piloto demonstra que a conexão autônoma ou o atendimento pelo celular é inviável para o público-alvo.
- **Decisão adiada** — a aprovação da Meta impede o teste externo. Registrar a pendência e a condição de retomada.
