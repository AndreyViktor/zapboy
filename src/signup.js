const connect = document.getElementById("connect");
const notice = document.getElementById("signup-status");
const retry = document.getElementById("retry");
const resumeForm = document.getElementById("resume-conversation");
resumeForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const status = document.getElementById("resume-status");
  const recipient = new FormData(resumeForm).get("recipient").trim();
  try {
    const result = await fetch("/conexao/retomar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipient }),
    });
    status.textContent = result.ok ? "Automação retomada para esta conversa." : "Não há pausa ativa para esse número.";
  } catch {
    status.textContent = "Não foi possível retomar a automação.";
  }
});
const failureForm = document.getElementById("simulate-failure");
failureForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const status = failureForm.querySelector('[role="status"]');
  const scenario = new FormData(failureForm).get("scenario");
  try {
    const result = await fetch("/conexao/simular-falha", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scenario }),
    });
    if (result.ok) return window.location.reload();
    if (status) status.textContent = "Não foi possível aplicar esse cenário.";
  } catch {
    if (status) status.textContent = "Não foi possível aplicar esse cenário.";
  }
});
const disconnectForm = document.getElementById("disconnect-connection");
disconnectForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const status = document.getElementById("disconnect-status");
  try {
    const result = await fetch("/conexao/desconectar", { method: "POST" });
    if (result.ok) return window.location.reload();
    status.textContent = "Não foi possível desconectar.";
  } catch {
    status.textContent = "Não foi possível desconectar.";
  }
});
const sandboxSignup = connect?.dataset.sandboxSignup;
const officialSandbox = connect?.dataset.officialSandbox === "true";
let waiting = false;
let code;
let session;
let timeout;

function finish(message) {
  waiting = false;
  code = undefined;
  session = undefined;
  clearTimeout(timeout);
  notice.textContent = message;
  retry.hidden = false;
}

// Cada nova tentativa recebe os callbacks da Meta na sua própria aba.
retry?.addEventListener("click", () => finish("Nova tentativa aberta em outra aba."));

async function collect() {
  if (!code || !session) {
    // A Meta entrega o código e o evento em callbacks independentes.
    timeout ??= setTimeout(() => finish("A Meta não concluiu a autorização."), 30_000);
    return;
  }

  waiting = false;
  clearTimeout(timeout);
  notice.textContent = "Validando a autorização.";
  const existingNumber = session.data?.is_on_biz_app === true;
  const body = JSON.stringify({ attemptId: connect.dataset.attemptId, code, session });
  code = undefined;
  session = undefined;
  try {
    const result = await fetch("/conexao", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });
    if (!result.ok) throw new Error();
    if (sandboxSignup || officialSandbox) return window.location.reload();
    finish(existingNumber
      ? "Autorização do número existente recebida. A conexão aguarda ativação."
      : "Autorização do número recebida. A conexão aguarda ativação.");
  } catch {
    finish(sandboxSignup ? "Não foi possível ativar a conexão simulada."
      : officialSandbox ? "Não foi possível validar a conta de sandbox. Confira o portfólio e as permissões na Meta."
      : "Não foi possível registrar a autorização.");
  }
}

window.addEventListener("message", (event) => {
  if (!waiting || !/^https:\/\/(?:[a-z0-9-]+\.)*facebook\.com$/.test(event.origin)) return;
  let message;
  try {
    message = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
  } catch {
    return;
  }
  if (message?.type !== "WA_EMBEDDED_SIGNUP") return;
  switch (message.event) {
    case "CANCEL":
      return finish("Cadastro cancelado.");
    case "ERROR":
      return finish("A Meta informou um erro no cadastro.");
    case "FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING":
    case "FINISH":
      session = message;
      return collect();
  }
});

window.fbAsyncInit = () => {
  try {
    FB.init({ appId: connect.dataset.appId, version: connect.dataset.graphVersion, xfbml: false, autoLogAppEvents: false });
    connect.disabled = false;
  } catch {
    finish("Não foi possível iniciar o cadastro da Meta.");
  }
};

if (sandboxSignup) connect.disabled = false;
document.getElementById("meta-sdk")?.addEventListener("error", () => finish("Falha ao carregar o SDK da Meta."));
connect?.addEventListener("click", () => {
  connect.disabled = true;
  waiting = true;
  retry.hidden = false;
  if (sandboxSignup) {
    ({ code, session } = JSON.parse(sandboxSignup));
    return collect();
  }
  notice.textContent = "Conclua o cadastro na janela da Meta e clique em Concluir.";
  try {
    FB.login((response) => {
      if (!waiting) return;
      code = response?.authResponse?.code;
      if (!code) return finish("O cadastro terminou sem autorização.");
      collect();
    }, {
      config_id: connect.dataset.configId,
      response_type: "code",
      override_default_response_type: true,
      extras: {
        version: "v5",
        ...(officialSandbox ? { features: [{ name: "whatsapp_business_app_onboarding", enabled: false }] } : {}),
      },
    });
  } catch {
    finish("Não foi possível abrir o cadastro da Meta.");
  }
}, { once: true });
