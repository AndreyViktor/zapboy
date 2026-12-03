const businessId = "10001";
const accountId = "20001";
const phoneId = "30001";
const primaryId = "40001";
const token = "token-ficticio-do-sandbox";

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
  return {
    exchangeCode(code) {
      return code === sandboxSignup.code ? { access_token: token } : null;
    },
    inspectAccess(accessToken, phoneNumberId) {
      if (accessToken !== token || phoneNumberId !== phoneId) return null;
      return {
        scopes: ["whatsapp_business_management", "whatsapp_business_messaging"],
        business_id: businessId,
        messaging_account_ids: [accountId],
        primary_waac_ids: [primaryId],
        phone: { id: phoneId, messaging_account_id: accountId, is_on_biz_app: true },
      };
    },
    subscribeWebhook(accessToken, messagingAccountId) {
      return { success: accessToken === token && messagingAccountId === accountId };
    },
    storeConnection(owner, session, accessToken) {
      connections.set(owner, { ...session, accessToken });
      return true;
    },
    isReady(owner) {
      return connections.has(owner);
    },
  };
}
