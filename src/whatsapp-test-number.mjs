import { handleMessages } from "./whatsapp-messages.mjs";

const token = process.env.META_TEST_ACCESS_TOKEN;
const phoneId = process.env.META_TEST_PHONE_NUMBER_ID;
const wabaId = process.env.META_TEST_WABA_ID;
const receipts = new URL("../.test-replies/", import.meta.url);

if ((token || phoneId || wabaId) && !(token && /^\d+$/.test(phoneId) && /^\d+$/.test(wabaId))) {
  throw new Error("Configure o token, o ID do número e o ID da WABA de teste juntos.");
}

const testNumberMeta = {
  findConnection(phoneNumberId, messagingAccountId) {
    if (phoneNumberId !== phoneId || messagingAccountId !== wabaId) return null;
    return { phone_number_id: phoneId, accessToken: token };
  },
  sendMessage(accessToken, phoneNumberId, message) {
    return fetch(`https://graph.facebook.com/v27.0/${phoneNumberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify(message),
      signal: AbortSignal.timeout(10_000),
      redirect: "error",
    });
  },
};

export async function handleTestMessages(payload) {
  if (token) await handleMessages(payload, testNumberMeta, receipts);
}
