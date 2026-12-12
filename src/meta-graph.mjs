import { createHmac } from "node:crypto";

export function createMetaGraph({ appId, appSecret, version }) {
  function request(path, { token, params, method = "GET", body, proof = Boolean(token) } = {}) {
    const url = new URL(`https://graph.facebook.com/${version}/${path}`);
    url.search = new URLSearchParams(params).toString();
    if (proof) {
      url.searchParams.set("appsecret_proof", createHmac("sha256", appSecret).update(token).digest("hex"));
    }
    return fetch(url, {
      method,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(10_000),
      redirect: "error",
    });
  }

  async function json(stage, path, options) {
    try {
      const response = await request(path, options);
      const result = await response.json().catch(() => null);
      if (response.ok && result && !result.error) return result;
      const code = result?.error?.code;
      console.warn("Meta", stage, "HTTP", response.status, "Graph", Number.isInteger(code) ? code : "-");
    } catch {
      console.warn("Meta", stage, "sem resposta");
    }
    return null;
  }

  return {
    exchangeCode(code) {
      return json("troca do código", "oauth/access_token", {
        params: { client_id: appId, client_secret: appSecret, code },
      });
    },
    async inspectToken(token) {
      const result = await json("inspeção do token", "debug_token", {
        token: `${appId}|${appSecret}`, params: { input_token: token }, proof: false,
      });
      const grant = result?.data;
      return grant?.is_valid === true && grant.app_id === appId ? grant : null;
    },
    phoneNumbers(token, accountId) {
      return json("consulta de números", `${accountId}/phone_numbers`, {
        token, params: { fields: "id", limit: "100" },
      });
    },
    subscribeWebhook(token, accountId) {
      return json("inscrição do webhook", `${accountId}/subscribed_apps`, { token, method: "POST" });
    },
    sendMessage(token, phoneNumberId, message) {
      return request(`${phoneNumberId}/messages`, { token, method: "POST", body: message });
    },
  };
}
