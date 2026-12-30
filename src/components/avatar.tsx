import Image from "next/image";
import { site } from "@/data/site";

/** The thinking face, which smiles when its `group` is hovered. */
export function Avatar({ className = "", happy = false }: { className?: string; happy?: boolean }) {
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-full ${className}`}>
      <Image src={site.photo} alt="" fill sizes="160px" loading="eager" />
      <Image
        src={site.smile}
        alt=""
        fill
        sizes="160px"
        className={`transition-opacity duration-300 group-hover:opacity-100 ${happy ? "" : "opacity-0"}`}
      />
    </span>
  );
}
