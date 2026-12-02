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

export function connectionPage(appId) {
  return page("Conexão do WhatsApp", `
    <p>Estado da conexão: <strong>Inativa</strong></p>
    <button type="button" disabled>Conectar WhatsApp</button>
    <p>A autorização do número ainda está indisponível neste piloto.</p>
    <script>
      window.fbAsyncInit = function () {
        FB.init({ appId: "${appId}", version: "v27.0", xfbml: false, autoLogAppEvents: false });
      };
    </script>
    <script async defer crossorigin="anonymous" src="https://connect.facebook.net/pt_BR/sdk.js"></script>`);
}

export const privacyPage = page("Política de privacidade", `
  <p>O Zapboy usa as credenciais do piloto para controlar o acesso à tela de conexão.
  Essa tela carrega o SDK da Meta, que recebe dados técnicos do navegador, como o endereço IP.</p>
  <p>O servidor verifica as notificações de teste do WhatsApp em memória e descarta seu conteúdo.
  Nesta fase, o Zapboy não armazena mensagens, números de telefone nem identificadores de usuários da Meta.</p>
  <h2>Exclusão de dados</h2>
  <p>Em Aplicativos e sites nas configurações do Facebook, remova o Zapboy, abra os detalhes
  do aplicativo removido e envie o pedido de exclusão. A Meta recebe um código de confirmação e
  um link para consultar o resultado.</p>`);

export function deletionStatusPage(code) {
  return page("Exclusão concluída", `
    <p>Código de confirmação: <strong>${code}</strong></p>
    <p>O Zapboy recebeu o pedido. Não havia dados da Meta armazenados para esse usuário.</p>`);
}
