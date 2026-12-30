"use client";

import { TrafficLights } from "../icons";
import { useOS } from "../os-provider";

/** The frame shared by the small apps. Its red button goes back to the Work folder. */
export function AppWindow({
  title,
  action,
  toolbar,
  className = "",
  children,
}: {
  title: string;
  action?: React.ReactNode;
  /** Takes the place of the title and has the rest of the bar to itself. */
  toolbar?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  const { t, app, closeApp, minimizeApp } = useOS();
  return (
    <section
      aria-label={title}
      className={`flex h-full flex-col overflow-hidden rounded-3xl bg-panel shadow-window ${className}`}
    >
      <header className="relative flex h-13 shrink-0 items-center px-5">
        <TrafficLights
          onClose={closeApp}
          label={`${t.close} ${title}`}
          onMinimize={() => app && minimizeApp(app)}
          minimizeLabel={`${t.minimize} ${title}`}
        />
        {toolbar ?? (
          <>
            <h2 className="absolute inset-x-20 truncate text-center text-sm font-semibold">{title}</h2>
            <div className="ml-auto">{action}</div>
          </>
        )}
      </header>
      {children}
    </section>
  );
}
