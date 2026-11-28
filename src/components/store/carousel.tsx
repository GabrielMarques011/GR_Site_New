"use client";

import { useRef, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils/cn";

/**
 * Carrossel horizontal simples (scroll nativo com snap, sem lib externa):
 * mostra ~3 itens por vez a partir do `sm` e um pouco mais de 1 no mobile
 * (com uma "espiada" do próximo, convidando a arrastar). As setas só
 * aparecem a partir do `sm` — no touch o gesto de arrastar já resolve.
 */
export function Carousel({
  items,
  className,
}: {
  items: ReactNode[];
  className?: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);

  function scrollByCard(direction: 1 | -1) {
    const track = trackRef.current;
    if (!track) return;
    const card = track.firstElementChild as HTMLElement | null;
    const step = card
      ? card.getBoundingClientRect().width + 16
      : track.clientWidth * 0.8;
    track.scrollBy({ left: direction * step, behavior: "smooth" });
  }

  return (
    <div className={cn("relative", className)}>
      <div
        ref={trackRef}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-1 pt-6 -mt-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item, index) => (
          <div
            key={index}
            className="w-[78%] shrink-0 snap-start sm:w-[calc((100%-2rem)/3)]"
          >
            {item}
          </div>
        ))}
      </div>

      {items.length > 3 && (
        <>
          <button
            type="button"
            aria-label="Ver itens anteriores"
            onClick={() => scrollByCard(-1)}
            className="focus-ring absolute left-0 top-1/2 hidden size-9 -translate-x-3 -translate-y-1/2 items-center justify-center rounded-full border border-ink-100 bg-white text-ink-700 shadow-md shadow-ink-900/10 transition hover:bg-lilac-50 sm:flex"
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            aria-label="Ver mais itens"
            onClick={() => scrollByCard(1)}
            className="focus-ring absolute right-0 top-1/2 hidden size-9 -translate-y-1/2 translate-x-3 items-center justify-center rounded-full border border-ink-100 bg-white text-ink-700 shadow-md shadow-ink-900/10 transition hover:bg-lilac-50 sm:flex"
          >
            <ChevronRight className="size-5" />
          </button>
        </>
      )}
    </div>
  );
}
