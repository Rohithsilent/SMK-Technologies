import { Fragment, useState, type ReactNode } from "react"
import { Check, Copy } from "lucide-react"
import { parseMarkdownBlocks } from "@/lib/lmsContent"

function renderInlineFormatting(text: string): ReactNode[] {
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g)
  return tokens.map((token, index) => {
    if (token.startsWith("`") && token.endsWith("`") && token.length > 2) {
      return (
        <code
          key={index}
          className="rounded-[3px] border border-border bg-secondary/55 px-1.5 py-0.5 font-mono text-[max(11px,0.85em)] text-foreground"
        >
          {token.slice(1, -1)}
        </code>
      )
    }
    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      return (
        <strong key={index} className="font-semibold text-foreground">
          {token.slice(2, -2)}
        </strong>
      )
    }
    return <Fragment key={index}>{token}</Fragment>
  })
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <div className="overflow-hidden border border-border bg-[var(--terminal-surface)] text-[var(--terminal-ink)]">
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5 font-mono text-xs text-[var(--terminal-muted)]">
        <span>{language}</span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          aria-label={copied ? "Copied snippet" : "Copy snippet"}
          className="inline-flex cursor-pointer items-center gap-1 rounded-[3px] px-1.5 py-0.5 text-xs transition-colors hover:bg-white/10 hover:text-[var(--terminal-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          {copied ? (
            <>
              <Check className="size-3" aria-hidden="true" />
              Copied
            </>
          ) : (
            <>
              <Copy className="size-3" aria-hidden="true" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 font-mono text-[13px] leading-relaxed text-[var(--terminal-ink)]/92">
        <code>{code}</code>
      </pre>
    </div>
  )
}

export function MarkdownRenderer({ content }: { content: string }) {
  const blocks = parseMarkdownBlocks(content)

  if (blocks.length === 0) {
    return (
      <p className="text-[0.9rem] leading-relaxed text-muted-foreground">
        No lesson notes published yet.
      </p>
    )
  }

  return (
    <div className="space-y-4">
      {blocks.map((block, index) => {
        if (block.type === "heading") {
          if (block.level === 1) {
            return (
              <h2 key={index} className="font-display text-[1.45rem] font-normal tracking-tight text-foreground">
                {renderInlineFormatting(block.text)}
              </h2>
            )
          }
          if (block.level === 2) {
            return (
              <h3 key={index} className="pt-1 font-display text-[1.2rem] font-normal tracking-tight text-foreground">
                {renderInlineFormatting(block.text)}
              </h3>
            )
          }
          return (
            <h4
              key={index}
              className="pt-1 font-mono text-[13px] font-semibold text-path-accent"
            >
              {renderInlineFormatting(block.text)}
            </h4>
          )
        }

        if (block.type === "code") {
          return <CodeBlock key={index} language={block.language} code={block.code} />
        }

        if (block.type === "blockquote") {
          return (
            <blockquote
              key={index}
              className="border border-border/80 bg-secondary/45 px-4 py-2.5 text-sm italic leading-relaxed text-muted-foreground"
            >
              {renderInlineFormatting(block.text)}
            </blockquote>
          )
        }

        if (block.type === "list") {
          const ListTag = block.ordered ? "ol" : "ul"
          return (
            <ListTag
              key={index}
              className={`space-y-1.5 pl-5 text-[15px] leading-relaxed text-muted-foreground ${
                block.ordered ? "list-decimal" : "list-disc"
              }`}
            >
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>{renderInlineFormatting(item)}</li>
              ))}
            </ListTag>
          )
        }

        if (block.type === "divider") {
          return <hr key={index} className="border-border" />
        }

        return (
          <p key={index} className="text-[15px] leading-relaxed text-muted-foreground">
            {renderInlineFormatting(block.text)}
          </p>
        )
      })}
    </div>
  )
}
