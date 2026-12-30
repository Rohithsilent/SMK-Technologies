// Shared hardened code-execution harness for serverless diagnostic grading.
// Zero unsafe eval; JS executes in isolated Node vm with strict timeouts;
// Python/C++/Java execute remotely via Judge0 / OnlineCompiler.io when configured.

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

export function deepEqual(a: unknown, b: unknown, unordered = false): boolean {
  if (Object.is(a, b)) return true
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

export function runJsDebugInVm(
  code: string,
  fnName: string,
  cases: DebugTestCase[],
): GradedDebugOutcome {
  const sandbox = Object.create(null) as Record<string, unknown>
  const context = vm.createContext(sandbox, {
    codeGeneration: { strings: false, wasm: false },
  })
  try {
    const script = new vm.Script(
      `"use strict";\n${code}\n;typeof ${fnName} === "function" ? ${fnName} : null;`,
    )
    const fn = script.runInContext(context, { timeout: 600 }) as unknown
    if (typeof fn !== "function") {
      return {
        passed: false,
        passedCount: 0,
        totalCount: cases.length,
        graderStatus: "compile_error",
        compileError: `Expected function ${fnName}() was not defined.`,
      }
    }
    let passedCount = 0
    for (const tc of cases) {
      try {
        sandbox.__smkArgs = JSON.parse(JSON.stringify(tc.args)) as unknown[]
        sandbox.__smkFn = fn
        const actual = new vm.Script("__smkFn(...__smkArgs)").runInContext(context, {
          timeout: 600,
        })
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

function toCppTypeAndLiteral(val: unknown): { typeDecl: string; expr: string } {
  if (typeof val === "number") return { typeDecl: "int", expr: String(Math.trunc(val)) }
  if (typeof val === "boolean") return { typeDecl: "bool", expr: val ? "true" : "false" }
  if (typeof val === "string") return { typeDecl: "string", expr: JSON.stringify(val) }
  if (Array.isArray(val)) {
    if (val.length > 0 && typeof val[0] === "string") {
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

function toJavaLiteral(val: unknown): string {
  if (typeof val === "number") return String(Math.trunc(val))
  if (typeof val === "boolean") return val ? "true" : "false"
  if (typeof val === "string") return JSON.stringify(val)
  if (Array.isArray(val)) {
    if (val.length > 0 && typeof val[0] === "string") {
      return `new String[]{${val.map((v) => JSON.stringify(String(v))).join(", ")}}`
    }
    return `new int[]{${val.map((v) => String(Math.trunc(Number(v) || 0))).join(", ")}}`
  }
  return "0"
}

function buildWrappedSource(
  language: DebugLang,
  code: string,
  fnName: string,
  cases: DebugTestCase[],
  nonce: string,
): string {
  if (language === "python") {
    const invocations = cases
      .map((tc, idx) => {
        const argList = tc.args.map((a) => JSON.stringify(a)).join(", ")
        return `try:\n    print("__SMK_${nonce}_${idx}__" + json.dumps(${fnName}(${argList})))\nexcept Exception as __e:\n    print("__SMK_${nonce}_${idx}____ERR__")`
      })
      .join("\n")
    return `import json\n\n${code}\n\n${invocations}\n`
  }
  if (language === "cpp") {
    const clean = code
      .replace(/^\s*#\s*include\b.*$/gm, "")
      .replace(/^\s*using\s+namespace\s+\w+\s*;\s*$/gm, "")
    const invocations = cases
      .map((tc, idx) => {
        const decls = tc.args
          .map((arg, ai) => {
            const { typeDecl, expr } = toCppTypeAndLiteral(arg)
            return `${typeDecl} a_${idx}_${ai} = ${expr};`
          })
          .join("\n    ")
        const callArgs = tc.args.map((_, ai) => `a_${idx}_${ai}`).join(", ")
        return `  {\n    ${decls}\n    cout << "__SMK_${nonce}_${idx}__";\n    __pj(${fnName}(${callArgs}));\n    cout << "\\n";\n  }`
      })
      .join("\n")
    return `#include <bits/stdc++.h>\nusing namespace std;\nvoid __pj(int v){cout<<v;}\nvoid __pj(bool v){cout<<(v?"true":"false");}\nvoid __pj(const string& s){cout<<'"'<<s<<'"';}\nvoid __pj(const vector<int>& a){cout<<'[';for(size_t i=0;i<a.size();++i){if(i)cout<<',';cout<<a[i];}cout<<']';}\n${clean}\nint main(){\n${invocations}\nreturn 0;\n}`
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
      const argList = tc.args.map((a) => toJavaLiteral(a)).join(", ")
      return `    System.out.println("__SMK_${nonce}_${idx}__" + __tj(new ${target}().${fnName}(${argList})));`
    })
    .join("\n")
  return `import java.util.*;\n${norm}\npublic class ${runner} {\n  static String __tj(int v){return Integer.toString(v);}\n  static String __tj(boolean v){return v?"true":"false";}\n  static String __tj(String s){return "\\""+s+"\\"";}\n  static String __tj(int[] a){if(a==null)return "null";StringBuilder b=new StringBuilder("[");for(int i=0;i<a.length;i++){if(i>0)b.append(",");b.append(a[i]);}return b.append("]").toString();}\n  public static void main(String[] args){\n${invocations}\n  }\n}`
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

  if (language === "javascript") {
    return runJsDebugInVm(code, fnName, cases)
  }

  const judge0Url = process.env.JUDGE0_API_URL?.replace(/\/+$/, "")
  if (!judge0Url) {
    return {
      passed: false,
      passedCount: 0,
      totalCount: cases.length,
      graderStatus: "degraded",
    }
  }

  const nonce = randomBytes(6).toString("hex")
  const source = buildWrappedSource(language, code, fnName, cases, nonce)
  const isOnlineCompiler = judge0Url.includes("onlinecompiler.io")
  const langId = isOnlineCompiler
    ? language === "python"
      ? 113
      : language === "cpp"
        ? 105
        : 91
    : language === "python"
      ? 71
      : language === "cpp"
        ? 54
        : 62

  const headers: Record<string, string> = { "Content-Type": "application/json" }
  if (process.env.JUDGE0_AUTH_TOKEN) headers["X-Auth-Token"] = process.env.JUDGE0_AUTH_TOKEN
  if (process.env.JUDGE0_API_KEY) headers["X-RapidAPI-Key"] = process.env.JUDGE0_API_KEY
  if (process.env.JUDGE0_API_HOST) headers["X-RapidAPI-Host"] = process.env.JUDGE0_API_HOST

  try {
    const resp = await fetchWithTimeout(
      `${judge0Url}/submissions?base64_encoded=false&wait=true`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({
          source_code: source,
          language_id: langId,
          cpu_time_limit: 4,
        }),
      },
      10_000,
    )
    if (!resp.ok) {
      return { passed: false, passedCount: 0, totalCount: cases.length, graderStatus: "degraded" }
    }
    const data = (await resp.json()) as {
      stdout?: string | null
      stderr?: string | null
      compile_output?: string | null
    }
    if (data.compile_output) {
      return {
        passed: false,
        passedCount: 0,
        totalCount: cases.length,
        graderStatus: "compile_error",
        compileError: data.compile_output.trim().slice(0, 1800),
      }
    }
    const lines = (data.stdout ?? "").split(/\r?\n/)
    let passedCount = 0
    for (let i = 0; i < cases.length; i++) {
      const marker = `__SMK_${nonce}_${i}__`
      const hit = lines.find((l) => l.startsWith(marker))
      if (!hit) continue
      const raw = hit.slice(marker.length).trim()
      if (raw === "__ERR__") continue
      try {
        const parsed = JSON.parse(raw)
        if (deepEqual(parsed, cases[i].expected, cases[i].compareUnordered)) {
          passedCount += 1
        }
      } catch {
        // ignore unparseable output
      }
    }
    return {
      passed: passedCount === cases.length,
      passedCount,
      totalCount: cases.length,
      graderStatus: "ok",
    }
  } catch {
    return { passed: false, passedCount: 0, totalCount: cases.length, graderStatus: "degraded" }
  }
}
