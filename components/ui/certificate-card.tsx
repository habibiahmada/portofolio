"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";

interface CertificateCardProps {
  id: string;
  title: string;
  org: string;
  thumb: string;
  index: number;
  onOpen: () => void;
}

export function CertificateCard({
  title,
  thumb,
  index,
  onOpen,
}: CertificateCardProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      style={{ animationDelay: `${index * 50}ms` }}
      className={cn(
        "group relative flex flex-col overflow-hidden text-left cursor-pointer",
        "border border-black/5 dark:border-white/5",
        "bg-white dark:bg-zinc-950",
        "hover:border-black/15 dark:hover:border-white/15",
        "hover:shadow-xl hover:shadow-black/5 dark:hover:shadow-black/40",
        "transition-all duration-500",
        "animate-fade-in-up",
      )}
    >
      {/* Image - full card */}
      <div className="relative aspect-3/2 overflow-hidden flex-1">
        <Image
          src={thumb}
          alt={title}
          fill
          className="object-contain transition-all duration-700 group-hover:scale-105"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 33vw, 25vw"
        />
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-linear-to-t from-black/10 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      </div>
    </button>
  );
}
