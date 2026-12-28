import { site } from "@/data/site";
import { Avatar } from "./menu-bar";

/**
 * The avatar, name and status shown at the top of a conversation. With `borrowed`, the
 * portrait is only an empty spot for flying-face.tsx, and the name waits for `named`.
 */
export function Contact({
  label,
  happy,
  borrowed,
  named = true,
}: {
  label: string;
  happy?: boolean;
  borrowed?: boolean;
  named?: boolean;
}) {
  return (
    <div className="group flex flex-col items-center">
      {borrowed ? <span data-slot="chat-face" className="size-24" /> : <Avatar className="size-24" happy={happy} />}
      <div
        className={`mt-2 flex flex-col items-center ${named ? "transition-[opacity,translate] delay-600 duration-400 ease-out" : "translate-y-4 opacity-0"}`}
      >
        <p className="text-xl font-semibold">{site.name}</p>
        <p className="flex items-center gap-1.5 text-sm text-soft">
          <span className="size-2 rounded-full bg-[#2fc552]" /> {label}
        </p>
      </div>
    </div>
  );
}
