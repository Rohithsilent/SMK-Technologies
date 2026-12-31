import { useRef, useState, type KeyboardEvent } from "react"
import { ArrowRight, Check, Code2, Cpu, Eye, Play, RotateCcw, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { runSandboxedCode, type CodeRunResult, type CodeTestCase } from "@/lib/codeRunner"

type StepId = 0 | 1 | 2
type SandboxLang = "python" | "javascript"

const STEPS = [
  {
    id: 0 as StepId,
    index: "01",
    title: "Concept from scratch",
    description: "Visual pointer traces and step-by-step memory walkthroughs.",
    badge: "Visual Mental Model",
    problemTitle: "Problem: Two Sum (Sorted · Two Pointers)",
    icon: Eye,
  },
  {
    id: 1 as StepId,
    index: "02",
    title: "Live hands-on practice",
    description: "Edit code in-browser and run live test cases.",
    badge: "Live In-Browser Runner",
    problemTitle: "Problem: Two Sum (Unsorted · Hash Map)",
    icon: Code2,
  },
  {
    id: 2 as StepId,
    index: "03",
    title: "Interview-ready thinking",
    description: "Defend Big-O trade-offs and follow-up constraints live.",
    badge: "Recruiter Rubric",
    problemTitle: "Problem: Two Sum (Unsorted + Sorted Follow-Up)",
    icon: Cpu,
  },
] as const

const POINTER_FRAMES = [
  { left: 0, right: 3, sum: 17, status: "17 > 9 · move R left" },
  { left: 0, right: 2, sum: 13, status: "13 > 9 · move R left" },
  { left: 0, right: 1, sum: 9, status: "2 + 7 = 9 · match found" },
] as const

const ARRAY_VALS = [2, 7, 11, 15]

const SANDBOX_PRESETS: Record<SandboxLang, { optimal: string; brute: string }> = {
  python: {
    optimal: `def two_sum(nums, target):
  seen = {}
  for i, num in enumerate(nums):
    need = target - num
    if need in seen:
      return [seen[need], i]
    seen[num] = i
  return []`,
    brute: `def two_sum(nums, target):
  for i in range(len(nums)):
    for j in range(i + 1, len(nums)):
      if nums[i] + nums[j] == target:
        return [i, j]
  return []`,
  },
  javascript: {
    optimal: `function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) {
      return [seen.get(need), i];
    }
    seen.set(nums[i], i);
  }
  return [];
}`,
    brute: `function twoSum(nums, target) {
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      if (nums[i] + nums[j] === target) {
        return [i, j];
      }
    }
  }
  return [];
}`,
  },
}

const TWO_SUM_TESTS: CodeTestCase[] = [
  { id: "tc-1", label: "[11,2,15,7] → target 9", args: [[11, 2, 15, 7], 9], expected: [1, 3] },
  { id: "tc-2", label: "[3,3] → target 6", args: [[3, 3], 6], expected: [0, 1] },
  { id: "tc-3", label: "[-4,9,1,7] → target 3", args: [[-4, 9, 1, 7], 3], expected: [0, 3] },
  { id: "tc-4", label: "[0,4,3,0] → target 0", args: [[0, 4, 3, 0], 0], expected: [0, 3] },
]

export default function ApproachShowcase({
  onNavigate,
}: {
  onNavigate?: (href: string) => void
}) {
  const [activeStep, setActiveStep] = useState<StepId>(1)
  const [pointerFrame, setPointerFrame] = useState<number>(0)
  const [codeMode, setCodeMode] = useState<"optimal" | "brute">("optimal")
  const [language, setLanguage] = useState<SandboxLang>("python")
  const [code, setCode] = useState<string>(SANDBOX_PRESETS.python.optimal)
  const [isRunning, setIsRunning] = useState(false)
  const [runResult, setRunResult] = useState<CodeRunResult | null>(null)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const runIdRef = useRef(0)

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, idx: number) {
    let nextIdx: number | null = null
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      nextIdx = (idx + 1) % STEPS.length
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      nextIdx = (idx - 1 + STEPS.length) % STEPS.length
    } else if (event.key === "Home") {
      nextIdx = 0
    } else if (event.key === "End") {
      nextIdx = STEPS.length - 1
    }
    if (nextIdx === null) return
    event.preventDefault()
    setActiveStep(STEPS[nextIdx].id)
    tabRefs.current[nextIdx]?.focus()
  }

  const currentPointer = POINTER_FRAMES[pointerFrame]

  function switchLanguage(nextLang: SandboxLang) {
    runIdRef.current += 1
    setIsRunning(false)
    setLanguage(nextLang)
    setCode(SANDBOX_PRESETS[nextLang][codeMode])
    setRunResult(null)
  }

  function switchPreset(nextMode: "optimal" | "brute") {
    runIdRef.current += 1
    setIsRunning(false)
    setCodeMode(nextMode)
    setCode(SANDBOX_PRESETS[language][nextMode])
    setRunResult(null)
  }

  async function handleRunTests() {
    const reqId = ++runIdRef.current
    setIsRunning(true)
    const result = await runSandboxedCode({
      language,
      code,
      functionName: language === "python" ? "two_sum" : "twoSum",
      testCases: TWO_SUM_TESTS,
    })
    if (runIdRef.current !== reqId) return
    setRunResult(result)
    setIsRunning(false)
  }

  return (
    <section
      id="approach"
      className="border-t border-border/80 bg-secondary px-4 py-14 sm:px-10 sm:py-20"
    >
      <div className="mx-auto max-w-7xl min-w-0">
        <div className="mb-10 flex flex-col gap-4 border-b border-border/80 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <h2 className="font-display text-4xl leading-[0.96] tracking-[-0.02em] sm:text-5xl lg:text-[3.5rem]">
            Learn it. Code it live.{" "}
            <em className="hero-em not-italic">Crack the interview.</em>
          </h2>
          <span className="shrink-0 font-mono text-xs text-muted-foreground sm:text-[13px]">
            Zero-login live runner · Python &amp; JS
          </span>
        </div>

        <div className="grid min-w-0 gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-stretch lg:gap-8">
          {/* Interactive 3-Step Rail */}
          <div className="flex h-full min-w-0 flex-col gap-3" role="tablist" aria-label="SMK learning loop stages">
            {STEPS.map((step, idx) => {
              const isSelected = activeStep === step.id
              const StepIcon = step.icon
              return (
                <button
                  key={step.id}
                  ref={(el) => {
                    tabRefs.current[idx] = el
                  }}
                  id={`approach-tab-${step.id}`}
                  type="button"
                  role="tab"
                  tabIndex={isSelected ? 0 : -1}
                  aria-selected={isSelected}
                  aria-controls={`approach-panel-${step.id}`}
                  onClick={() => setActiveStep(step.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`editorial-step-tab group relative flex flex-1 flex-col justify-center gap-2 border p-5 text-left transition-[background-color,border-color,box-shadow] duration-200 cursor-pointer ${
                    isSelected ? "is-active" : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 font-mono text-[13px] font-semibold">
                      <span
                        className={`inline-flex size-6 items-center justify-center rounded-[2px] text-xs tabular-nums transition-colors ${
                          isSelected
                            ? "bg-[var(--coral-fill)] text-white"
                            : "border border-border bg-background/70 text-path-accent"
                        }`}
                      >
                        {step.index}
                      </span>
                      <span className={isSelected ? "text-foreground" : "text-muted-foreground"}>
                        {step.badge}
                      </span>
                    </span>
                    <StepIcon
                      className={`size-4 transition-colors ${
                        isSelected ? "text-path-accent" : "text-muted-foreground"
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="font-display text-[28px] font-normal leading-tight text-foreground sm:text-[2rem]">
                    {step.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </button>
              )
            })}
          </div>

          {/* Interactive Live Preview Canvas */}
          <div
            id={`approach-panel-${activeStep}`}
            key={activeStep}
            className="ws-view-enter editorial-panel flex min-w-0 flex-col justify-between border border-border lg:min-h-[516px]"
            role="tabpanel"
            aria-labelledby={`approach-tab-${activeStep}`}
          >
            {/* Panel Chrome Header — accurately synced per stage */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 px-5 py-3.5 sm:px-6">
              <div className="flex items-center gap-2">
                <span className="size-2 bg-accent" aria-hidden="true" />
                <span className="font-mono text-[13px] font-semibold text-foreground">
                  {STEPS[activeStep].index} · {STEPS[activeStep].badge}
                </span>
              </div>
              <span className="font-mono text-[13px] text-muted-foreground">
                {STEPS[activeStep].problemTitle}
              </span>
            </div>

            {/* Stage 01: Visual Pointer Dry-Run */}
            {activeStep === 0 && (
              <div className="flex flex-1 flex-col justify-between gap-5 p-6 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-[13px] text-muted-foreground">
                      Interactive Dry-Run
                    </p>
                    <p className="mt-1 text-sm font-medium text-foreground">
                      Target = <span className="font-mono text-path-accent">9</span> · Shrink window until sum matches
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {POINTER_FRAMES.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setPointerFrame(idx)}
                        className={`rounded-[4px] border px-2.5 py-1 font-mono text-[13px] font-semibold transition-colors cursor-pointer ${
                          pointerFrame === idx
                            ? "border-[var(--coral-fill)] bg-[var(--coral-fill)] text-white"
                            : "border-border bg-background/60 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        Step {idx + 1}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 py-2 sm:grid-cols-4 sm:gap-3">
                  {ARRAY_VALS.map((val, idx) => {
                    const isLeft = idx === currentPointer.left
                    const isRight = idx === currentPointer.right
                    const isMatched = pointerFrame === 2 && (isLeft || isRight)
                    return (
                      <div
                        key={val}
                        className={`relative flex flex-col items-center justify-center border py-5 font-mono transition-colors duration-300 ${
                          isMatched
                            ? "border-accent bg-[var(--coral-bg)] text-foreground"
                            : isLeft || isRight
                              ? "border-[var(--svg-blue)] bg-[var(--svg-blue-soft)] text-foreground"
                              : "border-border/80 bg-background/40 text-muted-foreground"
                        }`}
                      >
                        <span className="text-[13px] text-muted-foreground">idx {idx}</span>
                        <span className="mt-1 text-xl font-bold tabular-nums">{val}</span>
                        {(isLeft || isRight) && (
                          <span
                            className={`mt-2 rounded-[3px] px-1.5 py-0.5 text-xs font-bold uppercase ${
                              isMatched
                                ? "bg-[var(--coral-fill)] text-white"
                                : "bg-[var(--blue-fill)] text-white"
                            }`}
                          >
                            {isLeft ? "L" : "R"}
                          </span>
                        )}
                      </div>
                    )
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-3.5 font-mono text-sm">
                  <span className="text-muted-foreground tabular-nums">
                    Sum: <strong className="text-foreground">{currentPointer.sum}</strong>
                  </span>
                  <span className={pointerFrame === 2 ? "font-semibold text-[var(--success-ink)]" : "text-path-accent"}>
                    {currentPointer.status}
                  </span>
                </div>
              </div>
            )}

            {/* Stage 02: Live Editable In-Browser Code Runner */}
            {activeStep === 1 && (
              <div className="flex flex-1 flex-col justify-between gap-3.5 p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="inline-flex rounded-[4px] border border-border p-0.5" role="group" aria-label="Choose sandbox language">
                      <button
                        type="button"
                        onClick={() => switchLanguage("python")}
                        className={`rounded-[3px] px-2.5 py-1 font-mono text-[13px] font-medium transition-colors cursor-pointer ${
                          language === "python"
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        Python
                      </button>
                      <button
                        type="button"
                        onClick={() => switchLanguage("javascript")}
                        className={`rounded-[3px] px-2.5 py-1 font-mono text-[13px] font-medium transition-colors cursor-pointer ${
                          language === "javascript"
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        JS
                      </button>
                    </div>

                    <div className="inline-flex flex-wrap rounded-[4px] border border-border p-0.5" role="group" aria-label="Load solution approach">
                      <button
                        type="button"
                        onClick={() => switchPreset("brute")}
                        className={`rounded-[3px] px-2.5 py-1 font-mono text-[13px] font-medium transition-colors cursor-pointer ${
                          codeMode === "brute"
                            ? "bg-foreground text-background"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        Brute · O(N²)
                      </button>
                      <button
                        type="button"
                        onClick={() => switchPreset("optimal")}
                        className={`rounded-[3px] px-2.5 py-1 font-mono text-[13px] font-medium transition-colors cursor-pointer ${
                          codeMode === "optimal"
                            ? "bg-[var(--coral-fill)] text-white"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        Optimal · O(N)
                      </button>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => {
                        runIdRef.current += 1
                        setIsRunning(false)
                        setCode(SANDBOX_PRESETS[language][codeMode])
                        setRunResult(null)
                      }}
                      aria-label="Reset sandbox code"
                      className="text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                    >
                      <RotateCcw className="size-3" aria-hidden="true" />
                      Reset
                    </Button>
                    <Button
                      type="button"
                      variant="accent"
                      size="xs"
                      onClick={handleRunTests}
                      disabled={isRunning}
                    >
                      <Play className="size-3" aria-hidden="true" />
                      {isRunning ? "Running..." : "Run Tests"}
                    </Button>
                  </div>
                </div>

                <div className="min-h-0 flex-1">
                  <label htmlFor="approach-code-editor" className="sr-only">
                    Editable Two Sum solution code
                  </label>
                  <textarea
                    id="approach-code-editor"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    spellCheck={false}
                    className="h-full min-h-[210px] w-full resize-none border border-border/80 bg-background/80 p-3.5 font-mono text-sm leading-[19px] text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent"
                  />
                </div>

                {/* Live Execution Output (always populated with 4 edge-case slots — zero dead space) */}
                <div className="border-t border-border/80 pt-3" aria-live="polite">
                  {runResult?.compileError ? (
                    <div className="border border-accent/50 bg-[var(--coral-bg)] p-2.5 font-mono text-sm text-foreground">
                      <strong className="text-path-accent">Execution Error:</strong> {runResult.compileError}
                    </div>
                  ) : (
                    <div className="grid gap-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-sm">
                        {!runResult ? (
                          <>
                            <span className="text-muted-foreground">
                              Edit any line above and click <strong className="text-foreground">Run Tests</strong>
                            </span>
                            <span className="text-muted-foreground tabular-nums">
                              4 edge cases ready
                            </span>
                          </>
                        ) : (
                          <>
                            <span
                              className={`font-semibold ${
                                runResult.allPassed ? "text-[var(--success-ink)]" : "text-path-accent"
                              }`}
                            >
                              {runResult.allPassed ? "PASS" : "CHECK FAILED"} · {runResult.passedCount} /{" "}
                              {runResult.totalCount} test cases passed
                            </span>
                            <span className="text-muted-foreground tabular-nums">
                              {runResult.engineLabel} · {runResult.totalRuntimeMs} ms
                            </span>
                          </>
                        )}
                      </div>
                      <div className="grid gap-1.5 sm:grid-cols-2">
                        {TWO_SUM_TESTS.map((tc) => {
                          const outcome = runResult?.outcomes.find((o) => o.id === tc.id)
                          return (
                            <div
                              key={tc.id}
                              className={`flex items-center justify-between gap-2 border px-2.5 py-1.5 font-mono text-[13px] ${
                                !outcome
                                  ? "border-border/70 bg-background/40 text-muted-foreground"
                                  : outcome.passed
                                    ? "border-emerald-500/35 bg-emerald-500/8 text-foreground"
                                    : "border-accent/45 bg-[var(--coral-bg)] text-foreground"
                              }`}
                            >
                              <span className="truncate">{tc.label}</span>
                              <span className="inline-flex shrink-0 items-center gap-1 font-semibold">
                                {!outcome ? (
                                  <span>READY</span>
                                ) : outcome.passed ? (
                                  <>
                                    <Check className="size-3 text-[var(--success-ink)]" aria-hidden="true" />
                                    OK
                                  </>
                                ) : (
                                  <>
                                    <X className="size-3 text-path-accent" aria-hidden="true" />
                                    Got {outcome.actualDisplay}
                                  </>
                                )}
                              </span>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Stage 03: Interview-Ready Rubric */}
            {activeStep === 2 && (
              <div className="flex flex-1 flex-col justify-between gap-5 p-6 sm:p-7">
                <div>
                  <p className="font-mono text-[13px] text-muted-foreground">
                    What Interviewers Score
                  </p>
                  <p className="mt-1 text-sm text-foreground">
                    Students practice explaining constraints before typing a single line.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="border border-border/80 bg-background/50 p-4">
                    <span className="font-mono text-[13px] text-path-accent">
                      Complexity Proof
                    </span>
                    <p className="mt-1.5 font-mono text-sm font-semibold text-foreground">
                      Time O(N) · Space O(N)
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Single linear scan with O(1) average hash lookup per element.
                    </p>
                  </div>
                  <div className="border border-border/80 bg-background/50 p-4">
                    <span className="font-mono text-[13px] text-[var(--svg-blue-ink)]">
                      Follow-Up Ready
                    </span>
                    <p className="mt-1.5 font-mono text-sm font-semibold text-foreground">
                      If input is sorted → O(1) Space
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Switch immediately to two pointers when extra memory is restricted.
                    </p>
                  </div>
                </div>

                <ul className="grid gap-2 border-t border-border/80 pt-3.5 text-sm text-foreground/90">
                  <li className="flex items-center gap-2">
                    <Check className="size-3.5 text-path-accent" aria-hidden="true" />
                    Duplicate elements handled before inserting current index
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="size-3.5 text-path-accent" aria-hidden="true" />
                    Negative numbers &amp; zero target verified with dry-run trace
                  </li>
                </ul>
              </div>
            )}

            {activeStep !== 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/80 bg-background/35 px-5 py-3 text-sm text-muted-foreground">
                <span>Zero-login sandbox · Same engine powers our adaptive diagnostic</span>
                <a
                  href="/diagnostic"
                  onClick={(e) => {
                    if (onNavigate) {
                      e.preventDefault()
                      onNavigate("/diagnostic")
                    }
                  }}
                  className="inline-flex items-center gap-1.5 font-medium text-foreground transition-colors hover:text-path-accent"
                >
                  Take adaptive diagnostic <ArrowRight className="size-3.5" aria-hidden="true" />
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
