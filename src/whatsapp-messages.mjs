import { createHash } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";

const sandboxReceipts = new URL("../.test-replies/sandbox/", import.meta.url);

function digest(id) {
  return createHash("sha256").update(id).digest("hex");
}

async function reply(message, meta, connection, receipts) {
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

  console.info("Mensagem de teste recebida", digest(message.id).slice(0, 16));
  // A reserva sobrevive a um timeout ou reinício após a Meta ter aceitado o envio.
  let response;
  try {
    response = await meta.sendMessage(connection.accessToken, connection.phone_number_id, {
      messaging_product: "whatsapp",
      ...(message.from ? { to: recipient } : { recipient }),
      type: "text",
      text: { body: "Recebemos sua mensagem de teste." },
    });
  } catch (error) {
    console.error("Envio sem confirmação. Reserva preservada.");
    throw error;
  }
  if (!response.ok) {
    const failure = await response.json().catch(() => null);
    const code = failure?.error?.code;
    console.error("Falha no envio da resposta. HTTP", response.status, "Graph", Number.isInteger(code) ? code : "-");
    if (code === 190) await meta.invalidateConnection?.(connection);
    // A recusa de um destinatário fora da lista de teste é definitiva para esta mensagem.
    if (code === 131030) return;
    if (response.status >= 400 && response.status < 500) await unlink(receipt);
    throw new Error("Falha no envio da resposta.");
  }
  const result = await response.json().catch(() => null);
  const id = result?.messages?.[0]?.id;
  if (typeof id !== "string" || !id) {
    console.error("Envio sem confirmação. Reserva preservada.");
    return;
  }
  console.info("Resposta automática aceita", digest(id).slice(0, 16));
}

export async function handleMessages(payload, meta) {
  if (payload?.object !== "whatsapp_business_account") return;
  for (const entry of payload.entry ?? []) {
    for (const change of entry?.changes ?? []) {
      const value = change?.value;
      if (!(["messages", "smb_message_echoes"].includes(change?.field)) || !value?.metadata?.phone_number_id) continue;
      const connection = await meta.findConnection(value.metadata.phone_number_id, entry.id);
      if (!connection) continue;
      const receipts = connection.receipts ?? new URL(digest(connection.phone_number_id) + "/", sandboxReceipts);
      if (change.field === "smb_message_echoes") {
        for (const echo of value.message_echoes ?? []) {
          if (typeof echo?.id === "string" && typeof echo.to === "string") {
            await meta.pauseConversation?.(value.metadata.phone_number_id, entry.id, echo.to);
          }
        }
        continue;
      }
      for (const status of value.statuses ?? []) {
        if (["sent", "delivered", "read", "failed"].includes(status?.status) && typeof status.id === "string") {
          console.info("Status da resposta", status.status, digest(status.id).slice(0, 16));
        }
      }
      for (const message of value.messages ?? []) {
        const recipient = message?.from || message?.from_user_id;
        if (await meta.isConversationPaused?.(connection, recipient)) continue;
        await reply(message, meta, connection, receipts);
      }
    }
  }
}
