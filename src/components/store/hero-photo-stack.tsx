import Image from "next/image";
import { Sparkles } from "lucide-react";

import { isAllowedImageUrl } from "@/lib/utils/image-host";

const SEGMENT_SECONDS = 5;
const FADE_SECONDS = 1.2;

/**
 * Pilha de fotos "estilo polaroid" em destaque ao lado do texto do hero,
 * com o mesmo crossfade (só CSS) usado no fundo da seção — mas aqui a foto
 * fica nítida e emoldurada, pra dar a sensação de produto de verdade em vez
 * de só textura de fundo. Os pontinhos embaixo usam a mesma animação/tempo
 * da foto, então "acendem" em sincronia com a foto visível no momento.
 */
export function HeroPhotoStack({ images }: { images: string[] }) {
  const photos = images.filter(isAllowedImageUrl).slice(0, 5);
  if (photos.length === 0) return null;

  const totalDuration = photos.length * SEGMENT_SECONDS;
  const fadePercent = (FADE_SECONDS / totalDuration) * 100;
  const segmentPercent = 100 / photos.length;

  return (
    <div className="relative mx-auto w-52 shrink-0 sm:w-64 lg:w-72">
      <style>{`
        @keyframes hero-photo-crossfade {
          0% { opacity: 0; }
          ${fadePercent.toFixed(2)}% { opacity: 1; }
          ${(segmentPercent - fadePercent).toFixed(2)}% { opacity: 1; }
          ${segmentPercent.toFixed(2)}% { opacity: 0; }
          100% { opacity: 0; }
        }
      `}</style>

      <div className="relative aspect-[4/5]">
        {/* Cartões de acento atrás, rotacionados, pra dar volume à pilha */}
        <div
          aria-hidden
          className="absolute inset-0 translate-x-4 translate-y-4 rotate-6 rounded-[1.75rem] bg-lilac-300/70"
        />
        <div
          aria-hidden
          className="absolute inset-0 -translate-x-3 translate-y-1 -rotate-6 rounded-[1.75rem] bg-white shadow-lg shadow-lilac-900/15"
        />

        {/* Foto principal, com crossfade */}
        <div className="absolute inset-0 overflow-hidden rounded-[1.75rem] border-4 border-white shadow-2xl shadow-lilac-900/30">
          {photos.map((src, index) => (
            <div
              key={src}
              className="absolute inset-0 opacity-0"
              style={{
                animation: `hero-photo-crossfade ${totalDuration}s ease-in-out infinite`,
                animationDelay: `${index * SEGMENT_SECONDS}s`,
              }}
            >
              <Image
                src={src}
                alt=""
                fill
                priority={index === 0}
                sizes="(min-width: 1024px) 18rem, 14rem"
                className="object-cover"
              />
            </div>
          ))}
        </div>

        {/* Brilhos decorativos */}
        <Sparkles
          aria-hidden
          className="absolute -right-3 -top-3 size-7 animate-pulse text-lilac-400"
        />
        <Sparkles
          aria-hidden
          className="absolute -bottom-2 -left-3 size-5 text-lilac-300"
          style={{ animationDelay: "0.8s" }}
        />
      </div>

      {photos.length > 1 && (
        <div className="mt-5 flex items-center justify-center gap-1.5">
          {photos.map((src, index) => (
            <span key={src} className="relative size-1.5">
              <span className="absolute inset-0 rounded-full bg-lilac-200" />
              <span
                className="absolute inset-0 rounded-full bg-lilac-600 opacity-0"
                style={{
                  animation: `hero-photo-crossfade ${totalDuration}s ease-in-out infinite`,
                  animationDelay: `${index * SEGMENT_SECONDS}s`,
                }}
              />
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
