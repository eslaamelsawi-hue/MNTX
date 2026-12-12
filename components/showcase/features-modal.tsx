"use client"

import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { alexandria } from "@/lib/fonts"
import type { FeatureGroup } from "@/lib/landing-content"
import s from "@/components/showcase/features-modal.module.css"

export type FeaturesModalProps = {
  label: string
  heading: string
  sub: string
  groups: FeatureGroup[]
  className?: string
}

/**
 * The full feature list, behind a button rather than down the page.
 *
 * It's the same list the standalone features page carries, shown here so
 * someone deciding can read all of it without leaving the booking flow.
 */
export function FeaturesModal({ label, heading, sub, groups, className }: FeaturesModalProps) {
  const [open, setOpen] = useState(false)
  // The button sits inside the hero, which is its own stacking context — so
  // the overlay has to be rendered at the top of the document or the sticky
  // nav and the phone's bottom bar paint over it.
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener("keydown", onKey)
    }
  }, [open])

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {label}
      </button>

      {open && mounted && createPortal(
        <div
          // Rendered at the top of the document, so it is outside the page's
          // own RTL/Arabic wrapper and has to declare both for itself.
          dir="rtl"
          lang="ar"
          className={`${alexandria.className} ${s.overlay}`}
          role="dialog"
          aria-modal="true"
          aria-label={heading}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setOpen(false)
          }}
        >
          <div className={s.panel}>
            <button type="button" className={s.close} onClick={() => setOpen(false)} aria-label="إغلاق">
              ✕
            </button>

            <h2 className={s.heading}>{heading}</h2>
            <p className={s.sub}>{sub}</p>

            <div className={s.groups}>
              {groups.map((group) => (
                <section key={group.title} className={s.group}>
                  <h3>
                    {group.title}
                    {group.badge && <span className={s.badge} dir="auto">{group.badge}</span>}
                  </h3>
                  <ul>
                    {group.items.map((item) => (
                      <li key={item}>
                        <i aria-hidden="true">✓</i>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>

            <div className={s.footer}>
              <a href="/apply" data-apply className={s.cta} onClick={() => setOpen(false)}>
                احجز مقعدك <span aria-hidden="true">←</span>
              </a>
              <button type="button" className={s.back} onClick={() => setOpen(false)}>
                إغلاق
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
