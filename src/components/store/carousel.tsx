"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils/cn";

const AUTOPLAY_INTERVAL_MS = 4000;
const RESUME_AFTER_INTERACTION_MS = 5000;

/**
 * Carrossel horizontal simples (scroll nativo com snap, sem lib externa):
 * mostra ~2 itens por vez no mobile (com uma "espiada" do próximo), 3 no
 * tablet e 4 no desktop. Avança sozinho a cada alguns segundos; qualquer
 * interação do usuário (seta ou arrastar) pausa o avanço automático, que
 * volta a rodar depois de um tempo sem nenhuma nova interação.
 */
export function Carousel({
  items,
  className,
}: {
  items: ReactNode[];
  className?: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);
  const resumeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function scrollByCard(direction: 1 | -1) {
    const track = trackRef.current;
    if (!track) return;
    const card = track.firstElementChild as HTMLElement | null;
    const step = card
      ? card.getBoundingClientRect().width + 16
      : track.clientWidth * 0.8;
    track.scrollBy({ left: direction * step, behavior: "smooth" });
  }

  function pauseAndScheduleResume() {
    pausedRef.current = true;
    if (resumeTimeoutRef.current) clearTimeout(resumeTimeoutRef.current);
    resumeTimeoutRef.current = setTimeout(() => {
      pausedRef.current = false;
    }, RESUME_AFTER_INTERACTION_MS);
  }

  function handleArrowClick(direction: 1 | -1) {
    scrollByCard(direction);
    pauseAndScheduleResume();
  }

  useEffect(() => {
    const id = setInterval(() => {
      const track = trackRef.current;
      if (!track || pausedRef.current) return;
      if (track.scrollWidth <= track.clientWidth + 4) return;

      const atEnd =
        track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
      if (atEnd) {
        track.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        scrollByCard(1);
      }
    }, AUTOPLAY_INTERVAL_MS);

    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    return () => {
      if (resumeTimeoutRef.current) clearTimeout(resumeTimeoutRef.current);
    };
  }, []);

  return (
    <div className={cn("relative", className)}>
      <div
        ref={trackRef}
        onPointerDown={pauseAndScheduleResume}
        onWheel={pauseAndScheduleResume}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-1 pt-6 -mt-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item, index) => (
          <div
            key={index}
            className="w-[52%] shrink-0 snap-start sm:w-[calc((100%-1.5rem)/3)] lg:w-[calc((100%-2.25rem)/4)]"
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
            onClick={() => handleArrowClick(-1)}
            className="focus-ring absolute left-0 top-1/2 hidden size-9 -translate-x-3 -translate-y-1/2 items-center justify-center rounded-full border border-ink-100 bg-white text-ink-700 shadow-md shadow-ink-900/10 transition hover:bg-lilac-50 sm:flex"
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            aria-label="Ver mais itens"
            onClick={() => handleArrowClick(1)}
            className="focus-ring absolute right-0 top-1/2 hidden size-9 -translate-y-1/2 translate-x-3 items-center justify-center rounded-full border border-ink-100 bg-white text-ink-700 shadow-md shadow-ink-900/10 transition hover:bg-lilac-50 sm:flex"
          >
            <ChevronRight className="size-5" />
          </button>
        </>
      )}
    </div>
  );
}
