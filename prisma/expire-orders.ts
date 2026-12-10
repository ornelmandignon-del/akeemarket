import { prisma } from "../src/lib/prisma";
import { expireUnpaidOrders } from "../src/lib/orders";

// Run from a cron job: `npm run orders:expire`.
// AKEE_EXPIRE_HOURS changes the delay (48 hours by default).
const hours = Number(process.env.AKEE_EXPIRE_HOURS ?? 48);

expireUnpaidOrders(hours)
  .then((result) => {
    console.log(`[orders:expire] ${result.cancelled} commande(s) annulée(s) sur ${result.checked} en attente.`);
  })
  .catch((error) => {
    console.error("[orders:expire] échec :", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
