"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { useOS, type AppId } from "../os-provider";

/**
 * The window a widget grows into, see useGenie, or one that looks like it and just closes. What is in it only shows once the window has some
 * size, because the widget itself holds something shorter.
 */
export function WidgetWindow({
  id,
  title,
  footer,
  onClose,
  children,
}: {
  id: AppId;
  title: string;
  footer?: React.ReactNode;
  /** Instead of going back into its widget. */
  onClose?: () => void;
  children: React.ReactNode;
}) {
  const { t, app, minimizeApp } = useOS();
  const shown = app === id;
  const root = useRef<HTMLElement>(null);
  const was = useRef(false);

  // The focus goes along into the window, and back to the widget.
  useEffect(() => {
    if (shown) root.current!.focus({ preventScroll: true });
    else if (was.current) document.querySelector<HTMLElement>(`[data-widget=${id}] button`)?.focus({ preventScroll: true });
    was.current = shown;
  }, [shown, id]);

  return (
    <section
      ref={root}
      tabIndex={-1}
      aria-label={title}
      data-lenis-prevent
      className="size-full overflow-hidden rounded-3xl bg-panel shadow-window outline-none"
    >
      {/* `--unscale` goes from about 2 on the widget to 1, so this keeps pace with the window. */}
      <div className="flex size-full flex-col opacity-[clamp(0,(1.6-var(--unscale,1))*2.5,1)]">
        <header className="flex shrink-0 items-center justify-between px-5 pt-4 pb-3 lg:px-8 lg:pt-6">
          <h2 className="text-3xl font-bold tracking-tight">{title}</h2>
          <button
            type="button"
            onClick={onClose ?? (() => minimizeApp(id))}
            aria-label={`${t.close} ${title}`}
            className="grid size-11 place-items-center rounded-full bg-chip transition-transform active:scale-95"
          >
            <X className="size-5" />
          </button>
        </header>
        {children}
        {footer && <footer className="flex shrink-0 items-center justify-between px-5 pt-3 pb-4 lg:px-8 lg:pb-6">{footer}</footer>}
      </div>
    </section>
  );
}
