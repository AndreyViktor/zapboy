import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const scopes = ["whatsapp_business_management", "whatsapp_business_messaging"];

export function createMetaSignupSandbox(graph, { appId, appSecret, businessId, accountId, directory }) {
  const key = createHmac("sha256", appSecret).update(`zapboy:meta-signup-sandbox:${appId}`).digest();

  function filename(owner) {
    const name = createHmac("sha256", key).update(owner).digest("hex");
    return join(directory, `${name}.enc`);
  }

  function read(owner) {
    let data;
    try {
      data = readFileSync(filename(owner));
    } catch (error) {
      if (error.code === "ENOENT") return null;
      throw error;
    }
    const decipher = createDecipheriv("aes-256-gcm", key, data.subarray(0, 12));
    decipher.setAAD(Buffer.from(owner));
    decipher.setAuthTag(data.subarray(12, 28));
    const connection = JSON.parse(Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]));
    return connection.business_id === businessId && connection.messaging_account_id === accountId ? connection : null;
  }

  function persist(owner, connection) {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    cipher.setAAD(Buffer.from(owner));
    const ciphertext = Buffer.concat([cipher.update(JSON.stringify(connection)), cipher.final()]);
    mkdirSync(directory, { recursive: true, mode: 0o700 });
    const path = filename(owner);
    const temporary = `${path}.${randomBytes(8).toString("hex")}.tmp`;
    try {
      writeFileSync(temporary, Buffer.concat([iv, cipher.getAuthTag(), ciphertext]), { mode: 0o600, flag: "wx" });
      renameSync(temporary, path);
    } finally {
      rmSync(temporary, { force: true });
    }
  }

  function usable(connection) {
    return Boolean(connection?.accessToken && (!connection.expiresAt || Date.now() < connection.expiresAt));
  }

  return {
    exchangeCode: graph.exchangeCode,
    accepts(session) {
      return !session.is_on_biz_app && session.business_id === businessId &&
        session.messaging_account_ids.length === 1 && session.messaging_account_ids[0] === accountId;
    },
    async inspectAccess(token, session) {
      if (!this.accepts(session)) return null;
      const grant = await graph.inspectToken(token);
      const granted = grant?.granular_scopes;
      if (!Array.isArray(grant?.scopes) || !Array.isArray(granted) || !scopes.every((scope) =>
        grant.scopes.includes(scope) && granted.some((item) =>
          item.scope === scope && Array.isArray(item.target_ids) && item.target_ids.includes(accountId)))) return null;

      const expirations = [grant.expires_at, grant.data_access_expires_at].filter((value) =>
        Number.isSafeInteger(value) && value > 0);
      const expiresAt = expirations.length ? Math.min(...expirations) * 1000 : null;
      if (expiresAt && expiresAt <= Date.now()) return null;

      const phones = await graph.phoneNumbers(token, accountId);
      if (!Array.isArray(phones?.data) || !phones.data.some((phone) => phone.id === session.phone_number_id)) return null;
      return { messagingAccountId: accountId, expiresAt };
    },
    subscribeWebhook: graph.subscribeWebhook,
    storeConnection(owner, session, accessToken) {
      persist(owner, { ...session, accessToken });
      return true;
    },
    getStatus(owner) {
      const connection = read(owner);
      if (!connection) return "inactive";
      if (!connection.accessToken) return "disconnected";
      if (!usable(connection)) return "sandbox_expired";
      return connection.webhookSubscribed ? "sandbox_connected" : "sandbox_onboarded";
    },
    disconnect(owner, accessToken) {
      const connection = read(owner);
      if (!connection?.accessToken || (accessToken && accessToken !== connection.accessToken)) return false;
      persist(owner, { ...connection, accessToken: null, webhookSubscribed: false });
      return true;
    },
    findConnection(owner, phoneNumberId, messagingAccountId) {
      if (messagingAccountId !== accountId) return null;
      const connection = read(owner);
      if (!usable(connection) || !connection.webhookSubscribed || connection.phone_number_id !== phoneNumberId) return null;
      return connection;
    },
  };
}
