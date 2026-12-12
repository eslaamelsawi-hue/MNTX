"use client"

import { useCallback, useEffect, useState } from "react"
import { ExternalLink, Loader2, Plus, RefreshCw, RotateCcw, Save, Trash2, Type } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { DEFAULT_CONTENT, type LandingContent } from "@/lib/landing-content"

const PAGE_URL = "https://mentorship.mentixtrading.com/"

/** What each {placeholder} turns into on the live page. */
const PLACEHOLDERS: [string, string][] = [
  ["{month}", "the open batch's month — يناير"],
  ["{sessions}", "number of sessions — 6"],
  ["{weeks}", "number of weeks — 6"],
  ["{price}", "what a seat costs now — $499"],
  ["{standardPrice}", "the price after the opening offer — $700"],
  ["{listPrice}", "the struck-through price — $1200"],
  ["{discount}", "discount percent — 58.4"],
  ["{seats}", "seats left — 3"],
  ["{introSeats}", "seats left at the opening price — مقعد واحد"],
]

type Section = keyof LandingContent

const SECTION_LABELS: Record<Section, string> = {
  nav: "Top bar",
  hero: "Hero",
  ticker: "Scrolling strip",
  features: "What you get",
  results: "Results",
  mentor: "The mentor",
  program: "Program & comparison",
  allFeatures: "All features (the pop-up)",
  faq: "FAQ",
  closing: "Closing",
  footer: "Footer",
}

function Txt({
  label,
  value,
  onChange,
  long = false,
  hint,
}: {
  label: string
  value: string
  onChange: (next: string) => void
  long?: boolean
  hint?: string
}) {
  return (
    <div>
      <Label className="text-xs">{label}</Label>
      {long ? (
        <Textarea dir="auto" rows={3} value={value} onChange={(e) => onChange(e.target.value)} className="text-sm" />
      ) : (
        <Input dir="auto" value={value} onChange={(e) => onChange(e.target.value)} className="h-9 text-sm" />
      )}
      {hint && <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  )
}

/** A list of plain strings, with add and remove. */
function StringList({
  label,
  items,
  onChange,
  placeholder,
}: {
  label: string
  items: string[]
  onChange: (next: string[]) => void
  placeholder?: string
}) {
  return (
    <div>
      <Label className="text-xs">{label}</Label>
      <div className="mt-1.5 space-y-2">
        {items.map((item, i) => (
          <div key={i} className="flex gap-2">
            <Input
              dir="auto"
              value={item}
              placeholder={placeholder}
              onChange={(e) => onChange(items.map((v, j) => (j === i ? e.target.value : v)))}
              className="h-9 text-sm"
            />
            <Button
              size="sm"
              variant="outline"
              className="h-9 shrink-0 border-red-500/30 px-2 text-red-400 hover:bg-red-500/10"
              onClick={() => onChange(items.filter((_, j) => j !== i))}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        ))}
        <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => onChange([...items, ""])}>
          <Plus className="mr-1 h-3 w-3" /> Add
        </Button>
      </div>
    </div>
  )
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="rounded-xl border border-border" open>
      <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-foreground">{title}</summary>
      <div className="space-y-3 border-t border-border p-4">{children}</div>
    </details>
  )
}

/**
 * Every word on the mentorship landing page, editable.
 *
 * The whole page's copy is one saved document: it either lands completely or
 * not at all, so the page can never show half of an edit. Anything left
 * untouched falls back to the built-in text, which is also what Reset
 * restores.
 */
export function AdminLandingContent() {
  const [content, setContent] = useState<LandingContent | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/admin/landing-content")
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || "Failed to load the page's text.")
        return
      }
      setContent(data.content)
      setError("")
    } catch {
      setError("Failed to load the page's text.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  /** Replaces one field of one section, leaving the rest untouched. */
  const set = <S extends Section>(section: S, patch: Partial<LandingContent[S]>) =>
    setContent((prev) => {
      if (!prev) return prev
      setMessage("")
      return { ...prev, [section]: { ...prev[section], ...patch } }
    })

  const save = async () => {
    if (!content) return
    setSaving(true)
    setError("")
    setMessage("")
    try {
      const res = await fetch("/api/admin/landing-content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || "Couldn't save.")
        return
      }
      setMessage("Saved — the page updates on its next load.")
    } finally {
      setSaving(false)
    }
  }

  const reset = async () => {
    if (!confirm("Throw away every edit and go back to the original text?")) return
    setSaving(true)
    try {
      const res = await fetch("/api/admin/landing-content", { method: "DELETE" })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || "Couldn't reset.")
        return
      }
      setContent(data.content ?? DEFAULT_CONTENT)
      setMessage("Back to the original text.")
    } finally {
      setSaving(false)
    }
  }

  if (loading || !content) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground">
        <RefreshCw className="mr-2 h-5 w-5 animate-spin" /> Loading...
      </div>
    )
  }

  const { nav, hero, features, results, mentor, program, allFeatures, faq, closing, footer } = content

  return (
    <Card className="border-border bg-card">
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Type className="h-5 w-5 text-primary" /> Landing Page Text
          </CardTitle>
          <CardDescription>
            Every word on the mentorship page. Prices, seats and the batch stay where they are — under
            Mentorship — so the numbers can&apos;t drift from what&apos;s charged.{" "}
            <a href={PAGE_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
              Open the page <ExternalLink className="h-3 w-3" />
            </a>
          </CardDescription>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button size="sm" variant="outline" onClick={load} disabled={saving}>
            <RefreshCw className="mr-2 h-4 w-4" /> Reload
          </Button>
          <Button size="sm" onClick={save} disabled={saving}>
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Save
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">{error}</p>}
        {message && <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-400">{message}</p>}

        <div className="rounded-lg border border-dashed border-border p-3">
          <p className="text-xs font-semibold text-foreground">Placeholders</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Type these anywhere in the text and the page fills in the live value.
          </p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            {PLACEHOLDERS.map(([token, meaning]) => (
              <span key={token} className="text-[11px] text-muted-foreground">
                <code className="font-mono text-primary">{token}</code> — {meaning}
              </span>
            ))}
          </div>
        </div>

        {/* --------------------------------------------------------- nav */}
        <Group title={SECTION_LABELS.nav}>
          <div className="grid gap-3 sm:grid-cols-3">
            <Txt label="Features link" value={nav.features} onChange={(v) => set("nav", { features: v })} />
            <Txt label="Results link" value={nav.results} onChange={(v) => set("nav", { results: v })} />
            <Txt label="Program link" value={nav.program} onChange={(v) => set("nav", { program: v })} />
            <Txt label="FAQ link" value={nav.faq} onChange={(v) => set("nav", { faq: v })} />
            <Txt label="Button" value={nav.cta} onChange={(v) => set("nav", { cta: v })} />
            <Txt label="Button when full" value={nav.ctaFull} onChange={(v) => set("nav", { ctaFull: v })} />
          </div>
        </Group>

        {/* -------------------------------------------------------- hero */}
        <Group title={SECTION_LABELS.hero}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Txt label="Eyebrow" value={hero.eyebrow} onChange={(v) => set("hero", { eyebrow: v })} />
            <Txt label="Headline" value={hero.headline} onChange={(v) => set("hero", { headline: v })} hint="The gold word after it is below." />
            <Txt label="Gold word — open" value={hero.openWord} onChange={(v) => set("hero", { openWord: v })} />
            <Txt label="Gold word — full" value={hero.fullWord} onChange={(v) => set("hero", { fullWord: v })} />
          </div>
          <Txt long label="Lead paragraph" value={hero.lead} onChange={(v) => set("hero", { lead: v })} />
          <StringList label="Words under the lead" items={hero.tags} onChange={(v) => set("hero", { tags: v })} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Txt label="Main button" value={hero.ctaPrimary} onChange={(v) => set("hero", { ctaPrimary: v })} />
            <Txt label="Main button when full" value={hero.ctaPrimaryFull} onChange={(v) => set("hero", { ctaPrimaryFull: v })} />
            <Txt label="Second button" value={hero.ctaSecondary} onChange={(v) => set("hero", { ctaSecondary: v })} />
            <Txt label="Opening-offer line" value={hero.introLine} onChange={(v) => set("hero", { introLine: v })} />
            <Txt label="Status badge — open" value={hero.badgeOpen} onChange={(v) => set("hero", { badgeOpen: v })} />
            <Txt label="Status badge — full" value={hero.badgeFull} onChange={(v) => set("hero", { badgeFull: v })} />
            <Txt label="Status note — open" value={hero.statusNoteOpen} onChange={(v) => set("hero", { statusNoteOpen: v })} />
            <Txt label="Status note — full" value={hero.statusNoteFull} onChange={(v) => set("hero", { statusNoteFull: v })} />
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            <Txt label="Stat: weeks" value={hero.stats.weeks} onChange={(v) => set("hero", { stats: { ...hero.stats, weeks: v } })} />
            <Txt label="Stat: sessions" value={hero.stats.sessions} onChange={(v) => set("hero", { stats: { ...hero.stats, sessions: v } })} />
            <Txt label="Stat: 1-1" value={hero.stats.oneToOne} onChange={(v) => set("hero", { stats: { ...hero.stats, oneToOne: v } })} />
            <Txt label="Stat: lifetime" value={hero.stats.lifetime} onChange={(v) => set("hero", { stats: { ...hero.stats, lifetime: v } })} />
          </div>
          <StringList label="Floating chips (3)" items={hero.floats} onChange={(v) => set("hero", { floats: v })} />
        </Group>

        {/* ------------------------------------------------------ ticker */}
        <Group title={SECTION_LABELS.ticker}>
          <StringList
            label="Items, in order"
            items={content.ticker}
            onChange={(v) => setContent((prev) => (prev ? { ...prev, ticker: v } : prev))}
          />
        </Group>

        {/* ----------------------------------------------------- features */}
        <Group title={SECTION_LABELS.features}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Txt label="Kicker" value={features.kicker} onChange={(v) => set("features", { kicker: v })} />
            <Txt label="Heading" value={features.heading} onChange={(v) => set("features", { heading: v })} />
          </div>
          <Txt long label="Sub-heading" value={features.sub} onChange={(v) => set("features", { sub: v })} />

          <div className="space-y-3">
            <Label className="text-xs">Cards</Label>
            {features.cards.map((card, i) => (
              <div key={i} className="rounded-lg border border-border p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-muted-foreground">Card {i + 1}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 border-red-500/30 px-2 text-xs text-red-400 hover:bg-red-500/10"
                    onClick={() => set("features", { cards: features.cards.filter((_, j) => j !== i) })}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
                <div className="space-y-2">
                  <Txt
                    label="Title"
                    value={card.title}
                    onChange={(v) => set("features", { cards: features.cards.map((c, j) => (j === i ? { ...c, title: v } : c)) })}
                  />
                  <Txt
                    long
                    label="Body"
                    value={card.body}
                    onChange={(v) => set("features", { cards: features.cards.map((c, j) => (j === i ? { ...c, body: v } : c)) })}
                  />
                </div>
              </div>
            ))}
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs"
              onClick={() => set("features", { cards: [...features.cards, { title: "", body: "" }] })}
            >
              <Plus className="mr-1 h-3 w-3" /> Add a card
            </Button>
          </div>

          <div className="space-y-3">
            <Label className="text-xs">Locked cards</Label>
            {features.locked.map((item, i) => (
              <div key={i} className="grid gap-2 rounded-lg border border-border p-3 sm:grid-cols-[180px_1fr]">
                <Txt
                  label="Stamp"
                  value={item.cipher}
                  onChange={(v) => set("features", { locked: features.locked.map((c, j) => (j === i ? { ...c, cipher: v } : c)) })}
                />
                <Txt
                  label="Teaser"
                  value={item.teaser}
                  onChange={(v) => set("features", { locked: features.locked.map((c, j) => (j === i ? { ...c, teaser: v } : c)) })}
                />
              </div>
            ))}
          </div>
        </Group>

        {/* ------------------------------------------------------ results */}
        <Group title={SECTION_LABELS.results}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Txt label="Kicker" value={results.kicker} onChange={(v) => set("results", { kicker: v })} />
            <Txt label="Heading" value={results.heading} onChange={(v) => set("results", { heading: v })} />
          </div>
          <Txt long label="Sub-heading" value={results.sub} onChange={(v) => set("results", { sub: v })} />
          <StringList label="Prop firm chips" items={results.firms} onChange={(v) => set("results", { firms: v })} />
        </Group>

        {/* ------------------------------------------------------- mentor */}
        <Group title={SECTION_LABELS.mentor}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Txt label="Kicker" value={mentor.kicker} onChange={(v) => set("mentor", { kicker: v })} />
            <Txt label="Heading" value={mentor.heading} onChange={(v) => set("mentor", { heading: v })} />
          </div>
          <Txt long label="Big line" value={mentor.big} onChange={(v) => set("mentor", { big: v })} />
          <div className="grid gap-3 sm:grid-cols-[140px_1fr]">
            <Txt label="Stat number" value={mentor.statNumber} onChange={(v) => set("mentor", { statNumber: v })} />
            <Txt long label="Stat label" value={mentor.statLabel} onChange={(v) => set("mentor", { statLabel: v })} hint="A line break here becomes a line break on the page." />
          </div>
          <Txt long label="Paragraph" value={mentor.body} onChange={(v) => set("mentor", { body: v })} />
        </Group>

        {/* ------------------------------------------------------ program */}
        <Group title={SECTION_LABELS.program}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Txt label="Kicker" value={program.kicker} onChange={(v) => set("program", { kicker: v })} />
            <Txt label="Heading" value={program.heading} onChange={(v) => set("program", { heading: v })} />
            <Txt label="Sub — open" value={program.subOpen} onChange={(v) => set("program", { subOpen: v })} />
            <Txt label="Sub — full" value={program.subFull} onChange={(v) => set("program", { subFull: v })} />
            <Txt label="Card title" value={program.cardTitle} onChange={(v) => set("program", { cardTitle: v })} />
            <Txt label="Badge — open / full" value={program.badgeOpen} onChange={(v) => set("program", { badgeOpen: v })} />
          </div>
          <Txt long label="Card paragraph" value={program.cardBody} onChange={(v) => set("program", { cardBody: v })} />
          <div className="grid gap-3 sm:grid-cols-3">
            <Txt label="Row: duration" value={program.rowDuration} onChange={(v) => set("program", { rowDuration: v })} />
            <Txt label="Row: sessions" value={program.rowSessions} onChange={(v) => set("program", { rowSessions: v })} />
            <Txt label="Row: seats" value={program.rowSeats} onChange={(v) => set("program", { rowSeats: v })} />
            <Txt label="Row: format" value={program.rowFormat} onChange={(v) => set("program", { rowFormat: v })} />
            <Txt label="Format value" value={program.rowFormatValue} onChange={(v) => set("program", { rowFormatValue: v })} />
            <Txt label="Row: payment" value={program.rowPayment} onChange={(v) => set("program", { rowPayment: v })} />
            <Txt label="Payment value" value={program.rowPaymentValue} onChange={(v) => set("program", { rowPaymentValue: v })} />
            <Txt label="Button — opening offer" value={program.ctaIntro} onChange={(v) => set("program", { ctaIntro: v })} />
            <Txt label="Button — normal" value={program.ctaStandard} onChange={(v) => set("program", { ctaStandard: v })} />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Txt label="Note — opening offer" value={program.noteIntro} onChange={(v) => set("program", { noteIntro: v })} />
            <Txt label="Note — normal" value={program.noteStandard} onChange={(v) => set("program", { noteStandard: v })} />
            <Txt label="Note — full" value={program.noteFull} onChange={(v) => set("program", { noteFull: v })} />
          </div>

          <div className="space-y-2">
            <Label className="text-xs">Comparison table</Label>
            <div className="grid grid-cols-[1fr_72px_72px_40px] gap-2 text-[11px] font-semibold text-muted-foreground">
              <Input
                dir="auto"
                value={program.compareHeading}
                onChange={(e) => set("program", { compareHeading: e.target.value })}
                className="h-8 text-xs"
              />
              <Input
                dir="auto"
                value={program.compareAlone}
                onChange={(e) => set("program", { compareAlone: e.target.value })}
                className="h-8 px-1 text-center text-xs"
              />
              <Input
                dir="auto"
                value={program.compareWith}
                onChange={(e) => set("program", { compareWith: e.target.value })}
                className="h-8 px-1 text-center text-xs"
              />
              <span />
            </div>
            {program.compare.map((row, i) => (
              <div key={i} className="grid grid-cols-[1fr_72px_72px_40px] items-center gap-2">
                <Input
                  dir="auto"
                  value={row.label}
                  onChange={(e) => set("program", { compare: program.compare.map((r, j) => (j === i ? { ...r, label: e.target.value } : r)) })}
                  className="h-9 text-sm"
                />
                <input
                  type="checkbox"
                  checked={row.alone}
                  onChange={(e) => set("program", { compare: program.compare.map((r, j) => (j === i ? { ...r, alone: e.target.checked } : r)) })}
                  className="mx-auto h-4 w-4 accent-amber-500"
                />
                <input
                  type="checkbox"
                  checked={row.withUs}
                  onChange={(e) => set("program", { compare: program.compare.map((r, j) => (j === i ? { ...r, withUs: e.target.checked } : r)) })}
                  className="mx-auto h-4 w-4 accent-amber-500"
                />
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 border-red-500/30 px-2 text-red-400 hover:bg-red-500/10"
                  onClick={() => set("program", { compare: program.compare.filter((_, j) => j !== i) })}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            ))}
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs"
              onClick={() => set("program", { compare: [...program.compare, { label: "", alone: false, withUs: true }] })}
            >
              <Plus className="mr-1 h-3 w-3" /> Add a row
            </Button>
          </div>
        </Group>

        {/* ------------------------------------------------- all features */}
        <Group title={SECTION_LABELS.allFeatures}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Txt label="Button label" value={allFeatures.button} onChange={(v) => set("allFeatures", { button: v })} />
            <Txt label="Pop-up heading" value={allFeatures.heading} onChange={(v) => set("allFeatures", { heading: v })} />
          </div>
          <Txt long label="Pop-up sub-heading" value={allFeatures.sub} onChange={(v) => set("allFeatures", { sub: v })} />

          {allFeatures.groups.map((group, i) => (
            <div key={i} className="rounded-lg border border-border p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold text-muted-foreground">Group {i + 1}</span>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 border-red-500/30 px-2 text-xs text-red-400 hover:bg-red-500/10"
                  onClick={() => set("allFeatures", { groups: allFeatures.groups.filter((_, j) => j !== i) })}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
              <div className="grid gap-2 sm:grid-cols-[1fr_140px]">
                <Txt
                  label="Title"
                  value={group.title}
                  onChange={(v) => set("allFeatures", { groups: allFeatures.groups.map((g, j) => (j === i ? { ...g, title: v } : g)) })}
                />
                <Txt
                  label="Badge (optional)"
                  value={group.badge ?? ""}
                  onChange={(v) => set("allFeatures", { groups: allFeatures.groups.map((g, j) => (j === i ? { ...g, badge: v } : g)) })}
                />
              </div>
              <div className="mt-2">
                <StringList
                  label="Items"
                  items={group.items}
                  onChange={(v) => set("allFeatures", { groups: allFeatures.groups.map((g, j) => (j === i ? { ...g, items: v } : g)) })}
                />
              </div>
            </div>
          ))}
          <Button
            size="sm"
            variant="outline"
            className="h-8 text-xs"
            onClick={() => set("allFeatures", { groups: [...allFeatures.groups, { title: "", items: [""] }] })}
          >
            <Plus className="mr-1 h-3 w-3" /> Add a group
          </Button>
        </Group>

        {/* ---------------------------------------------------------- faq */}
        <Group title={SECTION_LABELS.faq}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Txt label="Kicker" value={faq.kicker} onChange={(v) => set("faq", { kicker: v })} />
            <Txt label="Heading" value={faq.heading} onChange={(v) => set("faq", { heading: v })} />
          </div>
          {faq.items.map((item, i) => (
            <div key={i} className="rounded-lg border border-border p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold text-muted-foreground">Question {i + 1}</span>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 border-red-500/30 px-2 text-xs text-red-400 hover:bg-red-500/10"
                  onClick={() => set("faq", { items: faq.items.filter((_, j) => j !== i) })}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
              <div className="space-y-2">
                <Txt
                  label="Question"
                  value={item.q}
                  onChange={(v) => set("faq", { items: faq.items.map((f, j) => (j === i ? { ...f, q: v } : f)) })}
                />
                <Txt
                  long
                  label="Answer"
                  value={item.a}
                  onChange={(v) => set("faq", { items: faq.items.map((f, j) => (j === i ? { ...f, a: v } : f)) })}
                />
              </div>
            </div>
          ))}
          <Button
            size="sm"
            variant="outline"
            className="h-8 text-xs"
            onClick={() => set("faq", { items: [...faq.items, { q: "", a: "" }] })}
          >
            <Plus className="mr-1 h-3 w-3" /> Add a question
          </Button>
        </Group>

        {/* ------------------------------------------------------ closing */}
        <Group title={SECTION_LABELS.closing}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Txt label="Heading — open" value={closing.headingOpen} onChange={(v) => set("closing", { headingOpen: v })} />
            <Txt label="Heading — full" value={closing.headingFull} onChange={(v) => set("closing", { headingFull: v })} />
          </div>
          <Txt long label="Body — open" value={closing.bodyOpen} onChange={(v) => set("closing", { bodyOpen: v })} />
          <Txt long label="Body — full" value={closing.bodyFull} onChange={(v) => set("closing", { bodyFull: v })} />
        </Group>

        <Group title={SECTION_LABELS.footer}>
          <Txt long label="Risk note" value={footer.risk} onChange={(v) => set("footer", { risk: v })} />
        </Group>

        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
          <Button onClick={save} disabled={saving}>
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Save all changes
          </Button>
          <Button variant="outline" onClick={reset} disabled={saving} className="border-red-500/30 text-red-400 hover:bg-red-500/10">
            <RotateCcw className="mr-2 h-4 w-4" /> Reset to original
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
