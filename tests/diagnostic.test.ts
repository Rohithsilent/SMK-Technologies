import test from "node:test"
import assert from "node:assert/strict"
import { readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { SERVER_DIAGNOSTIC_BANK } from "../api/_lib/diagnosticBank"
import { SERVER_DEBUG_POOL } from "../api/_lib/diagnosticDebugPool"
import {
  buildStudyPlan,
  computeReadinessBand,
  computeWeeksEta,
  countAxes,
  estimateAxisScores,
  estimateThetaMap,
  selectDebugTaskId,
  selectNextItem,
  type IrtResponse,
} from "../api/_lib/diagnosticIrt"
import { runJsDebugInVm } from "../api/_lib/codeHarness"
import { signToken, verifyToken } from "../api/_lib/diagnosticToken"
import { runSandboxedCode } from "../src/lib/codeRunner"

const DEBUG_REF_SOLUTIONS: Record<string, Record<"python" | "javascript" | "cpp" | "java", string>> = {
  "diag-dbg-two-sum": {
    python: `def two_sum(nums, target):\n  seen = {}\n  for i, num in enumerate(nums):\n    need = target - num\n    if need in seen:\n      return [seen[need], i]\n    seen[num] = i\n  return []`,
    javascript: `function twoSum(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (seen.has(need)) return [seen.get(need), i];\n    seen.set(nums[i], i);\n  }\n  return [];\n}`,
    cpp: `vector<int> twoSum(vector<int>& nums, int target) {\n  unordered_map<int, int> seen;\n  for (int i = 0; i < nums.size(); i++) {\n    int need = target - nums[i];\n    if (seen.count(need)) return {seen[need], i};\n    seen[nums[i]] = i;\n  }\n  return {};\n}`,
    java: `public int[] twoSum(int[] nums, int target) {\n  Map<Integer, Integer> seen = new HashMap<>();\n  for (int i = 0; i < nums.length; i++) {\n    int need = target - nums[i];\n    if (seen.containsKey(need)) return new int[]{seen.get(need), i};\n    seen.put(nums[i], i);\n  }\n  return new int[]{};\n}`,
  },
  "diag-dbg-valid-brackets": {
    python: `def is_valid(s):\n  stack = []\n  pairs = {")": "(", "]": "[", "}": "{"}\n  for c in s:\n    if c == "(" or c == "[" or c == "{":\n      stack.append(c)\n    else:\n      if len(stack) == 0 or stack.pop() != pairs[c]:\n        return False\n  return len(stack) == 0`,
    javascript: `function isValid(s) {\n  const stack = [];\n  const pairs = { ")": "(", "]": "[", "}": "{" };\n  for (const c of s) {\n    if (c === "(" || c === "[" || c === "{") stack.push(c);\n    else if (!stack.length || stack.pop() !== pairs[c]) return false;\n  }\n  return stack.length === 0;\n}`,
    cpp: `bool isValid(string s) {\n  vector<char> st;\n  for (int i = 0; i < s.size(); i++) {\n    char c = s[i];\n    if (c == '(' || c == '[' || c == '{') st.push_back(c);\n    else {\n      if (st.empty()) return false;\n      char top = st.back();\n      st.pop_back();\n      if ((c == ')' && top != '(') || (c == ']' && top != '[') || (c == '}' && top != '{')) return false;\n    }\n  }\n  return st.empty();\n}`,
    java: `public boolean isValid(String s) {\n  Deque<Character> st = new ArrayDeque<>();\n  for (int i = 0; i < s.length(); i++) {\n    char c = s.charAt(i);\n    if (c == '(' || c == '[' || c == '{') st.push(c);\n    else {\n      if (st.isEmpty()) return false;\n      char top = st.pop();\n      if ((c == ')' && top != '(') || (c == ']' && top != '[') || (c == '}' && top != '{')) return false;\n    }\n  }\n  return st.isEmpty();\n}`,
  },
  "diag-dbg-binary-search": {
    python: `def binary_search(nums, target):\n  l, r = 0, len(nums) - 1\n  while l <= r:\n    mid = (l + r) // 2\n    if nums[mid] == target:\n      return mid\n    elif nums[mid] < target:\n      l = mid + 1\n    else:\n      r = mid - 1\n  return -1`,
    javascript: `function binarySearch(nums, target) {\n  let l = 0, r = nums.length - 1;\n  while (l <= r) {\n    const mid = Math.floor((l + r) / 2);\n    if (nums[mid] === target) return mid;\n    if (nums[mid] < target) l = mid + 1;\n    else r = mid - 1;\n  }\n  return -1;\n}`,
    cpp: `int binarySearch(vector<int>& nums, int target) {\n  int l = 0, r = (int)nums.size() - 1;\n  while (l <= r) {\n    int mid = l + (r - l) / 2;\n    if (nums[mid] == target) return mid;\n    if (nums[mid] < target) l = mid + 1;\n    else r = mid - 1;\n  }\n  return -1;\n}`,
    java: `public int binarySearch(int[] nums, int target) {\n  int l = 0, r = nums.length - 1;\n  while (l <= r) {\n    int mid = l + (r - l) / 2;\n    if (nums[mid] == target) return mid;\n    if (nums[mid] < target) l = mid + 1;\n    else r = mid - 1;\n  }\n  return -1;\n}`,
  },
  "diag-dbg-sliding-window": {
    python: `def longest_unique(s):\n  last = {}\n  left = 0\n  best = 0\n  for r, ch in enumerate(s):\n    if ch in last and last[ch] >= left:\n      left = last[ch] + 1\n    last[ch] = r\n    best = max(best, r - left + 1)\n  return best`,
    javascript: `function longestUnique(s) {\n  const last = new Map();\n  let left = 0, best = 0;\n  for (let r = 0; r < s.length; r++) {\n    const ch = s[r];\n    if (last.has(ch) && last.get(ch) >= left) left = last.get(ch) + 1;\n    last.set(ch, r);\n    best = Math.max(best, r - left + 1);\n  }\n  return best;\n}`,
    cpp: `int longestUnique(string s) {\n  unordered_map<char, int> last;\n  int left = 0, best = 0;\n  for (int r = 0; r < s.size(); r++) {\n    char ch = s[r];\n    if (last.count(ch) && last[ch] >= left) left = last[ch] + 1;\n    last[ch] = r;\n    best = max(best, r - left + 1);\n  }\n  return best;\n}`,
    java: `public int longestUnique(String s) {\n  Map<Character, Integer> last = new HashMap<>();\n  int left = 0, best = 0;\n  for (int r = 0; r < s.length(); r++) {\n    char ch = s.charAt(r);\n    if (last.containsKey(ch) && last.get(ch) >= left) left = last.get(ch) + 1;\n    last.put(ch, r);\n    best = Math.max(best, r - left + 1);\n  }\n  return best;\n}`,
  },
}

test("diagnostic bank has 60 valid unique items balanced across 4 axes and 3 difficulties", () => {
  assert.equal(SERVER_DIAGNOSTIC_BANK.length, 60)
  const seen = new Set<string>()
  const axisDiff = new Map<string, number>()

  for (const item of SERVER_DIAGNOSTIC_BANK) {
    assert.ok(!seen.has(item.id), `Duplicate item id ${item.id}`)
    seen.add(item.id)
    assert.equal(item.options.length, 4, `Expected 4 options on ${item.id}`)
    assert.ok(
      item.options.some((o) => o.id === item.correctOptionId),
      `Correct option missing on ${item.id}`,
    )
    assert.ok(item.explanation.trim().length >= 15, `Short explanation on ${item.id}`)
    const key = `${item.axis}:${item.difficulty}`
    axisDiff.set(key, (axisDiff.get(key) ?? 0) + 1)
  }

  for (const axis of ["problemSolving", "complexityIntuition", "codeTracing", "stackCoreCs"]) {
    for (const diff of ["Easy", "Medium", "Hard"]) {
      assert.equal(axisDiff.get(`${axis}:${diff}`), 5, `Expected 5 items for ${axis}:${diff}`)
    }
  }
})

test("IRT MAP estimation is monotonic, bounded, and shrinks SE as items increase", () => {
  const wrongVec: IrtResponse[] = Array.from({ length: 10 }, (_, i) => ({
    id: `w${i}`,
    axis: "problemSolving",
    a: 1.0,
    b: -0.2,
    correct: false,
  }))
  const mixedVec: IrtResponse[] = wrongVec.map((r, i) => ({ ...r, correct: i % 2 === 0 }))
  const rightVec: IrtResponse[] = wrongVec.map((r) => ({ ...r, correct: true }))

  const low = estimateThetaMap(wrongVec)
  const mid = estimateThetaMap(mixedVec)
  const high = estimateThetaMap(rightVec)

  assert.ok(low.theta < mid.theta && mid.theta < high.theta)
  assert.ok(low.score < mid.score && mid.score < high.score)
  assert.ok(low.score >= 5 && high.score <= 98)

  const shortEst = estimateThetaMap(mixedVec.slice(0, 2))
  const fullEst = estimateThetaMap(mixedVec)
  assert.ok(fullEst.se < shortEst.se, "SE must decrease with more informative responses")

  assert.equal(computeReadinessBand(42), "Foundation")
  assert.equal(computeReadinessBand(65), "Assessment-Ready")
  assert.equal(computeReadinessBand(84), "Product-Ready")
  assert.equal(computeWeeksEta(85, "Product Startup / Engineering", "3rd Year"), 0)
  assert.ok(computeWeeksEta(50, "Product Startup / Engineering", "3rd Year") > 0)

  const axes = estimateAxisScores(mixedVec, mid.theta, 1)
  assert.equal(Object.keys(axes).length, 5)
  const plan = buildStudyPlan(axes, "Full-Stack / AI Role", "3rd Year")
  assert.equal(plan.length, 3)
})

test("adaptive selector covers all 4 objective axes (>=2 each) with zero repeats", () => {
  const askedIds: string[] = []
  const responses: IrtResponse[] = []
  let theta = 0

  for (let i = 0; i < 11; i++) {
    const next = selectNextItem(
      SERVER_DIAGNOSTIC_BANK,
      askedIds,
      responses,
      "Full-Stack / AI Role",
      theta,
    )
    assert.ok(next, `Missing item at step ${i}`)
    assert.ok(!askedIds.includes(next.id), `Repeated item ${next.id}`)
    askedIds.push(next.id)
    responses.push({
      id: next.id,
      axis: next.axis,
      a: next.a,
      b: next.b,
      correct: i % 2 === 0,
    })
    theta = estimateThetaMap(responses).theta
  }

  const counts = countAxes(responses)
  assert.ok(counts.problemSolving >= 2)
  assert.ok(counts.complexityIntuition >= 2)
  assert.ok(counts.codeTracing >= 2)
  assert.ok(counts.stackCoreCs >= 2)
  assert.ok(["diag-dbg-two-sum", "diag-dbg-valid-brackets", "diag-dbg-binary-search", "diag-dbg-sliding-window"].includes(selectDebugTaskId(theta, "Full-Stack / AI Role")))
})

test("adaptive selector ramps gently and caps Hard questions even for all-correct runs", () => {
  for (const tier of ["Service / Mass Recruiter", "Product Startup / Engineering"] as const) {
    const askedIds: string[] = []
    const responses: IrtResponse[] = []
    const diffs: string[] = []
    let theta = 0

    for (let i = 0; i < 11; i++) {
      const next = selectNextItem(SERVER_DIAGNOSTIC_BANK, askedIds, responses, tier, theta)
      assert.ok(next)
      askedIds.push(next.id)
      diffs.push(next.difficulty)
      responses.push({ id: next.id, axis: next.axis, a: next.a, b: next.b, correct: true })
      theta = estimateThetaMap(responses).theta
    }

    assert.equal(diffs[0], "Easy", `First item for ${tier} should be Easy warm-up`)
    assert.ok(!diffs.slice(0, 3).includes("Hard"), `No Hard items in warm-up steps 0-2 for ${tier}`)
    const hardTotal = diffs.filter((d) => d === "Hard").length
    const cap = tier === "Service / Mass Recruiter" ? 2 : 3
    assert.ok(hardTotal <= cap, `Expected <=${cap} Hard items for ${tier}, got ${hardTotal}: ${diffs.join(",")}`)
  }

  // Verify 12/12 perfect run scores >= 94/100 (intuitive top-band score)
  const perfect12: IrtResponse[] = Array.from({ length: 12 }, (_, i) => ({
    id: `p${i}`,
    axis: i === 11 ? "liveDebugging" : "problemSolving",
    a: i === 11 ? 1.35 : 1.0,
    b: i === 0 ? -1.0 : i >= 9 ? 1.15 : 0.0,
    correct: true,
  }))
  assert.ok(estimateThetaMap(perfect12).score >= 94)

  // Verify step 0 randomizes across Easy warm-up items
  const firstIds = new Set<string>()
  for (let s = 0; s < 20; s++) {
    const it = selectNextItem(SERVER_DIAGNOSTIC_BANK, [], [], "Product Startup / Engineering", 0)
    assert.ok(it && it.difficulty === "Easy")
    firstIds.add(it.id)
  }
  assert.ok(firstIds.size >= 3, `Expected varied opening questions, got: ${[...firstIds].join(",")}`)
})

test("all 4 rotating debug challenges fail buggy starters and pass reference fixes across 4 languages", async () => {
  assert.equal(SERVER_DEBUG_POOL.length, 4)

  for (const task of SERVER_DEBUG_POOL) {
    const refs = DEBUG_REF_SOLUTIONS[task.id]
    assert.ok(refs, `Missing refs for ${task.id}`)

    // Verify Node VM JS grader too
    const vmBuggy = runJsDebugInVm(task.buggyStarter.javascript, task.functionNames.javascript, task.testCases)
    assert.equal(vmBuggy.passed, false, `${task.id} buggy JS should fail Node VM`)
    const vmFixed = runJsDebugInVm(refs.javascript, task.functionNames.javascript, task.testCases)
    assert.equal(vmFixed.passed, true, `${task.id} fixed JS should pass Node VM`)

    for (const lang of ["python", "javascript", "cpp", "java"] as const) {
      const badRes = await runSandboxedCode({
        language: lang,
        functionName: task.functionNames[lang],
        code: task.buggyStarter[lang],
        testCases: task.testCases,
      })
      assert.equal(badRes.allPassed, false, `${task.id} (${lang}) buggy starter should NOT pass`)

      const goodRes = await runSandboxedCode({
        language: lang,
        functionName: task.functionNames[lang],
        code: refs[lang],
        testCases: task.testCases,
      })
      assert.equal(goodRes.compileError, undefined, `${task.id} (${lang}) compileError: ${goodRes.compileError}`)
      assert.equal(goodRes.allPassed, true, `${task.id} (${lang}) failed (${goodRes.passedCount}/${goodRes.totalCount})`)
    }
  }
})

test("HMAC diagnostic tokens reject tampering and expiry", () => {
  const valid = signToken({ kind: "diag_session", sid: "abc", exp: Date.now() + 60_000 })
  assert.equal(verifyToken<{ sid: string; exp: number }>(valid)?.sid, "abc")

  const tampered = valid.slice(0, -2) + (valid.endsWith("AA") ? "BB" : "AA")
  assert.equal(verifyToken(tampered), null)

  const expired = signToken({ kind: "diag_session", sid: "old", exp: Date.now() - 1000 })
  assert.equal(verifyToken(expired), null)
})

test("no file in src/ imports server-only diagnostic answer keys", () => {
  function walk(dir: string): string[] {
    const out: string[] = []
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry)
      if (statSync(full).isDirectory()) out.push(...walk(full))
      else if (/\.(ts|tsx|js|jsx)$/.test(entry)) out.push(full)
    }
    return out
  }
  for (const file of walk("src")) {
    const src = readFileSync(file, "utf8")
    assert.ok(!src.includes("diagnosticBank"), `Client file ${file} must not import diagnosticBank`)
    assert.ok(!src.includes("diagnosticDebugPool"), `Client file ${file} must not import diagnosticDebugPool`)
  }
})
