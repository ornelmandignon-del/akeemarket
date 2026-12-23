import test, { before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import type { PrismaClient } from "@prisma/client";

// Same test database as the money tests, prepared by `npm run pretest`.
let prisma: PrismaClient;
let saveMailSettings: (formData: FormData) => Promise<void>;
let sendMail: (mail: { to: string; subject: string; text: string; html: string }) => Promise<{ sent: boolean; demo: boolean }>;

const MAIL_KEYS = ["resendApiKey", "mailFrom"];

/** Same fields as the admin form. `key` empty + `clear` unchecked = keep the current key. */
function adminForm(values: { key?: string; clear?: boolean; from?: string }) {
  const form = new FormData();
  form.set("resendApiKey", values.key ?? "");
  if (values.clear) form.set("clearResendApiKey", "on");
  if (values.from !== undefined) form.set("mailFrom", values.from);
  return form;
}

function captureFetch() {
  const calls: { url: string; headers: Record<string, string>; body: Record<string, unknown> }[] = [];
  const original = globalThis.fetch;
  globalThis.fetch = (async (input: unknown, init?: { headers?: Record<string, string>; body?: string }) => {
    calls.push({
      url: String(input),
      headers: init?.headers ?? {},
      body: JSON.parse(String(init?.body ?? "{}")),
    });
    return new Response(JSON.stringify({ id: "email-test" }), { status: 200 });
  }) as typeof fetch;
  return { calls, restore: () => void (globalThis.fetch = original) };
}

async function storedKey() {
  const row = await prisma.setting.findUnique({ where: { key: "resendApiKey" } });
  return row?.value ?? "";
}

before(async () => {
  process.env.AKEE_DATABASE_URL =
    process.env.AKEE_TEST_DATABASE_URL ?? "postgresql://akee:akee@localhost:5432/akeemarket_test?schema=public";
  prisma = (await import("../src/lib/prisma")).prisma;
  saveMailSettings = (await import("../src/lib/mail-settings")).saveMailSettings;
  sendMail = (await import("../src/lib/mail")).sendMail;
});

beforeEach(async () => {
  await prisma.setting.deleteMany({ where: { key: { in: MAIL_KEYS } } });
});

after(async () => {
  await prisma.setting.deleteMany({ where: { key: { in: MAIL_KEYS } } });
  await prisma.$disconnect();
});

test("la clé Resend enregistrée dans l'admin est utilisée pour l'envoi", async () => {
  delete process.env.AKEE_RESEND_API_KEY;
  delete process.env.AKEE_MAIL_FROM;
  await saveMailSettings(adminForm({ key: "re_cle_admin_123", from: "Akeemarket <ak@test.local>" }));

  const { calls, restore } = captureFetch();
  try {
    const result = await sendMail({
      to: "client@test.local",
      subject: "Email de test",
      text: "Bonjour",
      html: "<p>Bonjour</p>",
    });
    assert.deepEqual(result, { sent: true, demo: false });
  } finally {
    restore();
  }

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.resend.com/emails");
  assert.equal(calls[0].headers.Authorization, "Bearer re_cle_admin_123");
  assert.equal(calls[0].body.from, "Akeemarket <ak@test.local>");
  assert.deepEqual(calls[0].body.to, ["client@test.local"]);
});

test("un champ clé vide garde la clé enregistrée", async () => {
  delete process.env.AKEE_RESEND_API_KEY;
  await saveMailSettings(adminForm({ key: "re_cle_gardee_456" }));

  // Formulaire renvoyé avec le champ clé vide, case « Effacer » non cochée.
  await saveMailSettings(adminForm({ key: "", from: "Akeemarket <ak@test.local>" }));
  assert.equal(await storedKey(), "re_cle_gardee_456");

  const { calls, restore } = captureFetch();
  try {
    const result = await sendMail({ to: "client@test.local", subject: "Test", text: "Texte", html: "<p>Texte</p>" });
    assert.deepEqual(result, { sent: true, demo: false });
  } finally {
    restore();
  }
  assert.equal(calls[0].headers.Authorization, "Bearer re_cle_gardee_456");
});

test("la case « Effacer » supprime la clé et remet le mode démo", async () => {
  delete process.env.AKEE_RESEND_API_KEY;
  await saveMailSettings(adminForm({ key: "re_cle_a_effacer_789" }));
  assert.equal(await storedKey(), "re_cle_a_effacer_789");

  await saveMailSettings(adminForm({ key: "", clear: true }));
  assert.equal(await storedKey(), "");

  const { calls, restore } = captureFetch();
  const logged: string[] = [];
  const original = console.log;
  console.log = (...args: unknown[]) => void logged.push(args.map(String).join(" "));
  let result: { sent: boolean; demo: boolean };
  try {
    result = await sendMail({ to: "client@test.local", subject: "Test", text: "Texte", html: "<p>Texte</p>" });
  } finally {
    console.log = original;
    restore();
  }
  assert.deepEqual(result, { sent: false, demo: true });
  assert.equal(calls.length, 0);
  assert.ok(logged.some((line) => line.includes("[mail:demo]")));
});
