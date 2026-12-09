"use client"

import { useState } from "react"
import { DollarSign, ExternalLink, Ticket, Type } from "lucide-react"
import { AdminLandingPricing } from "@/components/admin-landing-pricing"
import { AdminLandingContent } from "@/components/admin-landing-content"
import { AdminReservations } from "@/components/admin-reservations"

const PAGE_URL = "https://mentorship.mentixtrading.com/"

const VIEWS = [
  { id: "pricing", label: "Price & Seats", icon: DollarSign },
  { id: "bookings", label: "Bookings", icon: Ticket },
  { id: "text", label: "Page Text", icon: Type },
] as const

type View = (typeof VIEWS)[number]["id"]

/**
 * Everything about the mentorship landing page in one place: what a seat
 * costs, who has booked one, and every word the page says.
 *
 * They were three separate screens, which meant changing an offer and
 * checking whether anyone had taken it were two different trips.
 */
export function AdminLanding() {
  const [view, setView] = useState<View>("pricing")

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {VIEWS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors ${
                view === item.id
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
              }`}
            >
              <item.icon className="h-4 w-4" /> {item.label}
            </button>
          ))}
        </div>

        <a
          href={PAGE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
        >
          Open the page <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {view === "pricing" && <AdminLandingPricing />}
      {view === "bookings" && <AdminReservations />}
      {view === "text" && <AdminLandingContent />}
    </div>
  )
}
