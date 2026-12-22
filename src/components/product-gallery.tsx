"use client";

import { useState } from "react";
import Image from "next/image";
import { ZoomIn } from "lucide-react";

export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);

  // Doublons retirés, aucune limite de nombre : toutes les images distinctes restent disponibles.
  const unique = Array.from(new Set(images.map((img) => img.trim()).filter(Boolean)));
  const list = unique.length ? unique : [""];
  const current = Math.min(active, list.length - 1);

  // Les vignettes ne montrent que les autres images : l'image affichée en grand n'apparaît jamais deux fois.
  const others = list.map((img, index) => ({ img, index })).filter((entry) => entry.index !== current);

  return (
    <div>
      <div
        className="relative aspect-square cursor-zoom-in overflow-hidden rounded-2xl border border-slate-200 bg-mist dark:border-slate-800 dark:bg-slate-900"
        onClick={() => setZoom(true)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && setZoom(true)}
        aria-label="Agrandir l'image"
      >
        {list[current] && (
          <Image
            src={list[current]}
            alt={name}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 560px"
            unoptimized={!list[current].startsWith("/")}
            className="object-cover"
          />
        )}
        <span className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-medium text-slate-600 shadow-sm backdrop-blur dark:bg-slate-900/80 dark:text-slate-300">
          <ZoomIn className="h-3.5 w-3.5" /> Cliquer pour agrandir
        </span>
      </div>

      {others.length > 0 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {others.map(({ img, index }) => (
            <button
              key={`${index}-${img}`}
              type="button"
              onClick={() => setActive(index)}
              className="w-20 shrink-0 overflow-hidden rounded-xl border-2 border-transparent opacity-80 transition hover:opacity-100 sm:w-24"
              aria-label={`Voir l'image ${index + 1}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img} alt="" loading="lazy" decoding="async" className="aspect-square w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {zoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4" onClick={() => setZoom(false)} role="dialog" aria-modal="true" aria-label="Image agrandie">
          <button className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20" aria-label="Fermer" onClick={() => setZoom(false)}>
            ✕
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={list[current]} alt={name} className="max-h-[90vh] max-w-full rounded-xl object-contain" />
        </div>
      )}
    </div>
  );
}
