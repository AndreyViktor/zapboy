const requiredScopes = ["whatsapp_business_management", "whatsapp_business_messaging"];

function includesAll(granted, requested) {
  return Array.isArray(granted) && requested.every((value) => granted.includes(value));
}

function matchesSession(grant, session) {
  return includesAll(grant?.scopes, requiredScopes) &&
    grant.business_id === session.business_id &&
    includesAll(grant.messaging_account_ids, session.messaging_account_ids) &&
    includesAll(grant.primary_waac_ids ?? [], session.primary_waac_ids) &&
    grant.phone?.id === session.phone_number_id &&
    session.messaging_account_ids.includes(grant.phone.messaging_account_id) &&
    grant.phone.is_on_biz_app === session.is_on_biz_app;
}

export async function activateConnection(meta, owner, code, session) {
  try {
    const exchange = await meta.exchangeCode(code);
    const token = exchange?.access_token;
    if (typeof token !== "string" || !token.trim()) return false;

    const grant = await meta.inspectAccess(token, session.phone_number_id);
    if (!matchesSession(grant, session)) return false;

    for (const accountId of new Set(session.messaging_account_ids)) {
      const subscription = await meta.subscribeWebhook(token, accountId);
      if (subscription?.success !== true) return false;
    }
    return (await meta.storeConnection(owner, { ...session, messaging_account_id: grant.phone.messaging_account_id }, token)) === true;
  } catch {
    return false;
  }
}
