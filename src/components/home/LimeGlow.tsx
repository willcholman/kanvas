"use client";

import { useEffect, useRef } from "react";

/** The lime light behind the phone. Fills its parent; styles are `lime-glow` in globals.css. */
export function LimeGlow() {
  const ref = useRef<HTMLDivElement>(null);

  // Only animate while it can be seen.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => el.toggleAttribute("data-paused", !entries[entries.length - 1].isIntersecting), {
      rootMargin: "100px 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return <div ref={ref} aria-hidden className="lime-glow absolute inset-0" />;
}
