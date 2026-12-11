"use client";
import { motion } from "framer-motion";
import clsx from "clsx";
import { PHOTOS, type PhotoKey } from "@/lib/photos";

/* Редакционная фотография: проявляется шторкой при прокрутке, медленный наезд при наведении, подпись как в журнале */
export default function Photo({ k, w = 1400, className, ratio, caption, n, eager, still }: { k: PhotoKey; w?: number; className?: string; ratio?: string; caption?: boolean; n?: string; eager?: boolean; still?: boolean }) {
  const p = PHOTOS[k];
  if (still)
    return (
      <figure className={clsx("photo", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.src(w)} alt={p.alt} className="absolute inset-0 text-transparent" loading="eager" />
      </figure>
    );
  return (
    <figure className={clsx("group", className)}>
      <motion.div
        className={clsx("photo", ratio)}
        initial={{ clipPath: "inset(0 0 100% 0)" }}
        whileInView={{ clipPath: "inset(0 0 0% 0)" }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 1.3, ease: [0.65, 0, 0.35, 1] }}
      >
        <motion.img
          src={p.src(w)}
          srcSet={`${p.src(Math.round(w / 2))} ${Math.round(w / 2)}w, ${p.src(w)} ${w}w`}
          sizes="(max-width: 768px) 100vw, 50vw"
          alt={p.alt}
          className="text-transparent"
          loading={eager ? "eager" : "lazy"}
          initial={{ scale: 1.12 }}
          whileInView={{ scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.8, ease: [0.2, 0.7, 0.2, 1] }}
        />
      </motion.div>
      {caption && (
        <figcaption className="mt-3 flex items-baseline justify-between gap-4 text-[11px] uppercase tracking-[.16em] text-mute">
          <span>{n && <span className="mr-2 text-cobalt">{n}</span>}{p.place || p.alt}</span>
          <span className="normal-case tracking-normal italic font-serif text-[13px]">Фото: {p.credit}</span>
        </figcaption>
      )}
    </figure>
  );
}
