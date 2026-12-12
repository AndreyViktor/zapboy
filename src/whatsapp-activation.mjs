export async function activateConnection(meta, owner, code, session, { allowOnboardingOnly = false } = {}) {
  try {
    const exchange = await meta.exchangeCode(code);
    const token = exchange?.access_token;
    if (typeof token !== "string" || !token.trim()) return false;

    const grant = await meta.inspectAccess(token, session);
    if (!grant || !session.messaging_account_ids.includes(grant.messagingAccountId)) return false;

    let webhookSubscribed = true;
    for (const accountId of new Set(session.messaging_account_ids)) {
      const subscription = await meta.subscribeWebhook(token, accountId);
      if (subscription?.success !== true) {
        if (!allowOnboardingOnly) return false;
        webhookSubscribed = false;
      }
    }
    return (await meta.storeConnection(owner, {
      ...session, messaging_account_id: grant.messagingAccountId, expiresAt: grant.expiresAt ?? null, webhookSubscribed,
    }, token)) === true;
  } catch {
    return false;
  }
}
