import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { createMetaGraph } from "./meta-graph.mjs";
import { createSandboxMeta, sandboxSignup } from "./meta-sandbox.mjs";
import { createMetaSignupSandbox } from "./meta-signup-sandbox.mjs";
import { connectionPage, deletionStatusPage, loginPage, privacyPage } from "./pages.mjs";
import { activateConnection } from "./whatsapp-activation.mjs";
import { handleMessages } from "./whatsapp-messages.mjs";

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Defina ${name} no ambiente do servidor.`);
  return value;
}

const origin = new URL(required("PUBLIC_ORIGIN"));
const localHttp = origin.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname);
if ((!localHttp && origin.protocol !== "https:") || origin.href !== origin.origin + "/") {
  throw new Error("PUBLIC_ORIGIN deve ser uma origem HTTPS, ou HTTP em loopback para desenvolvimento.");
}
const appId = required("META_APP_ID");
if (!/^\d+$/.test(appId)) throw new Error("META_APP_ID deve ser numérico.");
const graphVersion = process.env.META_GRAPH_VERSION ?? "v27.0";
if (!/^v\d+\.\d+$/.test(graphVersion)) throw new Error("META_GRAPH_VERSION deve ter o formato vN.N.");
const configId = /^\d+$/.test(process.env.META_CONFIG_ID ?? "") ? process.env.META_CONFIG_ID : "";
const appSecret = required("META_APP_SECRET");
const verifyToken = required("WEBHOOK_VERIFY_TOKEN");
const pilotUser = required("POC_USER");
const credentials = Buffer.from(`${pilotUser}:${required("POC_PASSWORD")}`).toString("base64");
const receiptKey = createHmac("sha256", appSecret).update("zapboy:recibo-de-exclusao").digest();
const signupScript = readFileSync(new URL("./signup.js", import.meta.url), "utf8");
const attempts = new Map();
const sandboxMeta = process.env.META_ACTIVATION_SANDBOX === "1" ? createSandboxMeta() : null;
const graph = createMetaGraph({ appId, appSecret, version: graphVersion });
const signupAccountId = process.env.META_SIGNUP_SANDBOX_WABA_ID;
const signupBusinessId = process.env.META_SIGNUP_SANDBOX_BUSINESS_ID;
if ((signupAccountId || signupBusinessId) &&
    (!/^\d+$/.test(signupAccountId) || !/^\d+$/.test(signupBusinessId) || !configId)) {
  throw new Error("Configure META_CONFIG_ID e os IDs numéricos da WABA e do portfólio do Embedded Signup Sandbox.");
}
const officialSandbox = signupAccountId ? createMetaSignupSandbox(graph, {
  appId, appSecret, accountId: signupAccountId, businessId: signupBusinessId,
  directory: process.env.META_CONNECTIONS_DIR ?? fileURLToPath(new URL("../.meta-connections/", import.meta.url)),
}) : null;
const testToken = process.env.META_TEST_ACCESS_TOKEN;
const testPhoneId = process.env.META_TEST_PHONE_NUMBER_ID;
const testAccountId = process.env.META_TEST_WABA_ID;
if ((testToken || testPhoneId || testAccountId) &&
    !(testToken && /^\d+$/.test(testPhoneId) && /^\d+$/.test(testAccountId))) {
  throw new Error("Configure o token, o ID do número e o ID da WABA de teste juntos.");
}
if (sandboxMeta && (officialSandbox || testToken)) {
  throw new Error("O modo simulado deve ser executado em uma instância separada dos testes da Meta.");
}
const testConnection = testToken && {
  owner: pilotUser, accessToken: testToken, phone_number_id: testPhoneId,
  receipts: new URL("../.test-replies/", import.meta.url),
};
const testMessaging = {
  findConnection(phoneNumberId, messagingAccountId) {
    if (officialSandbox && messagingAccountId === signupAccountId) {
      return officialSandbox.findConnection(pilotUser, phoneNumberId, messagingAccountId);
    }
    return testConnection && phoneNumberId === testPhoneId && messagingAccountId === testAccountId
      ? testConnection : null;
  },
  sendMessage: graph.sendMessage,
  invalidateConnection(connection) {
    if (connection.messaging_account_id === signupAccountId) {
      officialSandbox?.disconnect(pilotUser, connection.accessToken);
    }
  },
};
const activations = new Set();

function matches(actual, expected) {
  const left = Buffer.from(actual ?? "");
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

function storeAttempt(id, owner) {
  const timer = setTimeout(() => attempts.delete(id), 30 * 60_000).unref();
  attempts.set(id, { owner, timer });
}

function signupSession(message) {
  if (message?.type !== "WA_EMBEDDED_SIGNUP" || !message.data) return null;
  const existingNumber = message.event === "FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING";
  if (!existingNumber && message.event !== "FINISH") return null;
  const { business_id, phone_number_id, messaging_account_ids, primary_waac_ids = [], is_on_biz_app } = message.data;
  const isId = (value) => typeof value === "string" && /^\d+$/.test(value);
  const isIdList = (value) => Array.isArray(value) && value.every(isId);
  if (is_on_biz_app !== existingNumber || !isId(business_id) || !isId(phone_number_id) ||
      !isIdList(messaging_account_ids) || !messaging_account_ids.length || !isIdList(primary_waac_ids)) return null;
  return { business_id, phone_number_id, messaging_account_ids, primary_waac_ids, is_on_biz_app };
}

function receiptSignature(code) {
  return createHmac("sha256", receiptKey).update(code).digest("hex");
}

function validDeletionRequest(body) {
  const signed = new URLSearchParams(body.toString("utf8")).get("signed_request") ?? "";
  const parts = /^([\w-]{43}=?)[.]([\w-]+={0,2})$/.exec(signed);
  if (!parts) return false;
  const [, signature, payload] = parts;
  const expected = createHmac("sha256", appSecret).update(payload).digest("base64url");
  if (!matches(signature.replace(/=$/, ""), expected)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return data?.algorithm === "HMAC-SHA256" && typeof data.user_id === "string" && data.user_id.length > 0;
  } catch {
    return false;
  }
}

async function readBody(request, limit = 16 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > limit) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function handle(request, response) {
  const { pathname, searchParams } = new URL(request.url, origin);
  function send(status, body, type = "text/plain") {
    response.writeHead(status, {
      "Content-Type": type + "; charset=utf-8",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
    });
    response.end(body);
  }

  if (pathname === "/conexao") {
    const token = /^Basic (\S+)$/i.exec(request.headers.authorization ?? "")?.[1];
    const owner = matches(token, credentials) ? pilotUser : null;
    if (!owner) {
      response.setHeader("WWW-Authenticate", 'Basic realm="Zapboy", charset="UTF-8"');
      return send(401, "Entre com as credenciais do piloto.");
    }
    if (request.method === "GET") {
      const status = sandboxMeta?.getStatus(owner) ?? officialSandbox?.getStatus(owner) ?? "inactive";
      const ready = status === "ready" || status === "sandbox_connected";
      const id = !ready && (sandboxMeta || configId) ? randomBytes(24).toString("hex") : "";
      if (id) storeAttempt(id, owner);
      const html = connectionPage(appId, configId, id, {
        sandboxSignup: sandboxMeta && sandboxSignup, ready,
        status, sandboxEnabled: Boolean(sandboxMeta), officialSandbox: Boolean(officialSandbox), graphVersion,
        apiTestConfigured: Boolean(testConnection && testAccountId !== signupAccountId),
      });
      return send(200, html, "text/html");
    }
    if (request.method === "POST") {
      if (request.headers.origin !== origin.origin) return send(403, "Origem inválida.");
      if (request.headers["content-type"]?.split(";")[0] !== "application/json") {
        return send(415, "Envie a autorização como JSON.");
      }
      const body = await readBody(request);
      if (!body) return send(413, "Autorização muito grande.");
      let payload;
      try {
        payload = JSON.parse(body.toString("utf8"));
      } catch {
        return send(400, "JSON inválido.");
      }
      const attempt = attempts.get(payload?.attemptId);
      if (!attempt || attempt.owner !== owner) return send(409, "Inicie uma nova tentativa.");
      const session = signupSession(payload.session);
      if (!session || typeof payload.code !== "string" || !payload.code.trim()) {
        return send(400, "Autorização incompleta.");
      }
      clearTimeout(attempt.timer);
      attempts.delete(payload.attemptId);
      const activationMeta = sandboxMeta || officialSandbox;
      if (!activationMeta) return send(204);
      if (officialSandbox && !officialSandbox.accepts(session)) {
        return send(422, "Selecione a conta de sandbox configurada.");
      }
      if (activations.has(owner) || officialSandbox?.getStatus(owner) === "sandbox_connected" ||
          sandboxMeta?.isReady(owner)) {
        return send(409, "Já há uma autorização em andamento ou ativa.");
      }
      activations.add(owner);
      try {
        const ready = await activateConnection(activationMeta, owner, payload.code, session, {
          allowOnboardingOnly: Boolean(officialSandbox),
        });
        if (!ready) return send(422, "A autorização e os ativos selecionados não puderam ser validados.");
        if (officialSandbox) console.info("Onboarding do Embedded Signup Sandbox autorizado.");
      } finally {
        activations.delete(owner);
      }
      return send(204);
    }
  }

  if (pathname === "/conexao/retomar") {
    const token = /^Basic (\S+)$/i.exec(request.headers.authorization ?? "")?.[1];
    const owner = matches(token, credentials) ? pilotUser : null;
    if (!owner) {
      response.setHeader("WWW-Authenticate", 'Basic realm="Zapboy", charset="UTF-8"');
      return send(401, "Entre com as credenciais do piloto.");
    }
    if (request.method !== "POST") return send(405, "Método não permitido.");
    if (request.headers.origin !== origin.origin) return send(403, "Origem inválida.");
    if (request.headers["content-type"]?.split(";")[0] !== "application/json") {
      return send(415, "Envie os dados como JSON.");
    }
    const body = await readBody(request);
    if (!body) return send(413, "Pedido muito grande.");
    let payload;
    try {
      payload = JSON.parse(body.toString("utf8"));
    } catch {
      return send(400, "JSON inválido.");
    }
    const recipient = typeof payload?.recipient === "string"
      ? payload.recipient.replace(/[\s().-]/g, "") : "";
    if (!/^\+?\d{5,20}$/.test(recipient)) {
      return send(400, "Número inválido.");
    }
    if (!sandboxMeta) return send(503, "A retomada da conexão real será habilitada após a liberação da Meta.");
    if (!sandboxMeta.resumeConversation(owner, sandboxSignup.session.data.phone_number_id, recipient)) {
      return send(409, "Não há pausa ativa para esse número.");
    }
    return send(204, "");
  }

  if (pathname === "/conexao/simular-falha" || pathname === "/conexao/desconectar") {
    const token = /^Basic (\S+)$/i.exec(request.headers.authorization ?? "")?.[1];
    const owner = matches(token, credentials) ? pilotUser : null;
    if (!owner) {
      response.setHeader("WWW-Authenticate", 'Basic realm="Zapboy", charset="UTF-8"');
      return send(401, "Entre com as credenciais do piloto.");
    }
    if (request.method !== "POST") return send(405, "Método não permitido.");
    if (request.headers.origin !== origin.origin) return send(403, "Origem inválida.");
    if (pathname === "/conexao/desconectar") {
      if (activations.has(owner)) return send(409, "Aguarde o término da autorização.");
      const connectionMeta = sandboxMeta || officialSandbox;
      return connectionMeta?.disconnect(owner) ? send(204, "") : send(409, "Não há conexão ativa para desconectar.");
    }
    if (!sandboxMeta) return send(503, "Esta ação requer a instância simulada.");
    if (request.headers["content-type"]?.split(";")[0] !== "application/json") {
      return send(415, "Envie os dados como JSON.");
    }
    const body = await readBody(request);
    if (!body) return send(413, "Pedido muito grande.");
    let payload;
    try {
      payload = JSON.parse(body.toString("utf8"));
    } catch {
      return send(400, "JSON inválido.");
    }
    if (!sandboxMeta.simulateFailure(owner, payload?.scenario)) {
      return send(409, "Cenário incompatível com o estado atual.");
    }
    return send(204, "");
  }

  switch (`${request.method} ${pathname}`) {
    case "GET /":
      return send(200, loginPage, "text/html");
    case "GET /signup.js":
      return send(200, signupScript, "text/javascript");
    case "GET /privacidade":
      return send(200, privacyPage, "text/html");
    case "GET /webhook": {
      const challenge = searchParams.get("hub.challenge");
      if (!challenge || searchParams.get("hub.mode") !== "subscribe" ||
          !matches(searchParams.get("hub.verify_token"), verifyToken)) {
        return send(403, "Verificação recusada.");
      }
      return send(200, challenge);
    }
    case "POST /webhook": {
      const body = await readBody(request, 3 * 1024 * 1024);
      if (!body) return send(413, "Notificação muito grande.");
      const signature = createHmac("sha256", appSecret).update(body).digest("hex");
      if (!matches(request.headers["x-hub-signature-256"], "sha256=" + signature)) {
        return send(403, "Assinatura inválida.");
      }
      let payload;
      try {
        payload = JSON.parse(body.toString("utf8"));
      } catch {
        return send(400, "JSON inválido.");
      }
      await handleMessages(payload, sandboxMeta || testMessaging);
      return send(200, "OK");
    }
    case "POST /exclusao": {
      const form = await readBody(request);
      if (!form) return send(413, "Formulário muito grande.");
      if (!validDeletionRequest(form)) return send(403, "Solicitação inválida.");
      const code = randomBytes(12).toString("hex");
      const url = new URL("/exclusao", origin);
      url.searchParams.set("codigo", code);
      url.searchParams.set("recibo", receiptSignature(code));
      return send(200, JSON.stringify({ url: url.href, confirmation_code: code }), "application/json");
    }
    case "GET /exclusao": {
      const code = searchParams.get("codigo") ?? "";
      if (!/^[a-f0-9]{24}$/.test(code) || !matches(searchParams.get("recibo"), receiptSignature(code))) {
        return send(404, "Comprovante não encontrado.");
      }
      return send(200, deletionStatusPage(code), "text/html");
    }
    default:
      return send(404, "Página não encontrada.");
  }
}

const server = createServer((request, response) => {
  handle(request, response).catch(() => {
    response.writeHead(500).end();
  });
});
server.listen(Number(process.env.PORT ?? 3000), process.env.HOST ?? "127.0.0.1", () => {
  console.log(`Zapboy ouvindo na porta ${server.address().port}`);
});
