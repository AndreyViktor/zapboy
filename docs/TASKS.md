# Backlog executável da POC WhatsApp

Derivado do [roadmap](../02_Roadmap_POC_WhatsApp.md). Consultar também a [especificação](../01_POC_Integracao_WhatsApp.md) ao planejar cada tarefa. O escopo é validar conexão autônoma, resposta fixa e atendimento humano pelo mesmo número.

## Execução

As tarefas começam em TODO. O runner escolhe a primeira elegível na ordem da tabela, executa uma sessão por tarefa e exige DONE com evidências, commit local e árvore limpa antes de avançar. IN_PROGRESS interrompe a sequência. Uma tarefa BLOCKED não impede tarefas independentes; dependências continuam obrigatórias.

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
| T01a | DONE | — | Confirmar acessos | Criar app com caso de uso WhatsApp, selecionar a rota Independent Tech Provider, verificar a empresa e validar envio e recebimento no número de teste da Meta. Registrar App Review e autorização dos pilotos como gates posteriores. | Empresa aprovada pela Meta e mensagem de teste enviada e recebida. App Review fica para depois da demonstração da integração. Autorizações dos dois pilotos ficam para T06. |
| T01b | DONE | — | Publicar a base | Preparar a tela e o serviço local, configurar o túnel HTTPS do ngrok e verificar no app Meta o webhook, o OAuth e os URLs necessários. | Política e webhook acessíveis por HTTPS. Callback verificado pela Meta. OAuth com HTTPS, SDK JavaScript, domínio e URI autorizados. Tela com botão e estado inicial da conexão. |
| T02 | BLOCKED | T01a, T01b | Autorizar o número | Confirmar a v5 na conta e abrir o Embedded Signup. Validar a origem do evento e vincular código e sessão ao titular autenticado. [Guia da v5](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/version-5) | O titular escolhe o número existente. Cancelamento ou erro permitem nova tentativa com a conexão inativa. |
| T02s | BLOCKED | T01a, T01b | Validar resposta no número de teste | Usar o token e os IDs do número de teste já configurados no ambiente. Responder mensagens recebidas com um texto fixo e deduplicar eventos. | Uma mensagem recebida no número de teste recebe exatamente uma resposta automática; status e reenvios não geram resposta extra. |
| T03 | TODO | T02 | Ativar no servidor | Trocar o código, guardar o token criptografado e fora dos logs. Vincular portfólio, conta de mensagens e número à empresa. Inscrever o app nos webhooks da conta. Registrar o número apenas no fluxo padrão, quando exigido. | A conexão só aparece como ativa após validar permissões, inscrição, número e pagamento aplicável. |
| T04a | TODO | T03 | Enviar uma resposta fixa | Identificar o negócio pelo número, deduplicar pelo ID da mensagem recebida e responder pela Cloud API. | O webhook confirma a entrega. Repetir o evento gera zero respostas adicionais. |
| T04b | TODO | T04a | Assumir pelo celular | Ao receber `smb_message_echoes` de uma resposta humana, pausar apenas aquela conversa. Permitir retomada explícita. | A próxima mensagem fica para o titular. Depois da retomada, uma nova mensagem recebe uma resposta automática. |
| T05 | TODO | T03 | Tratar falhas e desligamento | Tratar cadastro interrompido, falha de pagamento e token revogado. Validar a empresa no servidor e permitir desconexão. | O estado indica a falha e bloqueia envios indevidos. Um titular só acessa sua conexão e conserva o número e a conta após desconectar. |
| T06 | TODO | T04a, T04b, T05 | Conduzir os pilotos externos | Observar os dois titulares, usando o número novo como controle. Enviar 10 textos a cada negócio com a automação ativa. Testar as falhas de T05, deixando revogação e desconexão por último. | Evidências anonimizadas registram resultados, etapas automáticas e manuais, ajuda da equipe, tempos e limitações no celular. |

## Orientações para o planejamento

- **T01a** concluída: app e caso de uso configurados, empresa verificada, rota Independent Tech Provider iniciada, envio e recebimento testados no número da Meta. App Review exige a demonstração da integração e permanece para etapa posterior. Autorização e elegibilidade dos números dos pilotos são gates de T06.
- **T03** inclui o procedimento de sincronização de coexistência descrito no roadmap. Usar dados de teste e registrar o resultado da recusa de compartilhamento do histórico.
- **T06** registra 10/10 respostas entregues por negócio, replay sem duplicatas, isolamento entre empresas, recuperação e pausa e retomada no celular. Medir o onboarding com meta de até 10 minutos por titular elegível e registrar esperas externas separadamente. Encerrar com GO, PIVOT, NO-GO ou decisão adiada, conforme os critérios do roadmap.

## Progresso

Antes de implementar cada tarefa, registrar aqui seu ID e um plano de 1 a 3 passos. Ao concluir, atualizar a tabela e anotar brevemente o resultado, a verificação realizada e eventuais bloqueios.

Para esta POC, usar a menor verificação suficiente para comprovar o aceite, incluindo testes manuais ou comandos pontuais. Criar testes automatizados somente quando exigidos pelo aceite ou necessários para cobrir um risco concreto. Os cenários de validação previstos nas tarefas continuam sendo os critérios para concluí-las.

### T01a · Confirmar acessos — concluída

Empresa verificada no painel Meta. App criado com o caso de uso Conectar no WhatsApp e rota Independent Tech Provider. O número de teste enviou e recebeu mensagem, com eventos de webhook de teste exibidos no painel. A análise do app ainda não foi enviada. Autorizações e elegibilidade dos pilotos externos ficam para T06.

### T01b · Publicar a base — concluída

1. Conferir o destino HTTPS e a configuração disponível para o app Meta. Escolher uma versão suportada da Graph API.
2. Implementar a tela de conexão, a política de privacidade, o callback de exclusão e o webhook. Documentar a configuração.
3. Validar as rotas e a assinatura pelo túnel ngrok, configurar as URLs no app Meta e verificar o webhook.

O serviço Node implementa o login do piloto, o estado inicial da conexão, a política, o callback de exclusão e o webhook. O SDK usa a Graph API `v27.0`. [Configuração da base](base-whatsapp.md)

Em 02/12/2026, uma execução HTTP em loopback confirmou a política pública, a tela protegida (`401` sem credencial) e o botão **Conectar WhatsApp** com estado **Inativa** após o login. O webhook devolveu o desafio literal (`200`), recusou o token errado (`403`), aceitou um POST assinado (`200`) e recusou o corpo alterado com a mesma assinatura (`403`). O callback de exclusão recusou um pedido inválido (`403`) e devolveu um comprovante consultável para o pedido assinado (`200`).

O ngrok CLI está autenticado e publica o servidor local. A política de privacidade e o webhook foram acessados pela URL HTTPS. A Meta aceitou e salvou o callback do webhook. Login OAuth do cliente e Web, HTTPS, modo estrito, OAuth em navegador incorporado e SDK JavaScript foram habilitados. O domínio ngrok, URI `/conexao` e URL `/exclusao` foram cadastrados. O modelo recomendado de configuração WhatsApp Embedded Signup foi criado. O App Review não foi enviado.

### T02 · Autorizar o número

1. Conferir a configuração disponível no piloto e os parâmetros oficiais do Embedded Signup v5 para o número existente.
2. Abrir o cadastro a partir da tela autenticada e associar o código e o evento de sessão ao titular, mantendo a conexão inativa.
3. Verificar a escolha do número e a nova tentativa após cancelamento ou erro. Registrar a evidência e as etapas que dependerem do titular.

Em 03/12/2026, o piloto passou a solicitar o Embedded Signup v5 com o ID de configuração do app. O servidor associa o código e os identificadores da sessão ao login em uma tentativa de uso único. O túnel HTTPS entregou o script publicado (`200`) com a inspeção local de requisições desativada.

Em loopback, com SDK e dados fictícios, o servidor aceitou o evento de coexistência e o código nas duas ordens (`204`). A tela ignorou um evento de outra origem. Cancelamento e erro descartaram o código e permitiram nova tentativa com a conexão **Inativa**. O servidor recusou reenvio (`409`), ausência de login (`401`) e origem HTTP divergente (`403`).

**Bloqueio.** Em 03/12/2026, o Embedded Signup retornou o erro `3441107`: o app parceiro ainda não está habilitado para conectar números registrados no WhatsApp Business. O número paraguaio não foi conectado. A análise do app aparecia como **Em análise** no painel. Retomar após liberação/configuração da Meta.

### T02s · Validar resposta no número de teste

1. Ligar as credenciais do número de teste, sem registrar tokens ou números em logs.
2. Responder a mensagens recebidas com uma resposta fixa e deduplicar pelo ID da mensagem.
3. Verificar status e reenvios, confirmar uma entrega real no número de teste e registrar a evidência.

Esta tarefa é uma trilha de desenvolvimento com os ativos de teste da Meta. Ela valida a resposta automática e o webhook, mas não substitui a autorização de um número empresarial em T02.

Em 03/12/2026, o webhook passou a responder “Recebemos sua mensagem de teste.” ao remetente de cada mensagem da WABA e do número configurados. A reserva do ID em disco evita duplicatas inclusive após reinício. Se o envio ficar sem confirmação da Meta, a reserva é mantida.

Com a Cloud API simulada, duas notificações simultâneas do mesmo ID produziram um envio. Um replay após recarregar o módulo, um status de entrega e um evento de outro número produziram zero envios adicionais. A Graph API confirmou a inscrição do app na WABA de teste e o campo `messages` ativo no callback servido pelo túnel HTTPS.

Na primeira tentativa, o webhook recebeu a mensagem, mas a Meta recusou a resposta com HTTP `400` e código `131030`. Depois, uma tentativa do número configurado como destinatário foi recusada com HTTP `401` e código `190`. O titular renovou o token; em 03/12/2026 a Graph API voltou a aceitá-lo e confirmou a inscrição do app na WABA de teste. A mensagem anterior já foi deduplicada; é necessária uma nova mensagem para validar a resposta automática com o token renovado.

**Plano da retomada com o token renovado**

1. Conferir o servidor do webhook, o túnel e os registros de envio e entrega desde a renovação.
2. Correlacionar uma mensagem real do destinatário autorizado com uma única resposta entregue e registrar o resultado junto à evidência existente de reenvios e status.

**Bloqueio.** Em 03/12/2026 às 11h17 (Brasília), o webhook recebeu uma nova mensagem no número de teste. As reservas passaram de duas para três. Com o token renovado, a Meta recusou a resposta com HTTP `400`, código `131030` (destinatário fora da lista permitida). O log registrou uma recusa, zero respostas aceitas e zero confirmações de entrega. Para retomar, enviar uma nova mensagem a partir de um telefone verificado na lista de destinatários desse número de teste.
