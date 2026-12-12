import { randomUUID } from "node:crypto";

const businessId = "10001";
const accountId = "20001";
const phoneId = "30001";
const primaryId = "40001";
const token = "token-ficticio-do-sandbox";

function normalizeRecipient(recipient) {
  if (typeof recipient !== "string") return null;
  const digits = recipient.replace(/\D/g, "");
  return /^\d{5,20}$/.test(digits) ? digits : null;
}

export const sandboxSignup = {
  code: "codigo-ficticio-do-sandbox",
  session: {
    type: "WA_EMBEDDED_SIGNUP",
    event: "FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING",
    data: {
      business_id: businessId, phone_number_id: phoneId, is_on_biz_app: true,
      messaging_account_ids: [accountId], primary_waac_ids: [primaryId],
    },
  },
};

export function createSandboxMeta() {
  const connections = new Map();
  const states = new Map();
  return {
    exchangeCode(code) {
      return code === sandboxSignup.code ? { access_token: token } : null;
    },
    inspectAccess(accessToken, session) {
      if (accessToken !== token || session.phone_number_id !== phoneId || session.business_id !== businessId ||
          session.is_on_biz_app !== true || !session.messaging_account_ids.length ||
          !session.messaging_account_ids.every((id) => id === accountId) ||
          !session.primary_waac_ids.every((id) => id === primaryId)) return null;
      return { messagingAccountId: accountId };
    },
    subscribeWebhook(accessToken, messagingAccountId) {
      return { success: accessToken === token && messagingAccountId === accountId };
    },
    storeConnection(owner, session, accessToken) {
      connections.set(owner, { ...session, accessToken, status: "ready", pausedConversations: new Set() });
      states.delete(owner);
      return true;
    },
    isReady(owner) {
      return connections.get(owner)?.status === "ready";
    },
    getStatus(owner) {
      return connections.get(owner)?.status ?? states.get(owner) ?? "inactive";
    },
    simulateFailure(owner, scenario) {
      if (scenario === "interrupted") {
        if (connections.get(owner)?.status === "ready") return false;
        states.set(owner, "interrupted");
        return true;
      }
      if (!["payment_failed", "token_revoked"].includes(scenario)) return false;
      const connection = connections.get(owner);
      if (connection?.status !== "ready") return false;
      connection.status = scenario;
      connection.accessToken = null;
      connection.pausedConversations.clear();
      return true;
    },
    disconnect(owner) {
      const connection = connections.get(owner);
      if (connection?.status !== "ready") return false;
      connection.status = "disconnected";
      connection.accessToken = null;
      connection.pausedConversations.clear();
      return true;
    },
    getAssets(owner) {
      const connection = connections.get(owner);
      if (!connection) return null;
      const { business_id, phone_number_id, messaging_account_ids, is_on_biz_app } = connection;
      return { business_id, phone_number_id, messaging_account_ids, is_on_biz_app };
    },
    findConnection(phoneNumberId, messagingAccountId) {
      for (const connection of connections.values()) {
        if (connection.status === "ready" && connection.phone_number_id === phoneNumberId &&
            connection.messaging_account_id === messagingAccountId) {
          return connection;
        }
      }
      return null;
    },
    sendMessage(accessToken, phoneNumberId, message) {
      if (accessToken !== token || phoneNumberId !== phoneId || message?.messaging_product !== "whatsapp" ||
          message.type !== "text" || !message.text?.body || !(message.to || message.recipient)) {
        return Response.json({ error: { message: "Envio simulado recusado." } }, { status: 400 });
      }
      return Response.json({ messages: [{ id: `wamid.sandbox.${randomUUID()}` }] });
    },
    pauseConversation(phoneNumberId, messagingAccountId, recipient) {
      const connection = this.findConnection(phoneNumberId, messagingAccountId);
      const normalized = normalizeRecipient(recipient);
      if (!connection || !normalized) return false;
      connection.pausedConversations.add(normalized);
      return true;
    },
    isConversationPaused(connection, recipient) {
      const normalized = normalizeRecipient(recipient);
      return connection?.pausedConversations?.has(normalized) ?? false;
    },
    resumeConversation(owner, phoneNumberId, recipient) {
      const connection = connections.get(owner);
      const normalized = normalizeRecipient(recipient);
      if (connection?.phone_number_id !== phoneNumberId || !normalized || !connection.pausedConversations.has(normalized)) return false;
      return connection.pausedConversations.delete(normalized);
    },
  };
}
