import { useEffect, useRef } from "react"
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands"
import { cpp } from "@codemirror/lang-cpp"
import { java } from "@codemirror/lang-java"
import { javascript } from "@codemirror/lang-javascript"
import { python } from "@codemirror/lang-python"
import { bracketMatching, defaultHighlightStyle, indentOnInput, syntaxHighlighting } from "@codemirror/language"
import { Compartment, EditorState } from "@codemirror/state"
import { oneDarkHighlightStyle } from "@codemirror/theme-one-dark"
import {
  drawSelection,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
} from "@codemirror/view"
import { useTheme } from "@/context/ThemeContext"
import type { SupportedLanguage } from "@/lib/codeRunner"

export interface CodeEditorProps {
  value: string
  language: SupportedLanguage
  onChange: (value: string) => void
  ariaLabel?: string
  readOnly?: boolean
  className?: string
  onRunShortcut?: () => void
}

function languageExtension(language: SupportedLanguage) {
  switch (language) {
    case "python":
      return python()
    case "javascript":
      return javascript()
    case "cpp":
      return cpp()
    case "java":
      return java()
  }
}

function buildThemeExtension(theme: "dark" | "light") {
  const isDark = theme === "dark"
  const baseLayout = EditorView.theme(
    {
      "&": {
        height: "100%",
        fontSize: "14px",
        fontFamily:
          'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
        backgroundColor: isDark ? "#040928" : "#FFFFFF",
        color: isDark ? "#F8FAFC" : "#00063D",
      },
      "@media (max-width: 639px)": {
        "&": {
          fontSize: "15px",
        },
        ".cm-gutters": {
          minWidth: "34px",
        },
      },
      ".cm-scroller": {
        overflow: "auto",
        fontFamily: "inherit",
        lineHeight: "1.6",
        backgroundColor: isDark ? "#040928" : "#FFFFFF",
      },
      ".cm-content": {
        padding: "12px 0",
        caretColor: "#FA4028",
      },
      ".cm-cursor, .cm-dropCursor": {
        borderLeftColor: "#FA4028",
        borderLeftWidth: "2px",
      },
      ".cm-gutters": {
        backgroundColor: isDark ? "#020624" : "#F8FAFC",
        color: isDark ? "#64748B" : "#64748B",
        borderRight: isDark ? "1px solid rgba(148, 163, 255, 0.2)" : "1px solid #CBD5E1",
        minWidth: "44px",
      },
      ".cm-activeLine": {
        backgroundColor: isDark ? "rgba(29, 140, 255, 0.1)" : "rgba(29, 140, 255, 0.06)",
      },
      ".cm-activeLineGutter": {
        backgroundColor: isDark ? "rgba(29, 140, 255, 0.16)" : "rgba(29, 140, 255, 0.1)",
        color: isDark ? "#F8FAFC" : "#00063D",
      },
      "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection":
        {
          backgroundColor: isDark ? "rgba(29, 140, 255, 0.28)" : "rgba(29, 140, 255, 0.2)",
        },
      "&.cm-focused .cm-matchingBracket, &.cm-focused .cm-nonmatchingBracket": {
        backgroundColor: isDark ? "rgba(250, 64, 40, 0.22)" : "rgba(250, 64, 40, 0.14)",
        outline: isDark ? "1px solid rgba(250, 64, 40, 0.55)" : "1px solid rgba(250, 64, 40, 0.4)",
      },
      ".cm-panels": {
        backgroundColor: isDark ? "#070D36" : "#F8FAFC",
        color: isDark ? "#F8FAFC" : "#00063D",
      },
      ".cm-tooltip": {
        backgroundColor: isDark ? "#070D36" : "#FFFFFF",
        border: isDark ? "1px solid rgba(148, 163, 255, 0.28)" : "1px solid #CBD5E1",
        color: isDark ? "#F8FAFC" : "#00063D",
      },
      ".cm-focused": {
        outline: "none",
      },
    },
    { dark: isDark },
  )

  return isDark
    ? [syntaxHighlighting(oneDarkHighlightStyle, { fallback: true }), baseLayout]
    : [syntaxHighlighting(defaultHighlightStyle, { fallback: true }), baseLayout]
}

export function CodeEditor({
  value,
  language,
  onChange,
  ariaLabel = "Code editor",
  readOnly = false,
  className = "",
  onRunShortcut,
}: CodeEditorProps) {
  const { theme } = useTheme()
  const hostRef = useRef<HTMLDivElement | null>(null)
  const viewRef = useRef<EditorView | null>(null)
  const langCompartmentRef = useRef(new Compartment())
  const themeCompartmentRef = useRef(new Compartment())
  const readOnlyCompartmentRef = useRef(new Compartment())
  const onChangeRef = useRef(onChange)
  const onRunRef = useRef(onRunShortcut)

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => {
    onRunRef.current = onRunShortcut
  }, [onRunShortcut])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        drawSelection(),
        history(),
        indentOnInput(),
        bracketMatching(),
        keymap.of([
          {
            key: "Mod-Enter",
            run: () => {
              if (onRunRef.current) {
                onRunRef.current()
                return true
              }
              return false
            },
          },
          indentWithTab,
          ...defaultKeymap,
          ...historyKeymap,
        ]),
        EditorView.contentAttributes.of({ "aria-label": ariaLabel, spellcheck: "false" }),
        langCompartmentRef.current.of(languageExtension(language)),
        themeCompartmentRef.current.of(buildThemeExtension(theme)),
        readOnlyCompartmentRef.current.of(EditorState.readOnly.of(readOnly)),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString())
          }
        }),
      ],
    })

    const view = new EditorView({ state, parent: host })
    viewRef.current = view

    return () => {
      view.destroy()
      viewRef.current = null
    }
    // Intentionally initialize EditorView once per mount; updates go through compartments/dispatch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Sync external document replacements (problem switch, reset, load history).
  useEffect(() => {
    const view = viewRef.current
    if (!view) return
    const current = view.state.doc.toString()
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      })
    }
  }, [value])

  useEffect(() => {
    const view = viewRef.current
    if (!view) return
    view.dispatch({
      effects: langCompartmentRef.current.reconfigure(languageExtension(language)),
    })
  }, [language])

  useEffect(() => {
    const view = viewRef.current
    if (!view) return
    view.dispatch({
      effects: themeCompartmentRef.current.reconfigure(buildThemeExtension(theme)),
    })
  }, [theme])

  useEffect(() => {
    const view = viewRef.current
    if (!view) return
    view.dispatch({
      effects: readOnlyCompartmentRef.current.reconfigure(EditorState.readOnly.of(readOnly)),
    })
  }, [readOnly])

  return (
    <div
      ref={hostRef}
      className={`min-h-0 flex-1 overflow-hidden border border-border/80 ${className}`}
    />
  )
}
