# Backlog executável da POC WhatsApp

Derivado do [roadmap](../02_Roadmap_POC_WhatsApp.md). Consultar também a [especificação](../01_POC_Integracao_WhatsApp.md) ao planejar cada tarefa. O escopo é validar conexão autônoma, resposta fixa e atendimento humano pelo mesmo número.

## Execução

As tarefas começam em TODO. O runner escolhe a primeira elegível na ordem da tabela, executa uma sessão por tarefa e exige DONE com evidências, commit local e árvore limpa antes de avançar. IN_PROGRESS interrompe a sequência. Uma tarefa BLOCKED não impede tarefas independentes; dependências continuam obrigatórias.

A validação no Embedded Signup Sandbox (T02d) e a bancada da Cloud API (T02s) podem avançar enquanto o App Review segue em paralelo. T02, T03r e T06 cobrem a validação com números empresariais e titulares externos.

Conferir a sequência completa com:

```bash
python3 scripts/run-codex-tasks.py --dry-run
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
| T02s | DONE | T01a, T01b | Validar resposta no número de teste | Usar o token e os IDs do número de teste já configurados no ambiente. Responder mensagens recebidas com um texto fixo e deduplicar eventos. | Uma mensagem recebida no número de teste recebe exatamente uma resposta automática; status e reenvios não geram resposta extra. |
| T03 | DONE | T01a, T01b, T02s | Preparar ativação no servidor (sandbox) | Isolar troca de código, validação de ativos, armazenamento de credenciais e inscrição de webhook atrás de uma integração Meta substituível. Exercitar o fluxo com respostas simuladas, sem credenciais reais. | A conexão simulada só fica pronta com permissões e ativos válidos. Respostas incompletas ou falhas mantêm estado inativo; segredos não aparecem nos logs. |
| T03s | DONE | T01a, T01b, T03 | Integrar o Embedded Signup Sandbox oficial | Trocar o código no servidor, validar permissões e ativos, persistir a autorização por titular e tentar inscrever o webhook. Reusar o envio e o roteamento da Cloud API. | Os testes locais cobrem troca, rejeições, persistência, roteamento, desconexão e o caso de webhook indisponível no sandbox. |
| T02d | BLOCKED | T03s | Validar com o Embedded Signup Sandbox oficial | Resgatar a conta de sandbox com o desenvolvedor da Meta, concluir o cadastro e registrar o resultado da troca, dos vínculos e da inscrição. Tentar comunicação com o ativo do sandbox e repetir pelo número de teste da Cloud API quando necessário. | Evidências reais de onboarding e de comunicação identificam os ativos usados, o status de entrega e os limites do teste. Depende de acesso ao painel e de credenciais de teste válidas. |
| T03r | BLOCKED | T02, T03s | Validar ativação real após a Meta | Após a liberação do App Review, trocar código real, vincular portfólio, conta e número, inscrever webhooks e conferir pagamento/elegibilidade. | O número empresarial real fica ativo somente após validação da Graph API e dos requisitos da Meta. |
| T04a | DONE | T03 | Enviar uma resposta fixa | Identificar o negócio pelo número, deduplicar pelo ID da mensagem recebida e responder pela integração substituível. Validar com API simulada. | A integração simulada aceita a resposta e um replay gera zero envios adicionais. |
| T04b | DONE | T04a | Assumir pelo celular | Implementar pausa e retomada por conversa ao receber `smb_message_echoes`. Verificar com eventos simulados; validação no celular fica para T06. | O evento humano pausa a resposta automática apenas naquela conversa; retomada explícita permite nova resposta simulada. |
| T05 | DONE | T03 | Tratar falhas e desligamento | Simular cadastro interrompido, falha de pagamento e token revogado. Validar a empresa no servidor e permitir desconexão. | O estado simulado indica a falha e bloqueia envios indevidos. Um titular só acessa sua conexão e conserva ativos após desconectar. |
| T06 | TODO | T03r, T04a, T04b, T05 | Conduzir os pilotos externos | Após a ativação real, observar os dois titulares, usando o número novo como controle. Enviar 10 textos a cada negócio e testar as falhas, deixando revogação e desconexão por último. | Evidências anonimizadas registram resultados, etapas automáticas e manuais, ajuda da equipe, tempos e limitações no celular. |

## Orientações para o planejamento

- **T02s** tem evidência real histórica no número de teste da Cloud API. Uma repetição usa o roteiro da [base](base-whatsapp.md#validar-com-a-meta) e um token válido.
- **T02d** registra os resultados do Embedded Signup Sandbox e indica se a autorização e a comunicação usaram o mesmo par WABA/número. Os testes locais validam o código e as falhas simuladas.
- **T03r** mantém o gate de App Review para ativação comercial, incluindo elegibilidade, registro quando exigido, pagamento e sincronização de coexistência.
- **T06** registra 10/10 respostas entregues por negócio, replay sem duplicatas, isolamento, recuperação e pausa e retomada no celular. Medir a meta de até 10 minutos por titular elegível e manter a decisão comercial conforme o roadmap.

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

### T02 · Autorizar o número empresarial existente

1. Conferir a configuração disponível no piloto e os parâmetros oficiais do Embedded Signup v5 para o número existente.
2. Abrir o cadastro a partir da tela autenticada e associar o código e o evento de sessão ao titular, mantendo a conexão inativa.
3. Verificar a escolha do número e a nova tentativa após cancelamento ou erro. Registrar a evidência e as etapas que dependerem do titular.

Em 03/12/2026, o piloto passou a solicitar o Embedded Signup v5 com o ID de configuração do app. O servidor associa o código e os identificadores da sessão ao login em uma tentativa de uso único. O túnel HTTPS entregou o script publicado (`200`) com a inspeção local de requisições desativada.

Em loopback, com SDK e dados fictícios, o servidor aceitou o evento de coexistência e o código nas duas ordens (`204`). A tela ignorou um evento de outra origem. Cancelamento e erro descartaram o código e permitiram nova tentativa com a conexão **Inativa**. O servidor recusou reenvio (`409`), ausência de login (`401`) e origem HTTP divergente (`403`).

**Bloqueio.** Em 03/12/2026, o Embedded Signup retornou o erro `3441107`: o app parceiro ainda não está habilitado para conectar números registrados no WhatsApp Business. O número paraguaio não foi conectado. A análise do app aparecia como **Em análise** no painel. Retomar após liberação/configuração da Meta.

O bloqueio se aplica ao número empresarial existente. O sandbox oficial é acompanhado em T02d.

### T02s · Validar resposta no número de teste

1. Ligar as credenciais do número de teste, sem registrar tokens ou números em logs.
2. Responder a mensagens recebidas com uma resposta fixa e deduplicar pelo ID da mensagem.
3. Verificar status e reenvios, confirmar uma entrega real no número de teste e registrar a evidência.

Esta tarefa é uma trilha de desenvolvimento com os ativos de teste da Meta. Ela valida a resposta automática e o webhook, mas não substitui a autorização de um número empresarial em T02.

Em 03/12/2026, o webhook passou a responder “Recebemos sua mensagem de teste.” ao remetente de cada mensagem da WABA e do número configurados. A reserva do ID em disco evita duplicatas inclusive após reinício. Se o envio ficar sem confirmação da Meta, a reserva é mantida.

Com a Cloud API simulada, duas notificações simultâneas do mesmo ID produziram um envio. Um replay após recarregar o módulo, um status de entrega e um evento de outro número produziram zero envios adicionais. A Graph API confirmou a inscrição do app na WABA de teste e o campo `messages` ativo no callback servido pelo túnel HTTPS.

As primeiras respostas foram recusadas com HTTP `400`, código `131030`, porque o número recebido no webhook incluía um `9` adicional em relação ao número cadastrado como destinatário permitido na Meta. O titular cadastrou o número sem esse dígito extra e confirmou que a resposta automática “Recebemos sua mensagem de teste.” chegou ao WhatsApp. A entrada foi recebida pelo webhook e respondida pela Cloud API.

A validação simulada também confirmou deduplicação: notificações simultâneas e reenvios do mesmo ID, status de entrega e evento de outro número não geraram respostas adicionais. **T02s concluída para o número de teste.** Isso não remove o bloqueio T02 para conectar o número empresarial existente pelo Embedded Signup.

### T03s · Integrar o Embedded Signup Sandbox da Meta

1. Reutilizar a tentativa autenticada e trocar o código pela Graph API, validando permissões e vínculo com a conta e o número de sandbox.
2. Guardar a autorização no servidor por titular e usar o mesmo webhook e a mesma resposta fixa nos ativos de teste.
3. Conferir o comportamento local e registrar separadamente as evidências reais e as pendências de painel.

Em 12/12/2026, o Zapboy passou a trocar o código e consultar permissão e vínculo do número pela Graph API, guardar a autorização criptografada por titular e reutilizar o webhook e a resposta fixa. A interface distingue autorização de teste, inscrição confirmada, expiração e desconexão.

`node --test` passou em três cenários. O teste HTTP local com Graph simulada também confirmou autenticação, origem, assinatura, replay concorrente, persistência após reinício, isolamento da WABA e do número, correlação de entrega e desconexão. O adaptador simulado preexistente continuou executável. `node --check` e `git diff --check` passaram.

### T02d · Validar com o Embedded Signup Sandbox oficial

Em 12/12/2026, a consulta real à Graph API para a WABA de API Setup retornou HTTP `401`, código Graph `190`, com o token local. Permanecem pendentes o resgate da conta de sandbox, uma execução autenticada do onboarding e a nova rodada de mensagens e status após renovar o token de API Setup. A validação real desta rodada ficou pendente a pedido do titular. O teste real anterior de T02s permanece como evidência da bancada. [Roteiro de validação](base-whatsapp.md#validar-com-a-meta)

### T03 · Preparar ativação no servidor (sandbox)

1. Reutilizar a tentativa autenticada do cadastro e isolar as operações de ativação em um adaptador substituível.
2. Validar permissões e vínculos entre ativos, confirmar a inscrição de webhook e guardar a credencial simulada antes de indicar conexão pronta.
3. Exercitar sucesso, respostas incompletas e falhas com dados fictícios e conferir o estado e os logs.

Em 03/12/2026, o sandbox passou a ativar a conexão pela tentativa autenticada de `/conexao`. O adaptador confere as permissões e os vínculos dos ativos. Após confirmar a inscrição do webhook, guarda a credencial fictícia e os ativos em memória para o titular. [Como executar o sandbox](base-whatsapp.md#ativação-simulada)

Em loopback, cadastro incompleto (`400`) e portfólio divergente (`422`) mantiveram a conexão **Inativa**. O cadastro válido retornou `204` e a tela exibiu **Pronta (simulada)**. O reenvio retornou `409`. O servidor registrou apenas a porta.

Uma verificação pontual do adaptador confirmou o estado **Inativa** em seis casos, cobrindo troca de código incompleta, ausência de cada uma das duas permissões, número em outra conta, inscrição sem confirmação e falha ao guardar a credencial. O código e o token fictícios ficaram fora dos logs mesmo quando a exceção continha ambos.

O adaptador real para o ambiente oficial de teste fica em T03s. A ativação do número empresarial e o teste externo ficam em T03r e T06.

### T04a · Enviar uma resposta fixa

1. Localizar a conexão simulada pelo número recebido no webhook e conferir a conta vinculada.
2. Reutilizar a deduplicação e o texto fixo no envio pela integração substituível.
3. Verificar com dados fictícios que a integração aceita um envio e que o replay gera zero envios adicionais.

O webhook agora localiza a conexão simulada pelo par de IDs da conta e do número, usa a integração substituível para enviar a mesma resposta fixa e mantém a reserva de deduplicação em disco por número.

Verificação pontual em Node: ativei a conexão simulada, enviei duas vezes o mesmo webhook e confirmei uma chamada de envio; o replay não enviou novamente. **T04a concluída** para o adaptador simulado. A entrega real no número de teste foi comprovada em T02s. O cenário com número de cliente continua em T03r e T06.

### T04b · Assumir pelo celular

1. Tratar eventos `smb_message_echoes` e pausar a resposta automática pelo destinatário da conversa.
2. Expor uma retomada explícita, autenticada e limitada ao titular da conexão.
3. Verificar com eventos simulados que só a conversa pausada fica sem resposta e que a retomada permite responder novamente.

No sandbox, `smb_message_echoes` pausa a conversa indicada em `message_echoes[].to`. A página autenticada permite retomar informando o número; o servidor normaliza apenas a formatação e limita a retomada ao titular da conexão.

Verificação HTTP com webhooks assinados: após o eco humano, a conversa pausada não recebeu resposta, outra conversa continuou automática e, após retomada autenticada, a conversa voltou a responder. **T04b concluída para eventos simulados.** A validação real no WhatsApp Business fica para T06.

### T05 · Tratar falhas e desligamento

1. Expor estados simulados de cadastro interrompido, pagamento recusado e token revogado; impedir envios sem conexão pronta.
2. Permitir desconexão autenticada, removendo a credencial ativa e mantendo os IDs da conta e do número.
3. Conferir estados, isolamento por titular e desconexão com a integração simulada.

No sandbox, a página autenticada mostra os estados de cadastro interrompido, pagamento recusado, token revogado e desconexão. Falhas de pagamento/token invalidam a credencial simulada e a conexão deixa de ser encontrada pelo webhook. Desconectar remove a credencial ativa e preserva os identificadores dos ativos.

Verificação HTTP local: os três estados foram exibidos; o webhook deixou de responder após falha de pagamento ou token; desconexão retornou `204` e repetição `409`. Uma verificação com dois titulares confirmou que a desconexão preserva os ativos e não altera a conexão do outro. Credenciais fictícias não apareceram nos logs. **T05 concluída no adaptador simulado.** A prova de recuperação no piloto externo fica em T03r e T06.
