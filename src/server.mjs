import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";
import { connectionPage, deletionStatusPage, loginPage, privacyPage } from "./pages.mjs";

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
const appSecret = required("META_APP_SECRET");
const verifyToken = required("WEBHOOK_VERIFY_TOKEN");
const credentials = Buffer.from(`${required("POC_USER")}:${required("POC_PASSWORD")}`).toString("base64");
const receiptKey = createHmac("sha256", appSecret).update("zapboy:recibo-de-exclusao").digest();

function matches(actual, expected) {
  const left = Buffer.from(actual ?? "");
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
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

async function readForm(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > 16 * 1024) return null;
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

  switch (`${request.method} ${pathname}`) {
    case "GET /":
      return send(200, loginPage, "text/html");
    case "GET /conexao": {
      const token = /^Basic (\S+)$/i.exec(request.headers.authorization ?? "")?.[1];
      if (!matches(token, credentials)) {
        response.setHeader("WWW-Authenticate", 'Basic realm="Zapboy", charset="UTF-8"');
        return send(401, "Entre com as credenciais do piloto.");
      }
      return send(200, connectionPage(appId), "text/html");
    }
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
      const mac = createHmac("sha256", appSecret);
      for await (const chunk of request) mac.update(chunk);
      if (!matches(request.headers["x-hub-signature-256"], "sha256=" + mac.digest("hex"))) {
        return send(403, "Assinatura inválida.");
      }
      return send(200, "OK");
    }
    case "POST /exclusao": {
      const form = await readForm(request);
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
