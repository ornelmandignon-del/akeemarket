import { Mail, MapPin, MessageSquare, Phone } from "lucide-react";
import { sendContactMessage } from "@/app/actions/shop";
import { getSession } from "@/lib/auth";
import { Alert, Breadcrumbs } from "@/components/ui";

export const metadata = { title: "Contact" };

export default async function ContactPage(props: { searchParams: Promise<{ sent?: string }> }) {
  const searchParams = await props.searchParams;
  const session = await getSession();
  return (
    <div className="container-page py-8">
      <Breadcrumbs items={[{ label: "Accueil", href: "/" }, { label: "Contact" }]} />
      <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <h1 className="font-heading text-3xl font-bold">Parlons de votre projet</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Une question sur une commande, une boutique ou un partenariat ? Notre équipe répond sous 24 h ouvrées.
          </p>
          <div className="mt-6 space-y-3 text-sm">
            {[
              { icon: Mail, label: "Email", value: "support@akeemarket.com" },
              { icon: Phone, label: "Téléphone", value: "+33 1 84 80 00 00" },
              { icon: MapPin, label: "Adresse", value: "12 rue de la Paix, 75002 Paris" },
              { icon: MessageSquare, label: "Live chat", value: "Assistant en bas à droite, 24/7" },
            ].map((c) => (
              <div key={c.label} className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300"><c.icon className="h-4 w-4" /></span>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{c.label}</p>
                  <p className="font-medium">{c.value}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-6">
          {searchParams.sent && <div className="mb-4"><Alert tone="success">Message envoyé. Nous revenons vers vous très vite.</Alert></div>}
          <form action={sendContactMessage} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="name">Nom</label>
                <input id="name" name="name" required className="input" defaultValue={session?.name ?? ""} />
              </div>
              <div>
                <label className="label" htmlFor="email">Email</label>
                <input id="email" name="email" type="email" required className="input" defaultValue={session?.email ?? ""} />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="subject">Sujet</label>
              <select id="subject" name="subject" className="input">
                <option>Question sur une commande</option>
                <option>Devenir vendeur</option>
                <option>Problème de paiement</option>
                <option>Partenariat / presse</option>
                <option>Autre</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="message">Message</label>
              <textarea id="message" name="message" rows={6} required className="input" placeholder="Décrivez votre demande…" />
            </div>
            <button className="btn-primary w-full py-3">Envoyer le message</button>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              En envoyant ce formulaire, vous acceptez notre politique de confidentialité. Les données sont conservées 3 ans maximum.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
