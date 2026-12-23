import test, { before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";

// Le composant utilise le JSX automatique de Next ; hors Next, tsx compile en React.createElement.
(globalThis as { React?: typeof React }).React = React;
import type { PrismaClient } from "@prisma/client";

// Same test database as the money tests, prepared by `npm run pretest`.
let prisma: PrismaClient;
let saveBankTransferSettings: (formData: FormData) => Promise<boolean>;
let resolveBankTransferPayment: (requestedMethod?: string) => Promise<{ ok: true; method: "TRANSFER" } | { ok: false; error: "virement" }>;
let BankTransferDetails: (props: { amount: number; reference: string }) => Promise<React.ReactElement>;

const BANK_KEYS = [
  "bankTransferEnabled",
  "bankAccountHolder",
  "bankName",
  "bankIban",
  "bankBic",
  "bankTransferInstructions",
];

/** Same fields as the admin form. `enabled` unchecked = no checkbox sent. */
function adminForm(values: {
  enabled?: boolean;
  holder?: string;
  bank?: string;
  iban?: string;
  bic?: string;
  instructions?: string;
}) {
  const form = new FormData();
  if (values.enabled) form.set("bankTransferEnabled", "on");
  form.set("bankAccountHolder", values.holder ?? "");
  form.set("bankName", values.bank ?? "");
  form.set("bankIban", values.iban ?? "");
  form.set("bankBic", values.bic ?? "");
  form.set("bankTransferInstructions", values.instructions ?? "");
  return form;
}

before(async () => {
  process.env.AKEE_DATABASE_URL =
    process.env.AKEE_TEST_DATABASE_URL ?? "postgresql://akee:akee@localhost:5432/akeemarket_test?schema=public";
  prisma = (await import("../src/lib/prisma")).prisma;
  const bankTransfer = await import("../src/lib/bank-transfer");
  saveBankTransferSettings = bankTransfer.saveBankTransferSettings;
  resolveBankTransferPayment = bankTransfer.resolveBankTransferPayment as typeof resolveBankTransferPayment;
  const details = await import("../src/components/bank-transfer-details");
  BankTransferDetails = details.BankTransferDetails as unknown as typeof BankTransferDetails;
});

beforeEach(async () => {
  await prisma.setting.deleteMany({ where: { key: { in: BANK_KEYS } } });
});

after(async () => {
  await prisma.setting.deleteMany({ where: { key: { in: BANK_KEYS } } });
  await prisma.$disconnect();
});

test("le serveur force le virement même si le client demande une carte ou PayPal", async () => {
  await saveBankTransferSettings(
    adminForm({ enabled: true, holder: "Akeemarket SAS", iban: "FR76 3000 6000 0112 3456 7890 189" })
  );

  assert.deepEqual(await resolveBankTransferPayment("CARD"), { ok: true, method: "TRANSFER" });
  assert.deepEqual(await resolveBankTransferPayment("PAYPAL"), { ok: true, method: "TRANSFER" });
  assert.deepEqual(await resolveBankTransferPayment("COD"), { ok: true, method: "TRANSFER" });
  assert.deepEqual(await resolveBankTransferPayment(""), { ok: true, method: "TRANSFER" });
});

test("la commande est refusée quand le virement est désactivé dans l'admin", async () => {
  const enabled = await saveBankTransferSettings(
    adminForm({ enabled: false, holder: "Akeemarket SAS", iban: "FR76 3000 6000 0112 3456 7890 189" })
  );
  assert.equal(enabled, false);
  const stored = await prisma.setting.findUnique({ where: { key: "bankTransferEnabled" } });
  assert.equal(stored?.value, "false");

  assert.deepEqual(await resolveBankTransferPayment("TRANSFER"), { ok: false, error: "virement" });

  // Réactivé depuis l'admin : la commande redevient possible.
  await saveBankTransferSettings(adminForm({ enabled: true, holder: "Akeemarket SAS", iban: "FR76 3000 6000 0112 3456 7890 189" }));
  assert.deepEqual(await resolveBankTransferPayment("CARD"), { ok: true, method: "TRANSFER" });
});

test("les coordonnées enregistrées depuis l'admin sont celles affichées à l'acheteur", async () => {
  await saveBankTransferSettings(
    adminForm({
      enabled: true,
      holder: "Akeemarket SAS",
      bank: "Banque de Test",
      iban: "FR76 3000 6000 0112 3456 7890 189",
      bic: "BNPAFRPPXXX",
      instructions: "Indiquez le numéro de commande en référence.",
    })
  );

  const html = renderToStaticMarkup(await BankTransferDetails({ amount: 1980, reference: "AK-2026-0001" }));
  assert.match(html, /Akeemarket SAS/);
  assert.match(html, /Banque de Test/);
  assert.match(html, /FR76 3000 6000 0112 3456 7890 189/);
  assert.match(html, /BNPAFRPPXXX/);
  assert.match(html, /Indiquez le numéro de commande en référence\./);
  assert.match(html, /19,80/);
  assert.match(html, /AK-2026-0001/);

  // Une modification dans l'admin change ce que voit l'acheteur.
  await saveBankTransferSettings(
    adminForm({
      enabled: true,
      holder: "Akeemarket SAS",
      bank: "Banque Modifiée",
      iban: "FR76 1111 2222 3333 4444 5555 666",
      bic: "AGRIFRPP",
      instructions: "",
    })
  );

  const updated = renderToStaticMarkup(await BankTransferDetails({ amount: 500, reference: "AK-2026-0002" }));
  assert.match(updated, /Banque Modifiée/);
  assert.match(updated, /FR76 1111 2222 3333 4444 5555 666/);
  assert.match(updated, /AGRIFRPP/);
  assert.match(updated, /AK-2026-0002/);
  assert.doesNotMatch(updated, /FR76 3000 6000/);
  // Une instruction laissée vide reprend le texte par défaut.
  assert.match(updated, /comme référence du virement/);
  assert.doesNotMatch(updated, /en référence\./);
});

test("l'email de confirmation contient les coordonnées du virement lues dans les réglages", async () => {
  delete process.env.AKEE_RESEND_API_KEY;
  await saveBankTransferSettings(
    adminForm({
      enabled: true,
      holder: "Akeemarket SAS",
      bank: "Banque de Test",
      iban: "FR76 3000 6000 0112 3456 7890 189",
      bic: "BNPAFRPPXXX",
      instructions: "Indiquez le numéro de commande en référence.",
    })
  );

  const logged: string[] = [];
  const original = console.log;
  console.log = (...args: unknown[]) => void logged.push(args.map(String).join(" "));
  try {
    const { sendOrderConfirmationEmail } = await import("../src/lib/mail");
    const result = await sendOrderConfirmationEmail("client@test.local", "Koffi", "AK-2026-0003", 1980);
    assert.deepEqual(result, { sent: false, demo: true });
  } finally {
    console.log = original;
  }

  const mail = logged.find((line) => line.includes("[mail:demo]"));
  assert.ok(mail, "l'email doit partir en mode démo");
  assert.match(mail!, /AK-2026-0003/);
  assert.match(mail!, /Titulaire du compte : Akeemarket SAS/);
  assert.match(mail!, /Banque : Banque de Test/);
  assert.match(mail!, /IBAN : FR76 3000 6000 0112 3456 7890 189/);
  assert.match(mail!, /BIC : BNPAFRPPXXX/);
  assert.match(mail!, /Montant : 19,80/);
  assert.match(mail!, /Référence de commande : AK-2026-0003/);
  assert.match(mail!, /Indiquez le numéro de commande en référence\./);

  // Une modification dans l'admin change aussitôt l'email suivant.
  await saveBankTransferSettings(
    adminForm({ enabled: true, holder: "Akeemarket SAS", bank: "Banque Modifiée", iban: "FR76 1111 2222 3333 4444 5555 666", bic: "AGRIFRPP" })
  );
  const second: string[] = [];
  console.log = (...args: unknown[]) => void second.push(args.map(String).join(" "));
  try {
    const { sendOrderConfirmationEmail } = await import("../src/lib/mail");
    await sendOrderConfirmationEmail("client@test.local", "Koffi", "AK-2026-0004", 500);
  } finally {
    console.log = original;
  }
  const updatedMail = second.find((line) => line.includes("[mail:demo]"));
  assert.ok(updatedMail);
  assert.match(updatedMail!, /Banque Modifiée/);
  assert.match(updatedMail!, /FR76 1111 2222 3333 4444 5555 666/);
  assert.match(updatedMail!, /AGRIFRPP/);
  assert.doesNotMatch(updatedMail!, /FR76 3000 6000/);
});
