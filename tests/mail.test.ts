import test from "node:test";
import assert from "node:assert/strict";

// This file never sets AKEE_RESEND_API_KEY, so every call stays in demo mode:
// the message is written to the server log and nothing is sent.
test("sendMail ne casse rien sans clé et écrit le message dans le journal", async () => {
  delete process.env.AKEE_RESEND_API_KEY;
  const lines: string[] = [];
  const original = console.log;
  console.log = (...args: unknown[]) => void lines.push(args.map(String).join(" "));

  try {
    const { sendMail } = await import("../src/lib/mail");
    const result = await sendMail({
      to: "client@test.local",
      subject: "Email de test",
      text: "Bonjour, ceci est un test.",
      html: "<p>Bonjour, ceci est un test.</p>",
    });

    assert.deepEqual(result, { sent: false, demo: true });
    const logged = lines.find((line) => line.includes("[mail:demo]"));
    assert.ok(logged, "le journal doit contenir la ligne [mail:demo]");
    assert.match(logged!, /to=client@test\.local/);
    assert.match(logged!, /Email de test/);
    assert.match(logged!, /Bonjour, ceci est un test\./);
  } finally {
    console.log = original;
  }
});

test("un email de vérification part en démo avec son lien", async () => {
  delete process.env.AKEE_RESEND_API_KEY;
  const lines: string[] = [];
  const original = console.log;
  console.log = (...args: unknown[]) => void lines.push(args.map(String).join(" "));

  try {
    const { sendVerificationEmail } = await import("../src/lib/mail");
    const result = await sendVerificationEmail("nouveau@test.local", "Awa", "jeton-test-123");

    assert.deepEqual(result, { sent: false, demo: true });
    const logged = lines.find((line) => line.includes("[mail:demo]"));
    assert.ok(logged, "le journal doit contenir la ligne [mail:demo]");
    assert.match(logged!, /Confirmez votre adresse email/);
    assert.match(logged!, /verify-email\?token=jeton-test-123/);
  } finally {
    console.log = original;
  }
});
