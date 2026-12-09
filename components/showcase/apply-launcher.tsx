"use client"

import { useEffect, useState } from "react"
import { ApplyModal, type ApplyModalProps } from "@/components/showcase/apply-modal"

type LauncherProps = Omit<ApplyModalProps, "open" | "onClose">

/**
 * Opens the booking modal from anywhere on the page.
 *
 * The buttons stay ordinary links to /apply and are intercepted here, so the
 * page still leads somewhere real if this never runs — and a middle click or
 * ⌘-click still opens the application form in a new tab, as a link should.
 */
export function ApplyLauncher(props: LauncherProps) {
  const [open, setOpen] = useState(false)

  // #apply opens it straight away, so the booking form can be linked to
  // directly — from an ad, a bio link, or a message.
  useEffect(() => {
    const check = () => {
      if (window.location.hash === "#apply") setOpen(true)
    }
    check()
    window.addEventListener("hashchange", check)
    return () => window.removeEventListener("hashchange", check)
  }, [])

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const trigger = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-apply]")
      if (!trigger) return
      event.preventDefault()
      setOpen(true)
    }
    document.addEventListener("click", onClick)
    return () => document.removeEventListener("click", onClick)
  }, [])

  return <ApplyModal {...props} open={open} onClose={() => setOpen(false)} />
}
