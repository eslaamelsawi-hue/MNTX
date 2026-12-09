"use client"

import { useCallback, useEffect, useState } from "react"
import { CheckCircle2, ExternalLink, Loader2, RefreshCw, Ticket, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { StatusPill } from "@/components/status-pill"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { MENTORSHIP_SESSIONS } from "@/lib/mentorship-sessions"

type Reservation = {
  id: string
  reference: string
  batch: string | null
  full_name: string
  email: string
  whatsapp: string
  country_code: string | null
  telegram_username: string | null
  discord_username: string | null
  trading_level: string | null
  blocker: string | null
  signature: string | null
  signed_at: string | null
  payment_method: string
  amount_usd: number
  amount_egp: number | null
  provider_order_id: string | null
  proof_key: string | null
  proof_url: string | null
  proof_reference: string | null
  status: "awaiting_payment" | "pending_verification" | "paid" | "rejected" | "cancelled"
  admin_note: string | null
  sessions: number | null
  submitted_at: string | null
  created_at: string
}

const METHOD_LABELS: Record<string, string> = {
  instapay: "InstaPay",
  crypto: "USDT",
  card: "Card",
  manual: "Bank / wallet",
}

const LEVEL_LABELS: Record<string, string> = {
  beginner: "Beginner",
  experienced: "Experienced",
  funded: "Funded account",
}

const STATUS_LABELS: Record<Reservation["status"], string> = {
  awaiting_payment: "Awaiting payment",
  pending_verification: "Needs review",
  paid: "Confirmed",
  rejected: "Rejected",
  cancelled: "Cancelled",
}

/**
 * Seats booked and paid for straight from the landing page.
 *
 * A booking holds a seat the moment the customer says they've paid, but it
 * only becomes real here — confirming is what sends them their welcome email
 * and grants the sessions, and nothing else in the system sets one to paid.
 */
export function AdminReservations() {
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState("")
  const [open, setOpen] = useState<string | null>(null)
  const [sessions, setSessions] = useState(String(MENTORSHIP_SESSIONS))
  const [note, setNote] = useState("")

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/admin/reservations")
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || "Failed to load reservations.")
        return
      }
      setReservations(data.reservations ?? [])
      setError("")
    } catch {
      setError("Failed to load reservations.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const decide = async (row: Reservation, status: Reservation["status"]) => {
    if (status === "paid" && !confirm(`Confirm ${row.reference}? This emails ${row.email} that their seat is booked.`)) {
      return
    }
    if (status === "rejected" && !confirm(`Reject ${row.reference}? The seat is released back into the batch.`)) {
      return
    }
    setBusy(row.id)
    try {
      const res = await fetch("/api/admin/reservations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: row.id,
          status,
          admin_note: note.trim() || undefined,
          sessions: status === "paid" ? sessions : undefined,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || "Couldn't save that.")
        return
      }
      setNote("")
      await load()
    } finally {
      setBusy(null)
    }
  }

  const needsReview = reservations.filter((r) => r.status === "pending_verification").length

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground">
        <RefreshCw className="mr-2 h-5 w-5 animate-spin" /> Loading...
      </div>
    )
  }

  return (
    <Card className="border-border bg-card">
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Ticket className="h-5 w-5 text-primary" /> Reservations
            {needsReview > 0 && (
              <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-xs font-bold text-amber-400">
                {needsReview} to review
              </span>
            )}
          </CardTitle>
          <CardDescription>
            Seats booked straight from the landing page. A booking holds a seat as soon as they say they&apos;ve
            paid — confirming it here is what makes it real and emails them to sign up for the client area.
          </CardDescription>
        </div>
        <Button size="sm" variant="outline" onClick={load}>
          <RefreshCw className="mr-2 h-4 w-4" /> Refresh
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">{error}</p>}

        {reservations.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">No reservations yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reference</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Paying by</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {reservations.map((row) => (
                  <>
                    <TableRow key={row.id}>
                      <TableCell className="font-mono text-xs">{row.reference}</TableCell>
                      <TableCell>
                        <p className="font-medium text-foreground">{row.full_name}</p>
                        <p className="text-xs text-muted-foreground">{row.email}</p>
                      </TableCell>
                      <TableCell className="text-sm">{METHOD_LABELS[row.payment_method] ?? row.payment_method}</TableCell>
                      <TableCell className="font-mono text-sm">
                        ${row.amount_usd}
                        {row.amount_egp ? (
                          <span className="block text-xs text-muted-foreground">{row.amount_egp} EGP</span>
                        ) : null}
                      </TableCell>
                      <TableCell>
                        <StatusPill
                          status={
                            row.status === "paid"
                              ? "paid"
                              : row.status === "rejected" || row.status === "cancelled"
                                ? "cancelled"
                                : "pending"
                          }
                          label={STATUS_LABELS[row.status]}
                          className="normal-case"
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs"
                          onClick={() => {
                            setOpen(open === row.id ? null : row.id)
                            setNote(row.admin_note ?? "")
                            setSessions(String(row.sessions ?? MENTORSHIP_SESSIONS))
                          }}
                        >
                          {open === row.id ? "Close" : "Review"}
                        </Button>
                      </TableCell>
                    </TableRow>

                    {open === row.id && (
                      <TableRow key={`${row.id}-detail`}>
                        <TableCell colSpan={6} className="bg-muted/30">
                          <div className="grid gap-4 py-3 md:grid-cols-2">
                            <div className="space-y-1.5 text-sm">
                              <p>
                                <span className="text-muted-foreground">WhatsApp: </span>
                                <span dir="ltr">{row.country_code} {row.whatsapp}</span>
                              </p>
                              <p>
                                <span className="text-muted-foreground">Telegram: </span>
                                <span dir="ltr">{row.telegram_username || "—"}</span>
                              </p>
                              <p>
                                <span className="text-muted-foreground">Discord: </span>
                                <span dir="ltr">{row.discord_username || "—"}</span>
                              </p>
                              <p>
                                <span className="text-muted-foreground">Level: </span>
                                {row.trading_level ? LEVEL_LABELS[row.trading_level] ?? row.trading_level : "—"}
                              </p>
                              <p>
                                <span className="text-muted-foreground">Batch: </span>
                                {row.batch ?? "—"}
                              </p>
                              <p>
                                <span className="text-muted-foreground">Signed: </span>
                                {row.signature || "—"}
                                {row.signed_at ? ` · ${new Date(row.signed_at).toLocaleDateString()}` : ""}
                              </p>
                              {row.blocker && (
                                <p className="whitespace-pre-wrap pt-1 text-xs text-muted-foreground">
                                  “{row.blocker}”
                                </p>
                              )}
                            </div>

                            <div className="space-y-3">
                              <div className="rounded-lg border border-border p-3">
                                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                  Proof of payment
                                </p>
                                {row.proof_url ? (
                                  <a
                                    href={row.proof_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-2 inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
                                  >
                                    <ExternalLink className="h-3.5 w-3.5" /> Open the file they uploaded
                                  </a>
                                ) : (
                                  <p className="mt-1 text-sm text-muted-foreground">Nothing uploaded.</p>
                                )}
                                {row.proof_reference && (
                                  <p className="mt-2 break-all font-mono text-xs text-foreground">
                                    {row.proof_reference}
                                  </p>
                                )}
                                {row.provider_order_id && (
                                  <p className="mt-2 text-xs text-muted-foreground">
                                    Checkout code: <span className="font-mono">{row.provider_order_id}</span>
                                  </p>
                                )}
                              </div>

                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <Label className="text-xs">Sessions to grant</Label>
                                  <Input
                                    type="number"
                                    min="1"
                                    max="24"
                                    value={sessions}
                                    onChange={(e) => setSessions(e.target.value)}
                                    className="h-9"
                                  />
                                </div>
                                <div>
                                  <Label className="text-xs">Note (internal)</Label>
                                  <Input value={note} onChange={(e) => setNote(e.target.value)} className="h-9" />
                                </div>
                              </div>

                              <div className="flex flex-wrap gap-2">
                                <Button
                                  size="sm"
                                  disabled={busy === row.id || row.status === "paid"}
                                  onClick={() => decide(row, "paid")}
                                  className="gap-1.5"
                                >
                                  {busy === row.id ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <CheckCircle2 className="h-4 w-4" />
                                  )}
                                  Confirm payment
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={busy === row.id}
                                  className="gap-1.5 border-red-500/30 text-red-400 hover:bg-red-500/10"
                                  onClick={() => decide(row, "rejected")}
                                >
                                  <XCircle className="h-4 w-4" /> Reject
                                </Button>
                              </div>
                              <p className="text-xs text-muted-foreground">
                                Confirming emails them to register for the client area. Rejecting frees the seat.
                              </p>
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
