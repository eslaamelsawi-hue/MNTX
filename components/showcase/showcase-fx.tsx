"use client"

import { useEffect } from "react"

/**
 * The page's motion, attached rather than inlined: sections fade up as they
 * enter view, and cards light up under the pointer. It targets data
 * attributes, not class names, because the stylesheet is a CSS module and its
 * class names are hashed at build time.
 *
 * Nothing here is required to read the page — the reveal styles only switch on
 * once this runs, so with JavaScript off or still loading everything is
 * already visible.
 */
export function ShowcaseFx() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>("[data-showcase]")
    if (!root) return

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    root.dataset.fx = "on"

    const targets = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"))
    let observer: IntersectionObserver | undefined

    if (reduced || typeof IntersectionObserver === "undefined") {
      targets.forEach((el) => el.classList.add("shown"))
    } else {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue
            entry.target.classList.add("shown")
            observer?.unobserve(entry.target)
          }
        },
        { rootMargin: "0px 0px -12% 0px", threshold: 0.12 }
      )
      targets.forEach((el) => observer?.observe(el))
    }

    // Light the card the pointer is over. Skipped on touch, where there is no
    // hover and the listener would only cost scroll performance.
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches
    const onMove = (event: PointerEvent) => {
      const card = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-card]")
      if (!card) return
      const rect = card.getBoundingClientRect()
      card.style.setProperty("--mx", `${event.clientX - rect.left}px`)
      card.style.setProperty("--my", `${event.clientY - rect.top}px`)
    }
    if (fine) root.addEventListener("pointermove", onMove)

    return () => {
      observer?.disconnect()
      if (fine) root.removeEventListener("pointermove", onMove)
    }
  }, [])

  return null
}
