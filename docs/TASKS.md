# Backlog executável da POC WhatsApp

Derivado do [roadmap](../02_Roadmap_POC_WhatsApp.md). Consultar também a [especificação](../01_POC_Integracao_WhatsApp.md) ao planejar cada tarefa. O escopo é validar conexão autônoma, resposta fixa e atendimento humano pelo mesmo número.

## Execução

As tarefas começam em TODO. O runner escolhe a primeira elegível na ordem da tabela, executa uma sessão por tarefa e exige DONE com evidências, commit local e árvore limpa antes de avançar. IN_PROGRESS ou BLOCKED interrompem a sequência.

T01a e T01b são independentes e podem ser preparadas em paralelo. T05 depende da conexão no servidor e pode ser antecipada após T03. A ordem padrão segue o roadmap.

Conferir a sequência completa com:

```bash
python3 scripts/run-codex-tasks.py --tasks T01a T01b T02 T03 T04a T04b T05 T06 --dry-run
```

Para executar somente a próxima tarefa:

```bash
python3 scripts/run-codex-tasks.py
```

## Tarefas

| ID | Estado | Dependências | Tarefa | Ação mínima | Critério de conclusão |
|---|---|---|---|---|---|
| T01a | BLOCKED | — | Confirmar acessos | Conferir app, portfólio e qualificação como Tech Provider ou Solution Partner. Iniciar a verificação da empresa e solicitar no App Review o acesso avançado a `whatsapp_business_management` e `whatsapp_business_messaging` assim que houver demonstração. | Pendências identificadas e dois pilotos externos autorizados pelos titulares, um com número existente elegível e não crítico, outro com número novo. |
| T01b | TODO | — | Publicar a base | Configurar Facebook Login for Business e fixar a versão da Graph API. Publicar em HTTPS a tela de login e conexão, a política de privacidade, o callback de exclusão e o webhook. | O usuário vê o botão **Conectar WhatsApp** e o estado da conexão. Webhook verificado pela Meta, assinatura inválida rejeitada e configuração documentada. |
| T02 | TODO | T01a, T01b | Autorizar o número | Confirmar a v5 na conta e abrir o Embedded Signup. Validar a origem do evento e vincular código e sessão ao titular autenticado. [Guia da v5](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/version-5) | O titular escolhe o número existente. Cancelamento ou erro permitem nova tentativa com a conexão inativa. |
| T03 | TODO | T02 | Ativar no servidor | Trocar o código, guardar o token criptografado e fora dos logs. Vincular portfólio, conta de mensagens e número à empresa. Inscrever o app nos webhooks da conta. Registrar o número apenas no fluxo padrão, quando exigido. | A conexão só aparece como ativa após validar permissões, inscrição, número e pagamento aplicável. |
| T04a | TODO | T03 | Enviar uma resposta fixa | Identificar o negócio pelo número, deduplicar pelo ID da mensagem recebida e responder pela Cloud API. | O webhook confirma a entrega. Repetir o evento gera zero respostas adicionais. |
| T04b | TODO | T04a | Assumir pelo celular | Ao receber `smb_message_echoes` de uma resposta humana, pausar apenas aquela conversa. Permitir retomada explícita. | A próxima mensagem fica para o titular. Depois da retomada, uma nova mensagem recebe uma resposta automática. |
| T05 | TODO | T03 | Tratar falhas e desligamento | Tratar cadastro interrompido, falha de pagamento e token revogado. Validar a empresa no servidor e permitir desconexão. | O estado indica a falha e bloqueia envios indevidos. Um titular só acessa sua conexão e conserva o número e a conta após desconectar. |
| T06 | TODO | T04a, T04b, T05 | Conduzir os pilotos externos | Observar os dois titulares, usando o número novo como controle. Enviar 10 textos a cada negócio com a automação ativa. Testar as falhas de T05, deixando revogação e desconexão por último. | Evidências anonimizadas registram resultados, etapas automáticas e manuais, ajuda da equipe, tempos e limitações no celular. |

## Orientações para o planejamento

- **T01a** registra os acessos disponíveis, as pendências e os pilotos autorizados. A submissão do App Review ocorre assim que a demonstração estiver disponível. A aprovação externa é necessária para T06. Registrar qualquer acesso ausente que impeça uma tarefa.
- **T03** inclui o procedimento de sincronização de coexistência descrito no roadmap. Usar dados de teste e registrar o resultado da recusa de compartilhamento do histórico.
- **T06** registra 10/10 respostas entregues por negócio, replay sem duplicatas, isolamento entre empresas, recuperação e pausa e retomada no celular. Medir o onboarding com meta de até 10 minutos por titular elegível e registrar esperas externas separadamente. Encerrar com GO, PIVOT, NO-GO ou decisão adiada, conforme os critérios do roadmap.

## Progresso

Antes de implementar cada tarefa, registrar aqui seu ID e um plano de 1 a 3 passos. Ao concluir, atualizar a tabela e anotar brevemente o resultado, a verificação realizada e eventuais bloqueios.

Para esta POC, usar a menor verificação suficiente para comprovar o aceite, incluindo testes manuais ou comandos pontuais. Criar testes automatizados somente quando exigidos pelo aceite ou necessários para cobrir um risco concreto. Os cenários de validação previstos nas tarefas continuam sendo os critérios para concluí-las.

### T01a · Confirmar acessos

Plano de execução

1. Conferir o acesso ao app e ao portfólio Meta, a qualificação como provedor e a situação da verificação da empresa e do App Review.
2. Conferir a autorização de cada titular e se os números atendem aos perfis dos dois pilotos.

A revisão dos arquivos listados por `git ls-files` encontrou apenas os requisitos dos pilotos na especificação e no roadmap. Para o número existente de WhatsApp Business, faltam a autorização do titular e a confirmação de que o número é elegível e não crítico. Para o número novo, falta a autorização do segundo titular.

Falta acesso autenticado ao painel da Meta nesta sessão para confirmar o app, o portfólio e a qualificação como Tech Provider ou Solution Partner, e para consultar ou iniciar a verificação da empresa. A solicitação de acesso avançado a `whatsapp_business_management` e `whatsapp_business_messaging` no App Review aguarda a demonstração prevista no projeto.
