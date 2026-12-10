"use client";

import { useState } from "react";
import { ZoomIn } from "lucide-react";

export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  const list = images.length ? images : [""];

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
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={list[active]} alt={name} className="h-full w-full object-cover" />
        <span className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-medium text-slate-600 shadow-sm backdrop-blur dark:bg-slate-900/80 dark:text-slate-300">
          <ZoomIn className="h-3.5 w-3.5" /> Cliquer pour agrandir
        </span>
      </div>

      {list.length > 1 && (
        <div className="mt-3 grid grid-cols-3 gap-2">
          {list.map((img, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setActive(i)}
              className={`overflow-hidden rounded-xl border-2 ${i === active ? "border-brand-600" : "border-transparent opacity-80 hover:opacity-100"}`}
              aria-label={`Image ${i + 1}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img} alt="" className="aspect-square w-full object-cover" />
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
          <img src={list[active]} alt={name} className="max-h-[90vh] max-w-full rounded-xl object-contain" />
        </div>
      )}
    </div>
  );
}
