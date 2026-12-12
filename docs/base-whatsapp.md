# Base da integração WhatsApp

## Serviço

Execute `node --env-file=.env src/server.mjs` com Node.js 20 ou superior. A aplicação usa apenas módulos nativos. Crie `.env` local com as variáveis da tabela abaixo. `.env` está no `.gitignore`. Mantenha a senha, o segredo do app e o token de verificação fora do Git.

## Túnel HTTPS local com ngrok

Para a POC, não é necessário publicar em uma hospedagem. Instale e autentique a CLI do ngrok na máquina do desenvolvedor. Inicie o túnel para a porta local `3000` com a inspeção desativada para manter as credenciais e o código de autorização fora do histórico de requisições. Copie a origem HTTPS que o ngrok exibir e use-a em `PUBLIC_ORIGIN` ao iniciar o serviço. A origem encaminha as requisições da Meta para o servidor local enquanto o túnel e o servidor estiverem ativos. Se o endereço temporário mudar, atualize as URLs cadastradas no painel Meta.

```sh
ngrok http 3000 --inspect=false
```

Mantenha o token de autenticação da conta na configuração local da CLI. Não o coloque neste repositório nem compartilhe em capturas. Consulte [instalação e configuração oficiais do ngrok](https://ngrok.com/download/mac-os).

| Variável | Valor |
|---|---|
| `PUBLIC_ORIGIN` | Origem HTTPS pública do projeto, sem caminho. Para uso local, por exemplo, `http://127.0.0.1:3000`. |
| `META_APP_ID` | ID numérico do app Meta criado na T01a. |
| `META_CONFIG_ID` | ID numérico da configuração WhatsApp Embedded Signup do app. Habilita o cadastro na tela do piloto. |
| `META_GRAPH_VERSION` | Versão compartilhada pelo SDK e pelo servidor. O padrão é `v27.0`. |
| `META_SIGNUP_SANDBOX_WABA_ID` e `META_SIGNUP_SANDBOX_BUSINESS_ID` | ID da conta de mensagens e ID do portfólio da conta **resgatada em Partner Tools**. Habilitam o onboarding de teste pelo Zapboy. |
| `META_CONNECTIONS_DIR` | Diretório local privado da autorização criptografada. O padrão é `.meta-connections/`, ignorado pelo Git. |
| `META_ACTIVATION_SANDBOX` | O valor `1` executa a simulação local em uma instância separada. Execute o comando da seção [Ativação simulada](#ativação-simulada) sem carregar o arquivo `.env` da Meta. |
| `META_APP_SECRET` | Segredo desse app. Valida os webhooks e os pedidos de exclusão. |
| `WEBHOOK_VERIFY_TOKEN` | Token aleatório escolhido pelo operador. Usar o mesmo valor na verificação do painel Meta. |
| `META_TEST_ACCESS_TOKEN` | Token da Cloud API para responder pelo número de teste. Manter somente no ambiente local. |
| `META_TEST_PHONE_NUMBER_ID` e `META_TEST_WABA_ID` | IDs do número de teste e da conta WhatsApp Business à qual ele pertence. As três variáveis de teste juntas habilitam a resposta automática. |
| `POC_USER` e `POC_PASSWORD` | Usuário e senha de acesso à tela do piloto por autenticação HTTP Basic. |
| `HOST` e `PORT` | Endereço e porta internos. Os padrões são `127.0.0.1` e `3000`. |

Com ngrok, o túnel encaminha a origem HTTPS para a porta local do serviço e preserva o corpo das requisições. Configure os logs de acesso para omitir a query, os cabeçalhos de autenticação e o corpo das requisições.

Preserve o diretório local `.test-replies/` entre reinícios. Ele guarda um resumo do ID de cada mensagem antes do envio. Se a confirmação da Cloud API se perder, a reserva impede uma segunda resposta. O log associa a aceitação e a entrega por um resumo do ID da resposta.

## Ativação simulada

O comando abaixo inicia uma instância local da T03 com valores fictícios.

```sh
PORT=3001 PUBLIC_ORIGIN=http://127.0.0.1:3001 META_ACTIVATION_SANDBOX=1 \
META_APP_ID=1 META_APP_SECRET=app-ficticio WEBHOOK_VERIFY_TOKEN=verificacao-ficticia \
POC_USER=piloto POC_PASSWORD=senha-ficticia node src/server.mjs
```

Abra `http://127.0.0.1:3001/conexao`, entre como piloto e clique em **Simular ativação**. O servidor guarda a credencial fictícia e os ativos validados em memória, vinculados ao titular. Reiniciar a instância devolve a conexão ao estado **Inativa**.

Na instância simulada, um evento `smb_message_echoes` pausa a resposta automática para a conversa indicada. Na página `/conexao`, informe o número do contato e clique em **Retomar automação** para reativá-la explicitamente.

Na mesma página, é possível simular cadastro interrompido, falha de pagamento e token revogado. Após ativar, use **Desconectar** para remover a credencial fictícia; os IDs dos ativos permanecem no sandbox. Esses controles não chamam a Meta.

## Configuração no painel Meta

1. No app da T01a, em **Configurações básicas**, cadastre o domínio da hospedagem, a URL da política em `/privacidade` e o callback de exclusão em `/exclusao`. Use URLs absolutas sob `PUBLIC_ORIGIN`. O callback recebe o formulário `signed_request` e devolve `url` e `confirmation_code`. O link mostra o resultado ao titular. [Callback de exclusão da Meta](https://developers.facebook.com/documentation/development/create-an-app/app-dashboard/data-deletion-callback)
2. Em **Facebook Login for Business**, habilite o login OAuth de cliente e web, HTTPS, OAuth em navegador incorporado, modo estrito de redirecionamento e login com o SDK JavaScript. Cadastre o domínio na lista do SDK e a URL absoluta de `/conexao` nos redirecionamentos OAuth válidos. Em **Configurações**, crie ou selecione a configuração **WhatsApp Embedded Signup** e confira as permissões `whatsapp_business_management` e `whatsapp_business_messaging`. Guarde o ID da configuração para a T02. O SDK na tela usa a mesma versão da Graph API que o servidor. [Configuração do Login for Business](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/implementation/) · [Versões da Graph API](https://developers.facebook.com/docs/graph-api/guides/versioning)
3. Em **Casos de uso → Conectar no WhatsApp → Personalizar → Configuração**, informe a URL absoluta de `/webhook` e o valor de `WEBHOOK_VERIFY_TOKEN`. Clique em **Verificar e salvar**. Habilite o campo `messages` para entrada e status. Habilite `account_update` conforme o guia de Embedded Signup. Registre a confirmação do desafio no progresso. [Verificação do webhook pela Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/create-webhook-endpoint/)

## Validar com a Meta

**Development Mode** controla quem consegue abrir a integração com acesso padrão. Use uma conta com papel no app e conserve a configuração de publicação usada na análise. O **Embedded Signup Sandbox** provisiona ativos para testar o cadastro e o token. O número de teste de **API Setup** valida o tráfego com os destinatários autorizados. [Development Mode](https://developers.facebook.com/docs/apps/managing-development-cycle) · [Embedded Signup Sandbox](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/overview#sandbox-accounts) · [Cloud API de teste](https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started)

1. No painel, abra **WhatsApp → Quickstart → Partner Tools → Claim sandbox account**. Use **View in Business Settings** para identificar a WABA e o portfólio gerados. Preencha os dois IDs do Embedded Signup Sandbox no `.env`. Confira se `META_CONFIG_ID` é do mesmo app, com as permissões `whatsapp_business_management` e `whatsapp_business_messaging`. O desenvolvedor que resgatou a conta deve estar autenticado na Meta durante o cadastro.
2. Suba a versão atualizada do serviço na origem HTTPS cadastrada. Em `/conexao`, clique em **Conectar WhatsApp**, selecione os ativos do sandbox e clique em **Concluir**. O servidor troca o código, confere as permissões para a WABA, procura o número nessa conta e persiste a autorização. O portfólio é conferido contra o ID configurado. Os IDs WAAC, quando presentes, são metadados da sessão. O estado da tela indica se a inscrição do webhook foi confirmada.
3. No cartão do sandbox, cadastre um destinatário de teste. A Meta documenta o envio de teste para até cinco destinatários e a validade de 90 dias da conta. Envie uma primeira mensagem, responda pelo celular e confirme o recebimento da resposta fixa. No servidor, compare o identificador resumido de **Resposta automática aceita** com o de **Status da resposta**. Registre data, origem do ativo, recebimento e entrega, sem números ou credenciais.
4. Se o ciclo de comunicação do sandbox não estiver disponível, em **WhatsApp → API Setup** selecione o número de teste da Cloud API, gere um token atualizado e cadastre um destinatário. Preencha `META_TEST_ACCESS_TOKEN`, `META_TEST_WABA_ID` e `META_TEST_PHONE_NUMBER_ID` localmente. Confirme a inscrição do app nessa WABA e a assinatura de `messages`. Envie o modelo de teste pelo painel, responda do WhatsApp e registre a resposta e o status pelo Zapboy. Quando a WABA configurada for a mesma do sandbox, o webhook usa a autorização obtida no onboarding.

A autorização do sandbox é criptografada no servidor por app e titular. Preserve o diretório entre reinícios e autorize novamente após trocar o segredo do app. **Desconectar** remove a credencial local e preserva os IDs. A inscrição do app na Meta é administrada pelo painel. O servidor interrompe envios pelo sandbox se a autorização expirar ou se o envio retornar código Graph `190`. No número de API Setup, a renovação do token é feita pelo operador.

Para a etapa comercial, confirme o acesso avançado e a habilitação de coexistência no painel. Execute T03r para tratar registro quando aplicável, pagamento, elegibilidade e sincronização e execute T06 com os dois titulares externos. [App Review](https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review) · [Ativação para Tech Providers](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-customers-as-a-tech-provider)

Para conferir a rejeição de um evento com assinatura inválida, execute o comando contra a origem configurada. O resultado esperado é `403`.

```sh
curl -sS -o /dev/null -w '%{http_code}\n' -H 'Content-Type: application/json' \
  -H 'X-Hub-Signature-256: sha256=invalida' --data '{}' "$PUBLIC_ORIGIN/webhook"
```
