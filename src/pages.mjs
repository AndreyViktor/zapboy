function page(title, content) {
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} · Zapboy</title>
  <style>
    :root { font-family: Inter, system-ui, sans-serif; color: #17342b; background: #f4f7f5; }
    body { max-width: 34rem; margin: 10vh auto; padding: 0 1rem; }
    main { padding: clamp(1.5rem, 5vw, 3rem); background: white; border: 1px solid #d5dfd9; border-radius: 1rem; }
    h1 { margin-top: 0; line-height: 1.15; }
    p { line-height: 1.55; }
    a { color: #145840; }
    .action, button { display: inline-block; padding: .7rem 1rem; border: 0; border-radius: .4rem; font: inherit; }
    .action { background: #145840; color: white; text-decoration: none; }
    button:disabled { background: #e5ebe7; color: #48594f; }
    footer { margin-top: 1.5rem; }
  </style>
</head>
<body>
  <main><h1>${title}</h1>${content}</main>
  <footer><a href="/privacidade">Política de privacidade</a></footer>
</body>
</html>`;
}

export const loginPage = page("Acesso ao Zapboy", `
  <p>Entre com as credenciais do piloto para ver a conexão do WhatsApp.</p>
  <a class="action" href="/conexao">Entrar</a>`);

export function connectionPage(appId, configId, attemptId, {
  sandboxSignup, ready, status = "inactive", sandboxEnabled = false, officialSandbox = false,
  apiTestConfigured = false, graphVersion,
} = {}) {
  const title = "Conexão do WhatsApp";
  const labels = {
    inactive: "Inativa", ready: "Pronta (simulada)", interrupted: "Cadastro interrompido",
    payment_failed: "Falha de pagamento (simulada)", token_revoked: "Token revogado (simulado)",
    disconnected: "Desconectada",
    sandbox_connected: "Sandbox Meta autorizado · webhook inscrito",
    sandbox_onboarded: "Sandbox Meta autorizado · inscrição do webhook pendente",
    sandbox_expired: "Autorização do sandbox expirada",
  };
  const state = `<p>Estado da conexão: <strong>${labels[status] ?? "Inativa"}</strong></p>
    ${apiTestConfigured ? "<p>Número de teste da Cloud API configurado para este piloto.</p>" : ""}`;
  const disconnect = `<form id="disconnect-connection">
      <button type="submit">Desconectar</button>
      <p id="disconnect-status" role="status"></p>
    </form>`;
  if (ready && officialSandbox) return page(title, `${state}${disconnect}<script defer src="/signup.js"></script>`);
  if (ready) return page(title, `${state}
    <form id="resume-conversation">
      <label for="recipient">Número da conversa atendida pelo celular</label>
      <input id="recipient" name="recipient" inputmode="tel" autocomplete="tel" required>
      <button type="submit">Retomar automação</button>
      <p id="resume-status" role="status"></p>
    </form>
    ${disconnect}
    <form id="simulate-failure">
      <label for="failure-scenario">Simular falha</label>
      <select id="failure-scenario" name="scenario">
        <option value="payment_failed">Pagamento recusado</option>
        <option value="token_revoked">Token revogado</option>
      </select>
      <button type="submit">Aplicar cenário</button>
      <p role="status"></p>
    </form>
    <script defer src="/signup.js"></script>`);
  const sample = sandboxSignup ? `data-sandbox-signup='${JSON.stringify(sandboxSignup)}'` : "";
  const instructions = sandboxSignup ? "A simulação usa um número fictício."
    : officialSandbox ? "Entre na Meta com a conta de desenvolvedor que resgatou o sandbox e selecione os ativos de teste."
    : "Na janela da Meta, escolha conectar o número que você já usa no WhatsApp Business.";
  const sdk = sandboxSignup ? "" : '<script defer id="meta-sdk" crossorigin="anonymous" src="https://connect.facebook.net/pt_BR/sdk.js"></script>';
  return page(title, `
    ${state}
    ${["sandbox_onboarded", "sandbox_expired"].includes(status) ? disconnect : ""}
    <button class="action" id="connect" type="button" disabled
      data-app-id="${appId}" data-config-id="${configId}" data-attempt-id="${attemptId}"
      data-graph-version="${graphVersion}" data-official-sandbox="${officialSandbox}" ${sample}>${sandboxSignup ? "Simular ativação" : "Conectar WhatsApp"}</button>
    ${attemptId ? `
    <p id="signup-status" role="status">${instructions}</p>
    <a href="/conexao" id="retry" target="_blank" rel="noopener" hidden>Tentar novamente</a>
    ${sandboxEnabled ? `<form id="simulate-failure">
      <label for="failure-scenario">Simular cadastro interrompido</label>
      <select id="failure-scenario" name="scenario"><option value="interrupted">Cadastro interrompido</option></select>
      <button type="submit">Aplicar cenário</button>
      <p role="status"></p>
    </form>` : ""}
    <script defer src="/signup.js"></script>
    ${sdk}`
    : "<p>A configuração do cadastro da Meta está indisponível.</p>"}`);
}

export const privacyPage = page("Política de privacidade", `
  <p>O Zapboy usa as credenciais do piloto para controlar o acesso à tela de conexão.
  Essa tela carrega o SDK da Meta, que recebe dados técnicos do navegador, como o endereço IP.</p>
  <p>O servidor usa o código de autorização durante a troca com a Meta. Ao autorizar a conta de
  sandbox, o Zapboy guarda o token e os identificadores de teste de forma criptografada no servidor,
  vinculados ao login do piloto. Desconectar na tela de conexão remove o token local.
  O servidor verifica as notificações do WhatsApp em memória e descarta seu conteúdo.
  O número de teste responde automaticamente. O servidor guarda um resumo criptográfico do
  identificador de cada mensagem para evitar respostas repetidas e conferir a entrega.</p>
  <h2>Exclusão de dados</h2>
  <p>Em Aplicativos e sites nas configurações do Facebook, remova o Zapboy, abra os detalhes
  do aplicativo removido e envie o pedido de exclusão. A Meta recebe um código de confirmação e
  um link para consultar o resultado.</p>`);

export function deletionStatusPage(code) {
  return page("Pedido de exclusão recebido", `
    <p>Código de confirmação: <strong>${code}</strong></p>
    <p>Para remover o token local do piloto, use Desconectar na tela de conexão.</p>`);
}
