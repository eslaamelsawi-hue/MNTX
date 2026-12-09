"use client"

import { useCallback, useEffect, useState } from "react"
import { Loader2, RefreshCw, Save, Tag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

/** The settings this panel owns, and what an empty row means for each. */
const KEYS = [
  "mentorship_price",
  "mentorship_discount_percent",
  "mentorship_intro_price",
  "mentorship_intro_seats",
  "mentorship_batch",
  "mentorship_batch_seats",
] as const

type Key = (typeof KEYS)[number]
type Form = Record<Key, string>

const EMPTY: Form = {
  mentorship_price: "",
  mentorship_discount_percent: "",
  mentorship_intro_price: "",
  mentorship_intro_seats: "",
  mentorship_batch: "",
  mentorship_batch_seats: "",
}

const money = (value: number) => `$${Math.round(value)}`

/**
 * What a seat costs, and how many there are — everything the landing page
 * puts a number on.
 *
 * The same figures drive the booking modal and the amount actually charged,
 * so there is one place to change them and the page can't advertise a price
 * the checkout doesn't honour.
 */
export function AdminLandingPricing() {
  const [form, setForm] = useState<Form>(EMPTY)
  const [taken, setTaken] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [settingsRes, optionsRes] = await Promise.all([
        fetch("/api/admin/settings"),
        fetch("/api/mentorship/payment-options"),
      ])
      const settings = await settingsRes.json()
      if (!settingsRes.ok) {
        setError(settings.error || "Failed to load the pricing.")
        return
      }
      const stored: Record<string, string> = settings.settings || {}
      const next = { ...EMPTY }
      for (const key of KEYS) next[key] = stored[key] ?? ""
      if (!next.mentorship_price) next.mentorship_price = "1200"
      if (!next.mentorship_discount_percent) next.mentorship_discount_percent = "50"
      if (!next.mentorship_intro_price) next.mentorship_intro_price = "0"
      if (!next.mentorship_intro_seats) next.mentorship_intro_seats = "0"
      if (!next.mentorship_batch_seats) next.mentorship_batch_seats = "5"
      setForm(next)

      // How many of the batch's seats are already gone, read back from the
      // same endpoint the page uses.
      if (optionsRes.ok) {
        const options = await optionsRes.json()
        const seatsLeftAtIntro = Number(options.introSeatsLeft ?? 0)
        const introSeats = Number(next.mentorship_intro_seats) || 0
        setTaken(Math.max(0, introSeats - seatsLeftAtIntro))
      }
      setError("")
    } catch {
      setError("Failed to load the pricing.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const set = (key: Key, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setMessage("")
  }

  const list = Number(form.mentorship_price)
  const discount = Number(form.mentorship_discount_percent)
  const introPrice = Number(form.mentorship_intro_price)
  const introSeats = Number(form.mentorship_intro_seats)
  const batchSeats = Number(form.mentorship_batch_seats)

  const standard = Number.isFinite(list) && Number.isFinite(discount) ? list * (1 - discount / 100) : NaN
  const introActive = introPrice > 0 && introSeats > 0

  /** The discount needed to land on a given price — what the page will show. */
  const percentFor = (price: number) => (list > 0 ? ((1 - price / list) * 100).toFixed(1) : "—")

  const save = async () => {
    setError("")
    setMessage("")
    if (!(list > 0)) return setError("Price must be greater than 0.")
    if (!Number.isFinite(discount) || discount < 0 || discount > 100) return setError("Discount must be between 0 and 100.")
    if (!Number.isFinite(introPrice) || introPrice < 0) return setError("Opening price cannot be negative.")
    if (!Number.isInteger(introSeats) || introSeats < 0) return setError("Opening seats must be a whole number.")
    if (!Number.isInteger(batchSeats) || batchSeats < 0 || batchSeats > 100) return setError("Seats must be a whole number between 0 and 100.")
    if (form.mentorship_batch && !/^\d{4}-(0[1-9]|1[0-2])$/.test(form.mentorship_batch)) {
      return setError("Pick a month, or clear it to follow the current month.")
    }

    setSaving(true)
    try {
      for (const key of KEYS) {
        const res = await fetch("/api/admin/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key, value: form[key] }),
        })
        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          setError(data.error || `Couldn't save ${key}.`)
          return
        }
      }
      setMessage("Saved — the page shows the new price on its next load.")
      await load()
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-10 text-muted-foreground">
        <RefreshCw className="mr-2 h-5 w-5 animate-spin" /> Loading...
      </div>
    )
  }

  return (
    <Card className="border-border bg-card">
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Tag className="h-5 w-5 text-primary" /> Price &amp; Seats
          </CardTitle>
          <CardDescription>
            What a seat costs and how many there are. These are the same numbers the booking modal quotes and
            the checkout charges, so the page can never advertise a price that isn&apos;t honoured. The list
            price and discount are the mentorship&apos;s own — changing them also changes what an approved
            applicant from /apply pays.
          </CardDescription>
        </div>
        <Button size="sm" variant="outline" onClick={load} disabled={saving}>
          <RefreshCw className="mr-2 h-4 w-4" /> Reload
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">{error}</p>}
        {message && <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-400">{message}</p>}

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <Label className="text-xs">List price (USD)</Label>
            <Input type="number" min="1" value={form.mentorship_price} onChange={(e) => set("mentorship_price", e.target.value)} className="h-9" />
            <p className="mt-1 text-[11px] text-muted-foreground">Shown struck through.</p>
          </div>
          <div>
            <Label className="text-xs">Discount %</Label>
            <Input type="number" min="0" max="100" step="0.01" value={form.mentorship_discount_percent} onChange={(e) => set("mentorship_discount_percent", e.target.value)} className="h-9" />
            <p className="mt-1 text-[11px] text-muted-foreground">Off the list price.</p>
          </div>
          <div>
            <Label className="text-xs">Normal price</Label>
            <div className="flex h-9 items-center rounded-md border border-border bg-muted/40 px-3 font-mono text-sm font-bold text-primary">
              {Number.isFinite(standard) ? money(standard) : "—"}
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">What everyone pays.</p>
          </div>
        </div>

        <div className="rounded-lg border border-dashed border-border p-3">
          <p className="text-xs font-semibold text-foreground">Opening offer</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            A launch price for the first seats of the open batch. Once they&apos;re taken the price goes back to
            the normal one by itself. Set the price to 0 to switch the offer off.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div>
              <Label className="text-xs">Opening price (USD)</Label>
              <Input type="number" min="0" value={form.mentorship_intro_price} onChange={(e) => set("mentorship_intro_price", e.target.value)} className="h-9" />
            </div>
            <div>
              <Label className="text-xs">For how many seats</Label>
              <Input type="number" min="0" value={form.mentorship_intro_seats} onChange={(e) => set("mentorship_intro_seats", e.target.value)} className="h-9" />
            </div>
            <div>
              <Label className="text-xs">Used so far</Label>
              <div className="flex h-9 items-center rounded-md border border-border bg-muted/40 px-3 font-mono text-sm">
                {taken === null ? "—" : `${Math.min(taken, introSeats)}/${introSeats || 0}`}
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <Label className="text-xs">Open batch</Label>
            <Input type="month" value={form.mentorship_batch} onChange={(e) => set("mentorship_batch", e.target.value)} className="h-9" />
            <p className="mt-1 text-[11px] text-muted-foreground">Empty follows the current month.</p>
          </div>
          <div>
            <Label className="text-xs">Seats in the batch</Label>
            <Input type="number" min="0" max="100" value={form.mentorship_batch_seats} onChange={(e) => set("mentorship_batch_seats", e.target.value)} className="h-9" />
          </div>
          <div>
            <Label className="text-xs">Seats taken</Label>
            <div className="flex h-9 items-center rounded-md border border-border bg-muted/40 px-3 font-mono text-sm">
              {taken === null ? "—" : `${taken}/${batchSeats || 0}`}
            </div>
          </div>
        </div>

        {/* What the page will actually say, before anything is saved. */}
        <div className="rounded-lg border border-primary/30 bg-primary/5 p-3">
          <p className="text-xs font-semibold text-foreground">The page will show</p>
          <div className="mt-2 space-y-1 font-mono text-sm">
            {introActive && (
              <p className="text-primary">
                now · {money(introPrice)} <span className="text-muted-foreground">(was {money(list)}, −{percentFor(introPrice)}%)</span>
                <span className="font-sans text-xs text-muted-foreground"> — for the first {introSeats} seat{introSeats === 1 ? "" : "s"}</span>
              </p>
            )}
            <p className={introActive ? "text-muted-foreground" : "text-primary"}>
              {introActive ? "after" : "now"} · {Number.isFinite(standard) ? money(standard) : "—"}{" "}
              <span className="text-muted-foreground">(was {money(list)}, −{percentFor(standard)}%)</span>
            </p>
          </div>
        </div>

        <Button onClick={save} disabled={saving}>
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          Save price &amp; seats
        </Button>
      </CardContent>
    </Card>
  )
}
