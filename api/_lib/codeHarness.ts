// Shared hardened code-execution harness for serverless grading.
// Routes ALL 4 languages (Python, JavaScript, C++, Java) to the configured remote sandbox
// (OnlineCompiler.io Judge0-compatible API / Judge0 CE). Never embeds expected answers
// in runner source code, and never runs untrusted code in-process on the API server.

import { randomBytes } from "node:crypto"
import vm from "node:vm"
import { fetchWithTimeout } from "./server.js"
import type { DebugLang, DebugTestCase } from "./diagnosticDebugPool.js"

export interface GradedDebugOutcome {
  passed: boolean
  passedCount: number
  totalCount: number
  graderStatus: "ok" | "degraded" | "compile_error"
  compileError?: string
}

export interface RemoteTestCaseInput {
  id: string
  args: unknown[]
  expected: unknown
  label?: string
  hidden?: boolean
  compareUnordered?: boolean
}

export interface RemoteExecutionOutcome {
  engineLabel: string
  compileError?: string
  outcomes: Array<{
    id: string
    label: string
    hidden: boolean
    passed: boolean
    inputDisplay: string
    expectedDisplay: string
    actualDisplay: string
    error?: string
    runtimeMs: number
  }>
  totalRuntimeMs: number
}

export function deepEqual(a: unknown, b: unknown, unordered = false): boolean {
  if (Object.is(a, b) || (typeof a === "number" && typeof b === "number" && a === 0 && b === 0)) {
    return true
  }
  if (typeof a !== typeof b || a === null || b === null) return false
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false
    if (unordered) {
      const cmp = (x: unknown, y: unknown) =>
        typeof x === "number" && typeof y === "number"
          ? x - y
          : JSON.stringify(x).localeCompare(JSON.stringify(y))
      const sa = [...a].sort(cmp)
      const sb = [...b].sort(cmp)
      return sa.every((v, i) => deepEqual(v, sb[i], false))
    }
    return a.every((v, i) => deepEqual(v, b[i], false))
  }
  return false
}

/**
 * @internal Local unit-test helper only. Never called by serverless request handlers.
 */
export function runJsDebugInVm(
  code: string,
  fnName: string,
  cases: DebugTestCase[],
): GradedDebugOutcome {
  const sandbox = Object.create(null) as Record<string, unknown>
  sandbox.__smkArgsJson = ""
  const context = vm.createContext(sandbox, {
    codeGeneration: { strings: false, wasm: false },
  })
  try {
    const script = new vm.Script(
      `"use strict";\n${code}\n;const __smkResolvedFn = typeof ${fnName} === "function" ? ${fnName} : null;\n__smkResolvedFn !== null;`,
    )
    const hasFn = Boolean(script.runInContext(context, { timeout: 600 }))
    if (!hasFn) {
      return {
        passed: false,
        passedCount: 0,
        totalCount: cases.length,
        graderStatus: "compile_error",
        compileError: `Expected function ${fnName}() was not defined.`,
      }
    }
    const invokeScript = new vm.Script(
      `JSON.stringify(__smkResolvedFn(...JSON.parse(__smkArgsJson)))`,
    )
    let passedCount = 0
    for (const tc of cases) {
      try {
        sandbox.__smkArgsJson = JSON.stringify(tc.args)
        const rawActual = invokeScript.runInContext(context, {
          timeout: 600,
        })
        if (typeof rawActual !== "string") continue
        const actual = JSON.parse(rawActual) as unknown
        if (deepEqual(actual, tc.expected, tc.compareUnordered)) {
          passedCount += 1
        }
      } catch {
        // runtime error counts as failed case
      }
    }
    return {
      passed: passedCount === cases.length,
      passedCount,
      totalCount: cases.length,
      graderStatus: "ok",
    }
  } catch (err) {
    return {
      passed: false,
      passedCount: 0,
      totalCount: cases.length,
      graderStatus: "compile_error",
      compileError: err instanceof Error ? err.message.slice(0, 1200) : "Syntax error.",
    }
  }
}

type InferredArrayKind = "int" | "string" | "int2d" | "string2d"

function inferArrayKinds(cases: Array<{ args: unknown[] }>): Map<number, InferredArrayKind> {
  const kinds = new Map<number, InferredArrayKind>()
  for (const tc of cases) {
    tc.args.forEach((arg, idx) => {
      if (!Array.isArray(arg) || arg.length === 0) return
      const existing = kinds.get(idx)
      if (Array.isArray(arg[0])) {
        if (arg[0].length > 0 && typeof arg[0][0] === "string") {
          kinds.set(idx, "string2d")
        } else if (!existing || existing === "int") {
          kinds.set(idx, "int2d")
        }
      } else if (typeof arg[0] === "string") {
        if (existing !== "string2d") kinds.set(idx, "string")
      } else if (!existing) {
        kinds.set(idx, "int")
      }
    })
  }
  return kinds
}

function toCppTypeAndLiteral(
  val: unknown,
  hintedKind?: InferredArrayKind,
): { typeDecl: string; expr: string } {
  if (typeof val === "number") {
    return Number.isInteger(val)
      ? { typeDecl: "int", expr: String(val) }
      : { typeDecl: "double", expr: String(val) }
  }
  if (typeof val === "boolean") return { typeDecl: "bool", expr: val ? "true" : "false" }
  if (typeof val === "string") return { typeDecl: "string", expr: JSON.stringify(val) }
  if (Array.isArray(val)) {
    if (val.length === 0) {
      if (hintedKind === "int2d") return { typeDecl: "vector<vector<int>>", expr: "vector<vector<int>>{}" }
      if (hintedKind === "string2d") return { typeDecl: "vector<vector<string>>", expr: "vector<vector<string>>{}" }
      if (hintedKind === "string") return { typeDecl: "vector<string>", expr: "vector<string>{}" }
      return { typeDecl: "vector<int>", expr: "vector<int>{}" }
    }
    if (Array.isArray(val[0])) {
      if (val[0].length > 0 && typeof val[0][0] === "string") {
        const inner = val.map(
          (row) => `{${Array.isArray(row) ? row.map((v) => JSON.stringify(String(v))).join(", ") : ""}}`,
        )
        return { typeDecl: "vector<vector<string>>", expr: `vector<vector<string>>{${inner.join(", ")}}` }
      }
      const inner = val.map(
        (row) =>
          `{${Array.isArray(row) ? row.map((v) => (typeof v === "number" ? String(Math.trunc(v)) : "0")).join(", ") : ""}}`,
      )
      return { typeDecl: "vector<vector<int>>", expr: `vector<vector<int>>{${inner.join(", ")}}` }
    }
    if (typeof val[0] === "string") {
      return {
        typeDecl: "vector<string>",
        expr: `vector<string>{${val.map((v) => JSON.stringify(String(v))).join(", ")}}`,
      }
    }
    return {
      typeDecl: "vector<int>",
      expr: `vector<int>{${val.map((v) => String(Math.trunc(Number(v) || 0))).join(", ")}}`,
    }
  }
  return { typeDecl: "int", expr: "0" }
}

function toJavaLiteral(val: unknown, hintedKind?: InferredArrayKind): string {
  if (typeof val === "number") return Number.isInteger(val) ? String(val) : String(val)
  if (typeof val === "boolean") return val ? "true" : "false"
  if (typeof val === "string") return JSON.stringify(val)
  if (Array.isArray(val)) {
    if (val.length === 0) {
      if (hintedKind === "int2d") return "new int[][]{}"
      if (hintedKind === "string2d") return "new String[][]{}"
      if (hintedKind === "string") return "new String[]{}"
      return "new int[]{}"
    }
    if (Array.isArray(val[0])) {
      if (val[0].length > 0 && typeof val[0][0] === "string") {
        const inner = val.map(
          (row) => `{${Array.isArray(row) ? row.map((v) => JSON.stringify(String(v))).join(", ") : ""}}`,
        )
        return `new String[][]{${inner.join(", ")}}`
      }
      const inner = val.map(
        (row) =>
          `{${Array.isArray(row) ? row.map((v) => (typeof v === "number" ? String(Math.trunc(v)) : "0")).join(", ") : ""}}`,
      )
      return `new int[][]{${inner.join(", ")}}`
    }
    if (typeof val[0] === "string") {
      return `new String[]{${val.map((v) => JSON.stringify(String(v))).join(", ")}}`
    }
    return `new int[]{${val.map((v) => String(Math.trunc(Number(v) || 0))).join(", ")}}`
  }
  return "0"
}

export function buildRemoteHarness(
  language: DebugLang,
  code: string,
  fnName: string,
  cases: Array<{ id: string; args: unknown[] }>,
  nonce: string,
): string {
  if (language === "python") {
    const invocations = cases
      .map((tc, idx) => {
        const argList = tc.args.map((a) => JSON.stringify(a)).join(", ")
        return `try:\n    print("__SMK_${nonce}_${idx}__" + json.dumps(${fnName}(${argList})))\nexcept Exception as __e:\n    print("__SMK_${nonce}_${idx}____ERR__" + type(__e).__name__ + ": " + str(__e))`
      })
      .join("\n")
    return `import json\n\n${code}\n\n${invocations}\n`
  }

  if (language === "javascript") {
    const runnerInputs = JSON.stringify(cases.map((tc) => tc.args))
    return [
      code,
      `const __smkInputs = JSON.parse(${JSON.stringify(runnerInputs)});`,
      `for (let __i = 0; __i < __smkInputs.length; __i++) {`,
      `  try {`,
      `    const __actual = ${fnName}(...__smkInputs[__i]);`,
      `    console.log("__SMK_${nonce}_" + __i + "__" + JSON.stringify(__actual));`,
      `  } catch (__err) {`,
      `    console.log("__SMK_${nonce}_" + __i + "____ERR__" + (__err && __err.message ? __err.message : String(__err)));`,
      `  }`,
      `}`,
    ].join("\n")
  }

  const arrayKinds = inferArrayKinds(cases)

  if (language === "cpp") {
    const clean = code
      .replace(/^\s*#\s*include\b.*$/gm, "")
      .replace(/^\s*using\s+namespace\s+\w+\s*;\s*$/gm, "")
    const invocations = cases
      .map((tc, idx) => {
        const decls = tc.args
          .map((arg, ai) => {
            const { typeDecl, expr } = toCppTypeAndLiteral(arg, arrayKinds.get(ai))
            return `${typeDecl} a_${idx}_${ai} = ${expr};`
          })
          .join("\n    ")
        const callArgs = tc.args.map((_, ai) => `a_${idx}_${ai}`).join(", ")
        return `  {\n    ${decls}\n    cout << "__SMK_${nonce}_${idx}__";\n    __pj(${fnName}(${callArgs}));\n    cout << "\\n";\n  }`
      })
      .join("\n")
    return [
      `#include <bits/stdc++.h>`,
      `using namespace std;`,
      `void __pj(int v){cout<<v;}`,
      `void __pj(long long v){cout<<v;}`,
      `void __pj(double v){cout<<setprecision(12)<<v;}`,
      `void __pj(bool v){cout<<(v?"true":"false");}`,
      `void __pj(const string& s){cout<<'"';for(unsigned char c:s){if(c=='"')cout<<"\\\\\\"";else if(c=='\\\\')cout<<"\\\\\\\\";else if(c=='\\n')cout<<"\\\\n";else if(c=='\\r')cout<<"\\\\r";else if(c=='\\t')cout<<"\\\\t";else cout<<c;}cout<<'"';}`,
      `void __pj(const vector<int>& a){cout<<'[';for(size_t i=0;i<a.size();++i){if(i)cout<<',';cout<<a[i];}cout<<']';}`,
      `void __pj(const vector<string>& a){cout<<'[';for(size_t i=0;i<a.size();++i){if(i)cout<<',';__pj(a[i]);}cout<<']';}`,
      `void __pj(const vector<vector<int>>& a){cout<<'[';for(size_t i=0;i<a.size();++i){if(i)cout<<',';__pj(a[i]);}cout<<']';}`,
      `void __pj(const vector<vector<string>>& a){cout<<'[';for(size_t i=0;i<a.size();++i){if(i)cout<<',';__pj(a[i]);}cout<<']';}`,
      clean,
      `int main(){`,
      invocations,
      `return 0;`,
      `}`,
    ].join("\n")
  }

  // java
  const clean = code.replace(/^\s*import\s+[\w.*]+\s*;\s*$/gm, "")
  const hasClass = /\bclass\s+(?:Solution|Main)\b/.test(clean)
  const norm = hasClass
    ? clean.replace(/\bpublic\s+class\s+(Solution|Main)\b/g, "class $1")
    : `class Solution {\n${clean}\n}`
  const target = /\bclass\s+Main\b/.test(norm) ? "Main" : "Solution"
  const runner = target === "Main" ? "SmkRunner" : "Main"
  const invocations = cases
    .map((tc, idx) => {
      const argList = tc.args.map((a, ai) => toJavaLiteral(a, arrayKinds.get(ai))).join(", ")
      return `    try { System.out.println("__SMK_${nonce}_${idx}__" + __tj(new ${target}().${fnName}(${argList}))); } catch (Throwable __e) { System.out.println("__SMK_${nonce}_${idx}____ERR__" + __e.getClass().getSimpleName()); }`
    })
    .join("\n")
  return [
    `import java.util.*;`,
    norm,
    `public class ${runner} {`,
    `  static String __tj(int v){return Integer.toString(v);}`,
    `  static String __tj(long v){return Long.toString(v);}`,
    `  static String __tj(double v){return Double.toString(v);}`,
    `  static String __tj(boolean v){return v?"true":"false";}`,
    `  static String __tj(String s){if(s==null)return "null";StringBuilder b=new StringBuilder("\\"");for(int i=0;i<s.length();i++){char c=s.charAt(i);if(c=='"')b.append("\\\\\\"");else if(c=='\\\\')b.append("\\\\\\\\");else if(c=='\\n')b.append("\\\\n");else if(c=='\\r')b.append("\\\\r");else if(c=='\\t')b.append("\\\\t");else b.append(c);}return b.append("\\"").toString();}`,
    `  static String __tj(int[] a){if(a==null)return "null";StringBuilder b=new StringBuilder("[");for(int i=0;i<a.length;i++){if(i>0)b.append(",");b.append(a[i]);}return b.append("]").toString();}`,
    `  static String __tj(String[] a){if(a==null)return "null";StringBuilder b=new StringBuilder("[");for(int i=0;i<a.length;i++){if(i>0)b.append(",");b.append(__tj(a[i]));}return b.append("]").toString();}`,
    `  static String __tj(int[][] a){if(a==null)return "null";StringBuilder b=new StringBuilder("[");for(int i=0;i<a.length;i++){if(i>0)b.append(",");b.append(__tj(a[i]));}return b.append("]").toString();}`,
    `  static String __tj(String[][] a){if(a==null)return "null";StringBuilder b=new StringBuilder("[");for(int i=0;i<a.length;i++){if(i>0)b.append(",");b.append(__tj(a[i]));}return b.append("]").toString();}`,
    `  static String __tj(List<?> a){if(a==null)return "null";StringBuilder b=new StringBuilder("[");for(int i=0;i<a.size();i++){if(i>0)b.append(",");Object item=a.get(i);if(item instanceof String)b.append(__tj((String)item));else if(item instanceof Integer)b.append(item);else if(item instanceof Long)b.append(item);else if(item instanceof Boolean)b.append(item);else if(item instanceof List<?>)b.append(__tj((List<?>)item));else b.append(__tj(String.valueOf(item)));}return b.append("]").toString();}`,
    `  public static void main(String[] args){`,
    invocations,
    `  }`,
    `}`,
  ].join("\n")
}

export function resolveRemoteLanguage(language: DebugLang, judge0Url: string): {
  languageId: number
  engineLabel: string
} {
  const isOnlineCompiler = judge0Url.includes("onlinecompiler.io")
  if (isOnlineCompiler) {
    switch (language) {
      case "python":
        return { languageId: 113, engineLabel: "OnlineCompiler Python 3.14" }
      case "javascript":
        return { languageId: 102, engineLabel: "OnlineCompiler JavaScript (Node 24)" }
      case "cpp":
        return { languageId: 105, engineLabel: "OnlineCompiler C++ (GCC 15)" }
      case "java":
        return { languageId: 91, engineLabel: "OnlineCompiler Java (OpenJDK 25)" }
    }
  }
  switch (language) {
    case "python":
      return { languageId: 71, engineLabel: "Judge0 Python 3" }
    case "javascript":
      return { languageId: 63, engineLabel: "Judge0 JavaScript (Node.js)" }
    case "cpp":
      return { languageId: 54, engineLabel: "Judge0 C++17" }
    case "java":
      return { languageId: 62, engineLabel: "Judge0 Java 17" }
  }
}

export async function executeViaRemoteSandbox(
  language: DebugLang,
  code: string,
  fnName: string,
  cases: RemoteTestCaseInput[],
  timeoutMs = 12_000,
): Promise<RemoteExecutionOutcome | null> {
  const judge0Url = process.env.JUDGE0_API_URL?.replace(/\/+$/, "")
  if (!judge0Url) return null

  const nonce = randomBytes(8).toString("hex")
  const source = buildRemoteHarness(
    language,
    code,
    fnName,
    cases.map((tc) => ({ id: tc.id, args: tc.args })),
    nonce,
  )
  const { languageId, engineLabel } = resolveRemoteLanguage(language, judge0Url)

  const headers: Record<string, string> = { "Content-Type": "application/json" }
  if (process.env.JUDGE0_AUTH_TOKEN) headers["X-Auth-Token"] = process.env.JUDGE0_AUTH_TOKEN
  if (process.env.JUDGE0_API_KEY) headers["X-RapidAPI-Key"] = process.env.JUDGE0_API_KEY
  if (process.env.JUDGE0_API_HOST) headers["X-RapidAPI-Host"] = process.env.JUDGE0_API_HOST

  const t0 = Date.now()
  const resp = await fetchWithTimeout(
    `${judge0Url}/submissions?base64_encoded=false&wait=true`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({
        source_code: source,
        language_id: languageId,
        cpu_time_limit: 4,
      }),
    },
    timeoutMs,
  )
  if (!resp.ok) {
    throw new Error(`Remote grader returned HTTP ${resp.status}.`)
  }
  const data = (await resp.json()) as {
    stdout?: string | null
    stderr?: string | null
    compile_output?: string | null
  }
  const totalRuntimeMs = Math.max(1, Date.now() - t0)
  if (data.compile_output) {
    return {
      engineLabel,
      compileError: data.compile_output.trim().slice(0, 4000),
      outcomes: [],
      totalRuntimeMs,
    }
  }
  if (data.stderr && !(data.stdout ?? "").includes(`__SMK_${nonce}_`)) {
    return {
      engineLabel,
      compileError: data.stderr.trim().slice(0, 4000),
      outcomes: [],
      totalRuntimeMs,
    }
  }

  const lines = (data.stdout ?? "").split(/\r?\n/)
  const perCaseMs = Number((totalRuntimeMs / Math.max(1, cases.length)).toFixed(2))
  const outcomes = cases.map((tc, i) => {
    const marker = `__SMK_${nonce}_${i}__`
    const errMarker = `__ERR__`
    const hit = lines.find((l) => l.startsWith(marker))
    const inputDisplay = tc.hidden ? "Hidden" : tc.args.map((a) => JSON.stringify(a)).join(", ")
    const expectedDisplay = tc.hidden ? "Hidden" : JSON.stringify(tc.expected)
    const label = tc.hidden ? "Hidden edge case" : tc.label || `Case ${i + 1}`

    if (!hit) {
      return {
        id: tc.id,
        label,
        hidden: Boolean(tc.hidden),
        passed: false,
        inputDisplay,
        expectedDisplay,
        actualDisplay: tc.hidden ? "Failed" : "Runtime Error",
        error: tc.hidden ? undefined : "Missing output from test harness",
        runtimeMs: perCaseMs,
      }
    }

    const raw = hit.slice(marker.length).trim()
    if (raw.startsWith(errMarker)) {
      const errMsg = raw.slice(errMarker.length).trim() || "Runtime Error"
      return {
        id: tc.id,
        label,
        hidden: Boolean(tc.hidden),
        passed: false,
        inputDisplay,
        expectedDisplay,
        actualDisplay: tc.hidden ? "Failed" : "Runtime Error",
        error: tc.hidden ? undefined : errMsg,
        runtimeMs: perCaseMs,
      }
    }

    let actual: unknown
    try {
      actual = JSON.parse(raw)
    } catch {
      actual = raw
    }
    const passed = deepEqual(actual, tc.expected, tc.compareUnordered)
    return {
      id: tc.id,
      label,
      hidden: Boolean(tc.hidden),
      passed,
      inputDisplay,
      expectedDisplay,
      actualDisplay: tc.hidden ? (passed ? "Passed" : "Failed") : JSON.stringify(actual),
      runtimeMs: perCaseMs,
    }
  })

  return { engineLabel, outcomes, totalRuntimeMs }
}

export async function gradeDebugSubmissionServer(
  language: DebugLang,
  code: string,
  fnName: string,
  cases: DebugTestCase[],
): Promise<GradedDebugOutcome> {
  if (!code.trim() || code.length > 16000) {
    return {
      passed: false,
      passedCount: 0,
      totalCount: cases.length,
      graderStatus: "compile_error",
      compileError: "Write a valid solution before finishing.",
    }
  }

  try {
    const result = await executeViaRemoteSandbox(
      language,
      code,
      fnName,
      cases.map((tc, i) => ({
        id: `dbg-${i}`,
        args: tc.args,
        expected: tc.expected,
        hidden: tc.hidden,
        compareUnordered: tc.compareUnordered,
      })),
      10_000,
    )
    if (!result) {
      return {
        passed: false,
        passedCount: 0,
        totalCount: cases.length,
        graderStatus: "degraded",
      }
    }
    if (result.compileError) {
      return {
        passed: false,
        passedCount: 0,
        totalCount: cases.length,
        graderStatus: "compile_error",
        compileError: result.compileError.slice(0, 1800),
      }
    }
    const passedCount = result.outcomes.filter((o) => o.passed).length
    return {
      passed: passedCount === cases.length,
      passedCount,
      totalCount: cases.length,
      graderStatus: "ok",
    }
  } catch {
    return {
      passed: false,
      passedCount: 0,
      totalCount: cases.length,
      graderStatus: "degraded",
    }
  }
}
