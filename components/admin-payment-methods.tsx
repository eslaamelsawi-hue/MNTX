"use client"

import { useCallback, useEffect, useState } from "react"
import { Plus, RefreshCw, Trash2, Wallet } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"

type Method = {
  id: string
  name: string
  name_ar: string | null
  account_details: string | null
  instructions: string | null
  instructions_ar: string | null
  is_active: boolean
  sort_order: number
}

/**
 * The manual methods a client can be asked to pay through — a bank, a wallet,
 * anything that isn't a card or crypto checkout. Each one carries the account
 * the money goes to and how to send it, and an invoice points at one of them.
 */
export function AdminPaymentMethods() {
  const [methods, setMethods] = useState<Method[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState("")
  const [newName, setNewName] = useState("")

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/admin/payment-methods")
      const data = await res.json()
      if (!res.ok) { setError(data.error || "Failed to load payment methods."); return }
      setMethods(data.methods ?? [])
      setError("")
    } catch {
      setError("Failed to load payment methods.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const save = async (id: string, patch: Partial<Method>) => {
    setMethods((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)))
    setBusy(id)
    try {
      const res = await fetch("/api/admin/payment-methods", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...patch }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error || "Couldn't save that change.")
        load()
      }
    } finally {
      setBusy(null)
    }
  }

  const add = async () => {
    const name = newName.trim()
    if (!name) return
    setBusy("new")
    try {
      const res = await fetch("/api/admin/payment-methods", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, sort_order: methods.length + 1 }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { setError(data.error || "Couldn't add that method."); return }
      setNewName("")
      await load()
    } finally {
      setBusy(null)
    }
  }

  const remove = async (m: Method) => {
    if (!confirm(`Delete “${m.name}”? Invoices that used it keep their record, but lose the reference.`)) return
    setBusy(m.id)
    try {
      await fetch("/api/admin/payment-methods", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: m.id }),
      })
      await load()
    } finally {
      setBusy(null)
    }
  }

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
            <Wallet className="h-5 w-5 text-primary" /> Payment Methods
          </CardTitle>
          <CardDescription>
            Bank transfers and wallets clients can be asked to pay through — UrPay, Mobily Pay, STC Bank or
            anything you add. A method only appears on an invoice once it&apos;s switched on, so fill in the
            account details first.
          </CardDescription>
        </div>
        <Button size="sm" variant="outline" onClick={load}>
          <RefreshCw className="mr-2 h-4 w-4" /> Refresh
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">{error}</p>}

        {methods.map((m) => (
          <div key={m.id} className="rounded-xl border border-border p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Switch
                  checked={m.is_active}
                  disabled={busy === m.id}
                  onCheckedChange={(checked) => save(m.id, { is_active: checked })}
                />
                <span className="font-semibold">{m.name}</span>
                {!m.is_active && <span className="text-xs text-muted-foreground">off — not shown to clients</span>}
                {m.is_active && !m.account_details && (
                  <span className="text-xs text-amber-400">no account details yet</span>
                )}
              </div>
              <Button
                size="sm"
                variant="outline"
                className="h-8 border-red-500/30 text-xs text-red-400 hover:bg-red-500/10"
                disabled={busy === m.id}
                onClick={() => remove(m)}
              >
                <Trash2 className="mr-1 h-3 w-3" /> Delete
              </Button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <Label className="text-xs">Name (English)</Label>
                <Input
                  defaultValue={m.name}
                  onBlur={(e) => e.target.value.trim() !== m.name && save(m.id, { name: e.target.value.trim() })}
                  className="h-9"
                />
              </div>
              <div>
                <Label className="text-xs">Name (Arabic)</Label>
                <Input
                  dir="rtl"
                  defaultValue={m.name_ar ?? ""}
                  onBlur={(e) => e.target.value !== (m.name_ar ?? "") && save(m.id, { name_ar: e.target.value })}
                  className="h-9"
                />
              </div>
              <div className="sm:col-span-2">
                <Label className="text-xs">Account details — what the client sends money to</Label>
                <Textarea
                  dir="ltr"
                  rows={2}
                  placeholder="Account number, IBAN or wallet id"
                  defaultValue={m.account_details ?? ""}
                  onBlur={(e) =>
                    e.target.value !== (m.account_details ?? "") && save(m.id, { account_details: e.target.value })
                  }
                  className="font-mono text-sm"
                />
              </div>
              <div>
                <Label className="text-xs">Instructions (English)</Label>
                <Textarea
                  rows={2}
                  defaultValue={m.instructions ?? ""}
                  onBlur={(e) =>
                    e.target.value !== (m.instructions ?? "") && save(m.id, { instructions: e.target.value })
                  }
                  className="text-sm"
                />
              </div>
              <div>
                <Label className="text-xs">Instructions (Arabic)</Label>
                <Textarea
                  dir="rtl"
                  rows={2}
                  defaultValue={m.instructions_ar ?? ""}
                  onBlur={(e) =>
                    e.target.value !== (m.instructions_ar ?? "") && save(m.id, { instructions_ar: e.target.value })
                  }
                  className="text-sm"
                />
              </div>
            </div>
          </div>
        ))}

        <div className="flex items-end gap-2 rounded-xl border border-dashed border-border p-4">
          <div className="flex-1">
            <Label className="text-xs">Add a method</Label>
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && add()}
              placeholder="e.g. Al Rajhi Bank"
              className="h-9"
            />
          </div>
          <Button size="sm" disabled={!newName.trim() || busy === "new"} onClick={add}>
            <Plus className="mr-1 h-4 w-4" /> Add
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
