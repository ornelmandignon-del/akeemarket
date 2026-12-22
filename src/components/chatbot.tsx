"use client";

import { useState } from "react";
import { Bot, MessageCircle, Send, X } from "lucide-react";

type Msg = { from: "bot" | "user"; text: string };

const answers: { match: RegExp; reply: string }[] = [
  { match: /livraison|delai|délai|expedition|expédition/i, reply: "La livraison standard prend 3 à 5 jours ouvrés (4,90 € par vendeur, offerte dès 80 €). L'option express ajoute 6,90 €." },
  { match: /retour|remboursement|echange|échange/i, reply: "Vous avez 14 jours pour retourner un article. Ouvrez « Mes commandes », choisissez la commande, puis « Demander un retour ». Le remboursement arrive sous 5 jours après réception." },
  { match: /paiement|carte|paypal|stripe|virement/i, reply: "Le paiement se fait par virement bancaire. Les coordonnées du compte s'affichent après la commande et sont aussi envoyées par email." },
  { match: /vendre|vendeur|boutique|commission/i, reply: "Pour vendre, cliquez sur « Devenir vendeur ». La commission est de 10 % par défaut. L'inscription est gratuite, la validation KYC prend 24 à 48 h." },
  { match: /suivi|commande|tracking|colis/i, reply: "Le suivi est dans « Mon compte › Mes commandes ». Vous recevez aussi un email et une notification à chaque changement de statut." },
  { match: /promo|code|reduction|réduction/i, reply: "Essayez le code BIENVENUE10 (−10 % dès 30 €) ou FLASH15 (−15 % dès 50 €)." },
  { match: /compte|inscription|connexion|mot de passe/i, reply: "Créez un compte en 30 secondes avec votre email. Mot de passe oublié ? Utilisez le lien « Mot de passe oublié » sur la page de connexion." },
  { match: /contact|humain|support|conseiller/i, reply: "Notre équipe répond sous 24 h via la page Contact ou depuis « Aide › Support ». Vous pouvez aussi ouvrir un ticket dans votre espace client." },
];

export function Chatbot({ locale }: { locale: string }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([
    { from: "bot", text: "Bonjour 👋 Je suis l'assistant Akeemarket. Livraison, retours, paiement, vente… posez votre question." },
  ]);

  function send(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    const found = answers.find((a) => a.match.test(text));
    const reply =
      found?.reply ??
      "Je transmets votre question à notre équipe support. Vous pouvez aussi ouvrir un ticket depuis « Aide ». Une réponse arrive sous 24 h.";
    setMsgs((m) => [...m, { from: "user", text }, { from: "bot", text: reply }]);
    setInput("");
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Ouvrir l'assistant"
        className="fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-action-400 text-white shadow-pop transition hover:bg-action-500"
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
      </button>

      {open && (
        <div className="fixed bottom-24 right-4 z-40 flex w-[min(92vw,370px)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-pop dark:border-slate-800 dark:bg-slate-900" role="dialog" aria-label="Assistant Akeemarket">
          <div className="flex items-center gap-2.5 bg-brand-600 px-4 py-3 text-white">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-white/15">
              <Bot className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <p className="text-sm font-semibold">Assistant Akeemarket</p>
              <p className="text-[11px] text-white/75">Réponse immédiate · 24/7</p>
            </div>
          </div>
          <div className="flex h-72 flex-col gap-2 overflow-y-auto bg-mist p-3 dark:bg-slate-950">
            {msgs.map((m, i) => (
              <div
                key={i}
                className={
                  m.from === "bot"
                    ? "max-w-[85%] self-start rounded-2xl rounded-tl-sm bg-white px-3 py-2 text-[13px] text-slate-700 shadow-sm dark:bg-slate-800 dark:text-slate-200"
                    : "max-w-[85%] self-end rounded-2xl rounded-tr-sm bg-brand-600 px-3 py-2 text-[13px] text-white"
                }
              >
                {m.text}
              </div>
            ))}
          </div>
          <form onSubmit={send} className="flex items-center gap-2 border-t border-slate-200 p-2.5 dark:border-slate-800">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Écrivez votre message…"
              aria-label="Message à l'assistant"
              className="input !py-2 !text-[13px]"
            />
            <button type="submit" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-action-400 text-white hover:bg-action-500" aria-label="Envoyer">
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
