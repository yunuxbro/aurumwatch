"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const REVEAL_SELECTOR = [
  ".page > *",
  ".card",
  ".metric-tile",
  ".source-card",
  ".hero-stat",
  ".data-table tbody tr",
].join(",");
const COUNT_SELECTOR = ".hero-price, .hero-stat .v, .stat-value, .forecast-metrics .v";
const SPOTLIGHT_SELECTOR = ".card, .metric-tile, .source-card, .hero-stat";

const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("reduce-motion");

/** Animate "Rs 317,400" / "+0.50%" / "59" style text from zero to its rendered value. */
function countUp(element) {
  if (element.dataset.counted) return;
  element.dataset.counted = "1";
  const text = element.textContent || "";
  const match = text.match(/-?[\d,]+(\.\d+)?/);
  if (!match) return;
  const target = Number(match[0].replaceAll(",", ""));
  if (!Number.isFinite(target) || target === 0) return;
  const decimals = match[1] ? match[1].length - 1 : 0;
  const grouped = match[0].includes(",") || Math.abs(target) >= 10000;
  const [prefix, suffix] = [text.slice(0, match.index), text.slice(match.index + match[0].length)];
  const format = (value) =>
    value.toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
      useGrouping: grouped,
    });
  const duration = 1400;
  const start = performance.now();
  const step = (now) => {
    if (!element.isConnected) return;
    const progress = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - progress, 4);
    element.textContent = `${prefix}${format(target * eased)}${suffix}`;
    if (progress < 1) requestAnimationFrame(step);
    else element.textContent = text;
  };
  requestAnimationFrame(step);
}

export default function MotionEffects() {
  const pathname = usePathname();

  // Header state + cursor spotlight are global and only need to be wired once.
  useEffect(() => {
    const root = document.documentElement;
    const onScroll = () => root.classList.toggle("is-scrolled", window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const onPointerMove = (event) => {
      const target = event.target instanceof Element ? event.target.closest(SPOTLIGHT_SELECTOR) : null;
      if (!target) return;
      const rect = target.getBoundingClientRect();
      target.style.setProperty("--mx", `${event.clientX - rect.left}px`);
      target.style.setProperty("--my", `${event.clientY - rect.top}px`);
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, []);

  // Scroll reveal + count-up re-run on every route change.
  useEffect(() => {
    if (reducedMotion() || !("IntersectionObserver" in window)) return undefined;
    const root = document.documentElement;
    root.classList.add("motion-ready");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          entry.target.querySelectorAll(COUNT_SELECTOR).forEach(countUp);
          if (entry.target.matches(COUNT_SELECTOR)) countUp(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );

    const register = () => {
      const elements = document.querySelectorAll(`.site-main :is(${REVEAL_SELECTOR})`);
      let batchIndex = 0;
      elements.forEach((element) => {
        if (element.classList.contains("reveal")) return;
        // Skip anything nested inside an element that already reveals, so it doesn't animate twice.
        if (element.parentElement?.closest(".reveal") && !element.matches(".data-table tbody tr")) return;
        element.classList.add("reveal");
        element.style.setProperty("--reveal-delay", `${Math.min(batchIndex, 6) * 0.07}s`);
        batchIndex += 1;
        observer.observe(element);
      });
    };

    register();
    // Client components (charts, tables) can mount after the first pass.
    const mutations = new MutationObserver(() => register());
    const main = document.querySelector(".site-main");
    if (main) mutations.observe(main, { childList: true, subtree: true });
    // Safety net: never leave content hidden if an observer callback is missed.
    const fallback = window.setTimeout(() => {
      document.querySelectorAll(".reveal:not(.is-visible)").forEach((element) => {
        const rect = element.getBoundingClientRect();
        if (rect.top < window.innerHeight) element.classList.add("is-visible");
      });
    }, 2500);

    return () => {
      observer.disconnect();
      mutations.disconnect();
      window.clearTimeout(fallback);
    };
  }, [pathname]);

  return null;
}
