import test from "node:test"
import assert from "node:assert/strict"
import { ALL_OA_PROBLEMS } from "../src/data/problems"
import { runSandboxedCode } from "../src/lib/codeRunner"
import { JS_REFERENCE_SOLUTIONS } from "./referenceSolutions/js"

test("60-problem bank satisfies schema, tier distribution, hints, and hidden test requirements", () => {
  assert.equal(ALL_OA_PROBLEMS.length, 60)

  const seenIds = new Set<string>()
  const tierCounts = new Map<string, number>()

  for (const p of ALL_OA_PROBLEMS) {
    assert.ok(!seenIds.has(p.id), `Duplicate problem id: ${p.id}`)
    seenIds.add(p.id)
    tierCounts.set(p.tier, (tierCounts.get(p.tier) ?? 0) + 1)

    assert.ok(p.title.length >= 3, `Short title on ${p.id}`)
    assert.ok(p.pattern.length >= 2, `Missing pattern on ${p.id}`)
    assert.ok(p.companyStyle.length >= 2, `Missing companyStyle on ${p.id}`)
    assert.ok(["Easy", "Medium", "Hard"].includes(p.difficulty), `Bad difficulty on ${p.id}`)
    assert.equal(p.hints.length, 2, `Expected 2 hints on ${p.id}`)
    assert.ok(p.hints[0].trim().length > 5 && p.hints[1].trim().length > 5, `Empty hint on ${p.id}`)
    assert.ok(p.testCases.length >= 4, `Expected >=4 tests on ${p.id}`)
    const sampleCount = p.testCases.filter((t) => !t.hidden).length
    const hiddenCount = p.testCases.filter((t) => t.hidden).length
    assert.ok(sampleCount >= 1, `Expected >=1 sample test on ${p.id}`)
    assert.ok(hiddenCount >= 2, `Expected >=2 hidden tests on ${p.id}`)

    for (const lang of ["python", "javascript", "cpp", "java"] as const) {
      assert.ok(p.functionNames[lang]?.length >= 2, `Missing fnName ${lang} on ${p.id}`)
      assert.ok(p.starterCode[lang]?.length >= 10, `Missing starterCode ${lang} on ${p.id}`)
    }
  }

  assert.equal(tierCounts.get("Service / Core IT"), 20)
  assert.equal(tierCounts.get("Product Core"), 25)
  assert.equal(tierCounts.get("Advanced Product"), 15)
})

test("all 240 boilerplate starter stubs fail their test suites", async () => {
  for (const p of ALL_OA_PROBLEMS) {
    for (const lang of ["python", "javascript", "cpp", "java"] as const) {
      const res = await runSandboxedCode({
        language: lang,
        functionName: p.functionNames[lang],
        code: p.starterCode[lang],
        testCases: p.testCases,
      })
      assert.equal(
        res.allPassed,
        false,
        `Starter stub for ${p.id} (${lang}) unexpectedly passed all tests`,
      )
    }
  }
})

test("all 60 JavaScript reference solutions pass every sample and hidden test case", async () => {
  for (const p of ALL_OA_PROBLEMS) {
    const code = JS_REFERENCE_SOLUTIONS[p.id]
    assert.ok(code, `Missing JS reference solution for ${p.id}`)
    const res = await runSandboxedCode({
      language: "javascript",
      functionName: p.functionNames.javascript,
      code,
      testCases: p.testCases,
    })
    assert.equal(res.compileError, undefined, `${p.id} compileError: ${res.compileError}`)
    assert.equal(
      res.allPassed,
      true,
      `${p.id} failed (${res.passedCount}/${res.totalCount}): ${JSON.stringify(res.outcomes.filter((o) => !o.passed))}`,
    )
  }
})
