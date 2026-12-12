import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createMetaSignupSandbox } from "../src/meta-signup-sandbox.mjs";
import { activateConnection } from "../src/whatsapp-activation.mjs";

const session = {
  business_id: "101",
  phone_number_id: "102",
  messaging_account_ids: ["103"],
  primary_waac_ids: [],
  is_on_biz_app: false,
};
const scopes = ["whatsapp_business_management", "whatsapp_business_messaging"];
const token = "token-de-teste";

async function fixture(t) {
  const directory = await mkdtemp(join(tmpdir(), "zapboy-meta-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const grant = {
    scopes: [...scopes],
    granular_scopes: scopes.map((scope) => ({ scope, target_ids: ["103"] })),
  };
  const graph = {
    async exchangeCode() { return { access_token: token }; },
    async inspectToken() { return grant; },
    async phoneNumbers() { return { data: [{ id: "102" }] }; },
    async subscribeWebhook() { return { success: true }; },
  };
  const createAdapter = () => createMetaSignupSandbox(graph, {
    appId: "100", appSecret: "segredo-de-teste", businessId: "101", accountId: "103", directory,
  });
  const meta = createAdapter();
  return { directory, graph, grant, meta, createAdapter };
}

test("a autorização criptografada continua vinculada ao titular, à conta e ao número após reinício", async (t) => {
  const { directory, meta, createAdapter } = await fixture(t);
  assert.equal(await activateConnection(meta, "piloto", "codigo", session), true);
  const [name] = await readdir(directory);
  const stored = await readFile(join(directory, name));
  assert.equal(stored.includes(token), false);
  assert.equal(name.includes("piloto"), false);
  assert.equal((await stat(join(directory, name))).mode & 0o777, 0o600);

  const restarted = createAdapter();
  assert.equal(restarted.getStatus("piloto"), "sandbox_connected");
  assert.equal(restarted.findConnection("piloto", "102", "103")?.accessToken, token);
  assert.equal(restarted.findConnection("outro", "102", "103"), null);
  assert.equal(restarted.findConnection("piloto", "999", "103"), null);
  assert.equal(restarted.findConnection("piloto", "102", "999"), null);
  assert.equal(restarted.disconnect("outro"), false);
  assert.equal(restarted.disconnect("piloto"), true);
  assert.equal(createAdapter().getStatus("piloto"), "disconnected");
  assert.equal(createAdapter().findConnection("piloto", "102", "103"), null);
});

test("ativos ou permissões divergentes e token expirado não são aceitos", async (t) => {
  const { grant, meta } = await fixture(t);
  for (const other of [
    { business_id: "999" },
    { messaging_account_ids: ["999"] },
    { phone_number_id: "999" },
    { is_on_biz_app: true },
  ]) {
    assert.equal(await activateConnection(meta, "piloto", "codigo", { ...session, ...other }), false);
  }
  grant.granular_scopes[1].target_ids = ["999"];
  assert.equal(await activateConnection(meta, "piloto", "codigo", session), false);
  grant.granular_scopes[1].target_ids = ["103"];
  grant.expires_at = 1;
  assert.equal(await activateConnection(meta, "piloto", "codigo", session), false);
  assert.equal(meta.getStatus("piloto"), "inactive");
});

test("a recusa da inscrição conserva a autorização do sandbox sem habilitar envios", async (t) => {
  const { graph, createAdapter } = await fixture(t);
  graph.subscribeWebhook = async () => null;
  const meta = createAdapter();
  assert.equal(await activateConnection(meta, "piloto", "codigo", session), false);
  assert.equal(meta.getStatus("piloto"), "inactive");
  assert.equal(await activateConnection(meta, "piloto", "codigo", session, { allowOnboardingOnly: true }), true);
  assert.equal(createAdapter().getStatus("piloto"), "sandbox_onboarded");
  assert.equal(meta.findConnection("piloto", "102", "103"), null);
});
