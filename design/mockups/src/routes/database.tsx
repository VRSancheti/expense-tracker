// MOCKUP ONLY. Renders design/database.md (the single source of truth) for review on a phone:
// the Mermaid ER diagram, then every table and its fields in plain language.
import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft, ZoomIn, ZoomOut } from 'lucide-react'
import { useTheme } from 'next-themes'
import { Fragment, useEffect, useId, useState, type ReactNode } from 'react'

import databaseMd from '../../../database.md?raw'

import { ThemeToggle } from '@/components/theme-toggle'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/database')({
  component: DatabasePage,
})

// ---------- tiny markdown reader (only what database.md uses) ----------

type Block =
  { kind: 'p'; text: string } | { kind: 'table'; head: string[]; rows: string[][] } | { kind: 'list'; items: string[] }
type Section = { level: 2 | 3; title: string; blocks: Block[] }

const erDiagram = /```mermaid\n([\s\S]*?)```/.exec(databaseMd)?.[1] ?? ''

function parseSections(md: string): Section[] {
  const sections: Section[] = []
  const lines = md.replace(/```[\s\S]*?```/g, '').split('\n')
  let current: Section | null = null
  let para: string[] = []
  const flush = () => {
    if (current && para.length) current.blocks.push({ kind: 'p', text: para.join(' ') })
    para = []
  }
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const h = /^(##|###) (.+)$/.exec(line)
    if (h) {
      flush()
      current = { level: h[1].length as 2 | 3, title: h[2], blocks: [] }
      sections.push(current)
    } else if (line.startsWith('|')) {
      flush()
      const rows: string[][] = []
      while (i < lines.length && lines[i].startsWith('|')) {
        if (!/^\|[\s|:-]+\|$/.test(lines[i]))
          rows.push(
            lines[i]
              .slice(1, -1)
              .split('|')
              .map((c) => c.trim()),
          )
        i++
      }
      i--
      current?.blocks.push({ kind: 'table', head: rows[0], rows: rows.slice(1) })
    } else if (/^\s*(\d+\.|-) /.test(line)) {
      flush()
      const items: string[] = []
      while (i < lines.length && lines[i].trim() !== '' && !/^#/.test(lines[i])) {
        if (/^(\d+\.|-) /.test(lines[i])) items.push(lines[i].replace(/^(\d+\.|-) /, ''))
        else items[items.length - 1] += ' ' + lines[i].trim()
        i++
      }
      i--
      current?.blocks.push({ kind: 'list', items })
    } else if (line.trim() === '') flush()
    else if (!line.startsWith('#')) para.push(line.trim())
  }
  flush()
  return sections
}

/** Renders **bold** and `code`. */
function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('**') ? (
          <strong key={i}>{p.slice(2, -2)}</strong>
        ) : p.startsWith('`') ? (
          <code key={i} className="rounded bg-muted px-1 py-0.5 text-[0.85em]">
            {p.slice(1, -1)}
          </code>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  )
}

const sections = parseSections(databaseMd)
const tableSections = (() => {
  const start = sections.findIndex((s) => s.level === 2 && s.title === 'Tables')
  const out: Section[] = []
  for (let i = start + 1; i < sections.length && sections[i].level === 3; i++) out.push(sections[i])
  return out
})()
const otherSections = sections.filter((s) => s.level === 2 && !['Diagram', 'Tables'].includes(s.title))

// ---------- page ----------

function DatabasePage() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 p-4 py-6">
      <header className="flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" className="-ml-2" asChild>
          <Link to="/">
            <ArrowLeft /> All screens
          </Link>
        </Button>
        <ThemeToggle />
      </header>
      <div>
        <h1 className="text-2xl font-semibold">Database</h1>
        <p className="text-sm text-muted-foreground">
          Rendered from <code>design/database.md</code>. Tap a table name to jump to it.
        </p>
      </div>
      <nav className="flex flex-wrap gap-1.5">
        {tableSections.map((s) => (
          <a
            key={s.title}
            href={`#table-${s.title}`}
            onClick={(e) => {
              e.preventDefault()
              document.getElementById(`table-${s.title}`)?.scrollIntoView({ behavior: 'smooth' })
            }}
          >
            <Badge variant="outline" className="font-mono">
              {s.title}
            </Badge>
          </a>
        ))}
      </nav>

      <Card>
        <CardHeader>
          <CardTitle>Diagram</CardTitle>
          <CardDescription>
            Every table, its key fields and how they link. Use Zoom in to read the small print.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Mermaid code={erDiagram} />
        </CardContent>
      </Card>

      <h2 className="mt-2 text-lg font-semibold">Tables</h2>
      {tableSections.map((s) => (
        <Card key={s.title} id={`table-${s.title}`} className="scroll-mt-4">
          <CardHeader>
            <CardTitle className="font-mono">{s.title}</CardTitle>
            {s.blocks
              .filter((b) => b.kind === 'p')
              .map((b, i) => (
                <CardDescription key={i}>
                  <Inline text={b.text} />
                </CardDescription>
              ))}
          </CardHeader>
          <CardContent>
            {s.blocks.map((b, i) => (b.kind === 'table' ? <FieldList key={i} rows={b.rows} /> : null))}
          </CardContent>
        </Card>
      ))}

      {otherSections.map((s) => (
        <Card key={s.title}>
          <CardHeader>
            <CardTitle>{s.title}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            {s.blocks.map((b, i) => (
              <BlockView key={i} block={b} />
            ))}
          </CardContent>
        </Card>
      ))}
    </main>
  )
}

/** A table's fields as a stacked list (readable on a 375px phone). */
function FieldList({ rows }: { rows: string[][] }) {
  return (
    <dl className="divide-y rounded-lg border">
      {rows.map(([name, type, meaning]) => (
        <div key={name} className="grid gap-1 px-3 py-2.5 sm:grid-cols-[11rem_1fr] sm:gap-4">
          <dt>
            <div className="font-mono text-sm font-medium break-words">{name}</div>
            <div className="text-xs text-muted-foreground">{type}</div>
          </dt>
          <dd className="text-sm">
            <Inline text={meaning} />
          </dd>
        </div>
      ))}
    </dl>
  )
}

function BlockView({ block }: { block: Block }): ReactNode {
  if (block.kind === 'p')
    return (
      <p className="text-muted-foreground">
        <Inline text={block.text} />
      </p>
    )
  if (block.kind === 'list')
    return (
      <ul className="flex list-disc flex-col gap-1.5 pl-5">
        {block.items.map((it, i) => (
          <li key={i}>
            <Inline text={it} />
          </li>
        ))}
      </ul>
    )
  // Generic table → one card-ish row per line, header labels inline.
  return (
    <div className="divide-y rounded-lg border">
      {block.rows.map((row, i) => (
        <div key={i} className="grid gap-1 px-3 py-2.5">
          {row.map((cell, j) => (
            <div key={j} className={j === 0 ? 'font-medium' : ''}>
              {j > 0 && <span className="text-xs text-muted-foreground">{block.head[j]}: </span>}
              <Inline text={cell} />
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

function Mermaid({ code }: { code: string }) {
  const { resolvedTheme } = useTheme()
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  const [svg, setSvg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [zoomed, setZoomed] = useState(false)
  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const { default: mermaid } = await import('mermaid')
        mermaid.initialize({
          startOnLoad: false,
          theme: resolvedTheme === 'dark' ? 'dark' : 'default',
          securityLevel: 'strict',
        })
        const out = await mermaid.render(`er-${id}-${resolvedTheme}`, code)
        if (!cancelled) setSvg(out.svg)
      } catch (e) {
        if (!cancelled) setError(String(e))
      }
    })()
    return () => {
      cancelled = true
    }
  }, [code, id, resolvedTheme])
  if (error) return <pre className="overflow-x-auto text-xs text-destructive">{error}</pre>
  if (!svg) return <Skeleton className="h-80 w-full" />
  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={() => setZoomed((z) => !z)}>
          {zoomed ? <ZoomOut /> : <ZoomIn />} {zoomed ? 'Fit to screen' : 'Zoom in'}
        </Button>
      </div>
      <div
        className={cn(
          'overflow-x-auto rounded-lg border p-2 [&_svg]:mx-auto [&_svg]:h-auto',
          zoomed ? '[&_svg]:max-w-none [&_svg]:min-w-[900px]' : '[&_svg]:w-full [&_svg]:max-w-full!',
        )}
        dangerouslySetInnerHTML={{ __html: svg }}
      />
    </div>
  )
}
