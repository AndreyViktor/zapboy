import { createHash } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";

const token = process.env.META_TEST_ACCESS_TOKEN;
const phoneId = process.env.META_TEST_PHONE_NUMBER_ID;
const wabaId = process.env.META_TEST_WABA_ID;
const receipts = new URL("../.test-replies/", import.meta.url);

if ((token || phoneId || wabaId) && !(token && /^\d+$/.test(phoneId) && /^\d+$/.test(wabaId))) {
  throw new Error("Configure o token, o ID do número e o ID da WABA de teste juntos.");
}

function digest(id) {
  return createHash("sha256").update(id).digest("hex");
}

async function reply(message) {
  const recipient = message?.from || message?.from_user_id;
  if (typeof recipient !== "string" || !recipient || typeof message.id !== "string" ||
      !message.id || message.type === "system") return;

  const receipt = new URL(digest(message.id), receipts);
  await mkdir(receipts, { recursive: true, mode: 0o700 });
  try {
    await writeFile(receipt, "", { flag: "wx", mode: 0o600 });
  } catch (error) {
    if (error.code === "EEXIST") return;
    throw error;
  }

  // A reserva sobrevive a um timeout ou reinício após a Meta ter aceitado o envio.
  const response = await fetch(`https://graph.facebook.com/v27.0/${phoneId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      ...(message.from ? { to: recipient } : { recipient }),
      type: "text",
      text: { body: "Recebemos sua mensagem de teste." },
    }),
    signal: AbortSignal.timeout(10_000),
    redirect: "error",
  }).catch((error) => {
    console.error("Envio pelo número de teste sem confirmação da Meta. Reserva preservada.");
    throw error;
  });
  if (!response.ok) {
    const failure = await response.json().catch(() => null);
    const code = failure?.error?.code;
    console.error("Falha no envio pelo número de teste. HTTP", response.status, "Graph", Number.isInteger(code) ? code : "-");
    // A recusa de um destinatário fora da lista de teste é definitiva para esta mensagem.
    if (code === 131030) return;
    if (response.status >= 400 && response.status < 500) await unlink(receipt);
    throw new Error("Falha no envio da resposta de teste.");
  }
  const result = await response.json();
  console.info("Resposta de teste aceita", digest(result.messages[0].id).slice(0, 16));
}

export async function handleTestMessages(payload) {
  if (!token || payload?.object !== "whatsapp_business_account") return;
  for (const entry of payload.entry ?? []) {
    if (entry?.id !== wabaId) continue;
    for (const change of entry.changes ?? []) {
      const value = change?.value;
      if (change?.field !== "messages" || value?.metadata?.phone_number_id !== phoneId) continue;
      for (const status of value.statuses ?? []) {
        if (["delivered", "read", "failed"].includes(status?.status) && typeof status.id === "string") {
          console.info("Status no número de teste", status.status, digest(status.id).slice(0, 16));
        }
      }
      for (const message of value.messages ?? []) await reply(message);
    }
  }
}
