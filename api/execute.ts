// Vercel Serverless Function: Hardened C++17 & Java 17 Judge0 / Piston execution proxy.
// Requires FIREBASE_SERVICE_ACCOUNT_JSON + JUDGE0_API_URL (or PISTON_API_URL) in production.

import { randomBytes } from "node:crypto"
import {
  applyStandardHeaders,
  checkRateLimit,
  fetchWithTimeout,
  getClientIp,
  isAllowedOrigin,
  isValidIdentifier,
  requireVerifiedAuth,
  type ApiRequest,
  type ApiResponse,
} from "./_lib/server.js"

interface TestCaseInput {
  id: string
  label: string
  args: unknown[]
  expected: unknown
  hidden?: boolean
  compareUnordered?: boolean
}

interface ExecuteBody {
  language?: "cpp" | "java"
  code?: string
  functionName?: string
  testCases?: TestCaseInput[]
}

function escapeStringLiteral(value: string): string {
  return JSON.stringify(value)
}

function toCppTypeAndLiteral(val: unknown): { typeDecl: string; expr: string } {
  if (typeof val === "number") {
    if (Number.isInteger(val)) return { typeDecl: "int", expr: String(val) }
    return { typeDecl: "double", expr: String(val) }
  }
  if (typeof val === "boolean") {
    return { typeDecl: "bool", expr: val ? "true" : "false" }
  }
  if (typeof val === "string") {
    return { typeDecl: "string", expr: escapeStringLiteral(val) }
  }
  if (Array.isArray(val)) {
    if (val.length > 0 && Array.isArray(val[0])) {
      if (val[0].length > 0 && typeof val[0][0] === "string") {
        const inner = val.map((row) => {
          const items = Array.isArray(row) ? row.map((v) => escapeStringLiteral(String(v))).join(", ") : ""
          return `{${items}}`
        })
        return {
          typeDecl: "vector<vector<string>>",
          expr: `vector<vector<string>>{${inner.join(", ")}}`,
        }
      }
      const inner = val.map((row) => {
        const items = Array.isArray(row) ? row.map((v) => (typeof v === "number" ? String(Math.trunc(v)) : "0")).join(", ") : ""
        return `{${items}}`
      })
      return { typeDecl: "vector<vector<int>>", expr: `vector<vector<int>>{${inner.join(", ")}}` }
    }
    if (val.length > 0 && typeof val[0] === "string") {
      return {
        typeDecl: "vector<string>",
        expr: `vector<string>{${val.map((v) => escapeStringLiteral(String(v))).join(", ")}}`,
      }
    }
    return {
      typeDecl: "vector<int>",
      expr: `vector<int>{${val.map((v) => (typeof v === "number" ? String(Math.trunc(v)) : "0")).join(", ")}}`,
    }
  }
  return { typeDecl: "int", expr: "0" }
}

function toJavaLiteral(val: unknown): string {
  if (typeof val === "number") {
    return Number.isInteger(val) ? String(val) : String(val)
  }
  if (typeof val === "boolean") return val ? "true" : "false"
  if (typeof val === "string") return escapeStringLiteral(val)
  if (Array.isArray(val)) {
    if (val.length > 0 && Array.isArray(val[0])) {
      if (val[0].length > 0 && typeof val[0][0] === "string") {
        const inner = val.map((row) => {
          const items = Array.isArray(row) ? row.map((v) => escapeStringLiteral(String(v))).join(", ") : ""
          return `{${items}}`
        })
        return `new String[][]{${inner.join(", ")}}`
      }
      const inner = val.map((row) => {
        const items = Array.isArray(row) ? row.map((v) => (typeof v === "number" ? String(Math.trunc(v)) : "0")).join(", ") : ""
        return `{${items}}`
      })
      return `new int[][]{${inner.join(", ")}}`
    }
    if (val.length > 0 && typeof val[0] === "string") {
      return `new String[]{${val.map((v) => escapeStringLiteral(String(v))).join(", ")}}`
    }
    return `new int[]{${val.map((v) => (typeof v === "number" ? String(Math.trunc(v)) : "0")).join(", ")}}`
  }
  return "0"
}

function buildCppHarness(
  userCode: string,
  functionName: string,
  testCases: TestCaseInput[],
  nonce: string,
): string {
  const cleanUser = userCode
    .replace(/^\s*#\s*include\b.*$/gm, "")
    .replace(/^\s*using\s+namespace\s+\w+\s*;\s*$/gm, "")
  const invocations = testCases
    .map((tc, idx) => {
      const decls = tc.args
        .map((arg, aIdx) => {
          const { typeDecl, expr } = toCppTypeAndLiteral(arg)
          return `${typeDecl} a_${idx}_${aIdx} = ${expr};`
        })
        .join("\n    ")
      const callArgs = tc.args.map((_, aIdx) => `a_${idx}_${aIdx}`).join(", ")
      return `  {\n    ${decls}\n    cout << "__SMK_OUT_${nonce}_${idx}__";\n    __printJson(${functionName}(${callArgs}));\n    cout << "\\n";\n  }`
    })
    .join("\n")

  return `#include <bits/stdc++.h>
using namespace std;

void __printJson(int v) { cout << v; }
void __printJson(long long v) { cout << v; }
void __printJson(double v) { cout << setprecision(12) << v; }
void __printJson(bool v) { cout << (v ? "true" : "false"); }
void __printJson(const string& s) {
  cout << '"';
  for (unsigned char c : s) {
    if (c == '"') cout << "\\\\\\"";
    else if (c == '\\\\') cout << "\\\\\\\\";
    else if (c == '\\n') cout << "\\\\n";
    else if (c == '\\r') cout << "\\\\r";
    else if (c == '\\t') cout << "\\\\t";
    else cout << c;
  }
  cout << '"';
}
void __printJson(const vector<int>& arr) {
  cout << '[';
  for (size_t i = 0; i < arr.size(); ++i) {
    if (i) cout << ',';
    cout << arr[i];
  }
  cout << ']';
}
void __printJson(const vector<string>& arr) {
  cout << '[';
  for (size_t i = 0; i < arr.size(); ++i) {
    if (i) cout << ',';
    __printJson(arr[i]);
  }
  cout << ']';
}
void __printJson(const vector<vector<int>>& arr) {
  cout << '[';
  for (size_t i = 0; i < arr.size(); ++i) {
    if (i) cout << ',';
    __printJson(arr[i]);
  }
  cout << ']';
}
void __printJson(const vector<vector<string>>& arr) {
  cout << '[';
  for (size_t i = 0; i < arr.size(); ++i) {
    if (i) cout << ',';
    __printJson(arr[i]);
  }
  cout << ']';
}

${cleanUser}

int main() {
${invocations}
  return 0;
}
`
}

function buildJavaHarness(
  userCode: string,
  functionName: string,
  testCases: TestCaseInput[],
  nonce: string,
): string {
  const withoutImports = userCode.replace(/^\s*import\s+[\w.*]+\s*;\s*$/gm, "")
  const hasClassWrapper = /\bclass\s+(?:Solution|Main)\b/.test(withoutImports)
  const normalizedClass = hasClassWrapper
    ? withoutImports.replace(/\bpublic\s+class\s+(Solution|Main)\b/g, "class $1")
    : `class Solution {\n${withoutImports}\n}`
  const targetClass = /\bclass\s+Main\b/.test(normalizedClass) ? "Main" : "Solution"
  const runnerClassName = targetClass === "Main" ? "SmkRunner" : "Main"

  const invocations = testCases
    .map((tc, idx) => {
      const callArgs = tc.args.map((arg) => toJavaLiteral(arg)).join(", ")
      return `    System.out.println("__SMK_OUT_${nonce}_${idx}__" + __toJson(new ${targetClass}().${functionName}(${callArgs})));`
    })
    .join("\n")

  return `import java.util.*;

${normalizedClass}

public class ${runnerClassName} {
  static String __toJson(int v) { return Integer.toString(v); }
  static String __toJson(long v) { return Long.toString(v); }
  static String __toJson(double v) { return Double.toString(v); }
  static String __toJson(boolean v) { return v ? "true" : "false"; }
  static String __toJson(String s) {
    if (s == null) return "null";
    StringBuilder sb = new StringBuilder("\\"");
    for (int i = 0; i < s.length(); i++) {
      char c = s.charAt(i);
      if (c == '"') sb.append("\\\\\\"");
      else if (c == '\\\\') sb.append("\\\\\\\\");
      else if (c == '\\n') sb.append("\\\\n");
      else if (c == '\\r') sb.append("\\\\r");
      else if (c == '\\t') sb.append("\\\\t");
      else sb.append(c);
    }
    sb.append("\\"");
    return sb.toString();
  }
  static String __toJson(int[] arr) {
    if (arr == null) return "null";
    StringBuilder sb = new StringBuilder("[");
    for (int i = 0; i < arr.length; i++) {
      if (i > 0) sb.append(",");
      sb.append(arr[i]);
    }
    sb.append("]");
    return sb.toString();
  }
  static String __toJson(String[] arr) {
    if (arr == null) return "null";
    StringBuilder sb = new StringBuilder("[");
    for (int i = 0; i < arr.length; i++) {
      if (i > 0) sb.append(",");
      sb.append(__toJson(arr[i]));
    }
    sb.append("]");
    return sb.toString();
  }
  static String __toJson(int[][] arr) {
    if (arr == null) return "null";
    StringBuilder sb = new StringBuilder("[");
    for (int i = 0; i < arr.length; i++) {
      if (i > 0) sb.append(",");
      sb.append(__toJson(arr[i]));
    }
    sb.append("]");
    return sb.toString();
  }
  static String __toJson(String[][] arr) {
    if (arr == null) return "null";
    StringBuilder sb = new StringBuilder("[");
    for (int i = 0; i < arr.length; i++) {
      if (i > 0) sb.append(",");
      sb.append(__toJson(arr[i]));
    }
    sb.append("]");
    return sb.toString();
  }
  static String __toJson(List<List<Integer>> arr) {
    if (arr == null) return "null";
    StringBuilder sb = new StringBuilder("[");
    for (int i = 0; i < arr.size(); i++) {
      if (i > 0) sb.append(",");
      List<Integer> inner = arr.get(i);
      sb.append("[");
      for (int j = 0; j < inner.size(); j++) {
        if (j > 0) sb.append(",");
        sb.append(inner.get(j));
      }
      sb.append("]");
    }
    sb.append("]");
    return sb.toString();
  }
  static String __toJson(List<List<String>> arr) {
    if (arr == null) return "null";
    StringBuilder sb = new StringBuilder("[");
    for (int i = 0; i < arr.size(); i++) {
      if (i > 0) sb.append(",");
      List<String> inner = arr.get(i);
      sb.append("[");
      for (int j = 0; j < inner.size(); j++) {
        if (j > 0) sb.append(",");
        sb.append(__toJson(inner.get(j)));
      }
      sb.append("]");
    }
    sb.append("]");
    return sb.toString();
  }

  public static void main(String[] args) {
${invocations}
  }
}
`
}

function deepEqual(a: unknown, b: unknown, unordered = false): boolean {
  if (Object.is(a, b)) return true
  if (typeof a !== typeof b || a === null || b === null) return false
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false
    if (unordered) {
      const sortKey = (v: unknown) => JSON.stringify(v)
      const sa = [...a].sort((x, y) => {
        if (typeof x === "number" && typeof y === "number") return x - y
        return sortKey(x).localeCompare(sortKey(y))
      })
      const sb = [...b].sort((x, y) => {
        if (typeof x === "number" && typeof y === "number") return x - y
        return sortKey(x).localeCompare(sortKey(y))
      })
      return sa.every((v, i) => deepEqual(v, sb[i], false))
    }
    return a.every((v, i) => deepEqual(v, b[i], false))
  }
  return false
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  applyStandardHeaders(res)
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" })
    return
  }
  if (!isAllowedOrigin(req)) {
    res.status(403).json({ error: "Origin not allowed." })
    return
  }

  const judge0Url = process.env.JUDGE0_API_URL?.replace(/\/+$/, "")
  const pistonUrl = process.env.PISTON_API_URL?.replace(/\/+$/, "")
  if (!judge0Url && !pistonUrl) {
    res.status(501).json({ error: "Remote compiler proxy is not configured." })
    return
  }

  const authCtx = await requireVerifiedAuth(req, res, { requireEmailVerified: true })
  if (!authCtx) return

  const rate = checkRateLimit(`exec:${authCtx.decoded.uid}:${getClientIp(req)}`, 20, 60_000)
  if (!rate.allowed) {
    res.setHeader("Retry-After", String(rate.retryAfterSec))
    res.status(429).json({ error: "Too many code runs. Wait a moment and try again." })
    return
  }

  const body = (req.body ?? {}) as ExecuteBody
  const { language, code, functionName, testCases } = body
  if (
    (language !== "cpp" && language !== "java") ||
    typeof code !== "string" ||
    !isValidIdentifier(functionName) ||
    !Array.isArray(testCases)
  ) {
    res.status(400).json({ error: "Invalid execution payload." })
    return
  }
  if (code.length === 0 || code.length > 20000 || testCases.length === 0 || testCases.length > 25) {
    res.status(400).json({ error: "Payload exceeds safety limits." })
    return
  }

  const nonce = randomBytes(6).toString("hex")
  const wrappedSource =
    language === "cpp"
      ? buildCppHarness(code, functionName, testCases, nonce)
      : buildJavaHarness(code, functionName, testCases, nonce)

  const startMs = Date.now()
  let stdout = ""
  let compileError = ""
  let engineLabel = language === "cpp" ? "Judge0 C++17" : "Judge0 Java 17"

  try {
    if (judge0Url) {
      const headers: Record<string, string> = { "Content-Type": "application/json" }
      // OnlineCompiler.io Judge0-compatible endpoint uses X-Auth-Token; RapidAPI uses X-RapidAPI-Key/Host
      if (process.env.JUDGE0_AUTH_TOKEN) headers["X-Auth-Token"] = process.env.JUDGE0_AUTH_TOKEN
      if (process.env.JUDGE0_API_KEY) headers["X-RapidAPI-Key"] = process.env.JUDGE0_API_KEY
      if (process.env.JUDGE0_API_HOST) headers["X-RapidAPI-Host"] = process.env.JUDGE0_API_HOST

      const isOnlineCompiler = judge0Url.includes("onlinecompiler.io")
      const languageId = isOnlineCompiler
        ? language === "cpp"
          ? 105
          : 91
        : language === "cpp"
          ? 54
          : 62
      engineLabel = isOnlineCompiler
        ? language === "cpp"
          ? "OnlineCompiler C++ (GCC 15)"
          : "OnlineCompiler Java (OpenJDK 25)"
        : engineLabel
      const resp = await fetchWithTimeout(
        `${judge0Url}/submissions?base64_encoded=false&wait=true`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            source_code: wrappedSource,
            language_id: languageId,
            cpu_time_limit: 4,
          }),
        },
        10_000,
      )
      if (!resp.ok) {
        res.status(502).json({ error: `Judge0 upstream returned ${resp.status}` })
        return
      }
      const data = (await resp.json()) as {
        stdout?: string | null
        stderr?: string | null
        compile_output?: string | null
      }
      if (data.compile_output) compileError = data.compile_output.trim()
      else if (data.stderr) compileError = data.stderr.trim()
      stdout = data.stdout ?? ""
    } else if (pistonUrl) {
      engineLabel = language === "cpp" ? "Piston C++17" : "Piston Java 17"
      const resp = await fetchWithTimeout(
        `${pistonUrl}/execute`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            language: language === "cpp" ? "c++" : "java",
            version: "*",
            files: [{ name: language === "cpp" ? "main.cpp" : "Main.java", content: wrappedSource }],
          }),
        },
        10_000,
      )
      if (!resp.ok) {
        res.status(502).json({ error: `Piston upstream returned ${resp.status}` })
        return
      }
      const data = (await resp.json()) as {
        compile?: { stderr?: string; output?: string }
        run?: { stdout?: string; stderr?: string; code?: number }
      }
      if (data.compile?.stderr) compileError = data.compile.stderr.trim()
      else if (data.run?.stderr && data.run.code !== 0) compileError = data.run.stderr.trim()
      stdout = data.run?.stdout ?? ""
    }
  } catch (err) {
    const message =
      err instanceof Error && err.name === "AbortError"
        ? "Remote execution timed out."
        : "Remote execution failed."
    res.status(502).json({ error: message })
    return
  }

  const totalRuntimeMs = Math.max(1, Date.now() - startMs)
  if (compileError) {
    res.status(200).json({
      language,
      engineLabel,
      passedCount: 0,
      totalCount: testCases.length,
      allPassed: false,
      totalRuntimeMs,
      compileError: compileError.slice(0, 4000),
      outcomes: [],
    })
    return
  }

  const lines = stdout.split(/\r?\n/)
  const outcomes = testCases.map((tc, idx) => {
    const marker = `__SMK_OUT_${nonce}_${idx}__`
    const matchedLine = lines.find((line) => line.startsWith(marker))
    const rawLine = matchedLine ? matchedLine.slice(marker.length).trim() : undefined
    let actual: unknown
    let parseErr: string | undefined
    if (rawLine === undefined) {
      parseErr = "Missing output line from test harness"
    } else {
      try {
        actual = JSON.parse(rawLine)
      } catch {
        actual = rawLine
      }
    }
    const passed = !parseErr && deepEqual(actual, tc.expected, tc.compareUnordered)
    return {
      id: tc.id,
      label: tc.hidden ? "Hidden test case" : tc.label,
      hidden: Boolean(tc.hidden),
      passed,
      inputDisplay: tc.hidden ? "Hidden" : (tc.args ?? []).map((a) => JSON.stringify(a)).join(", "),
      expectedDisplay: tc.hidden ? "Hidden" : JSON.stringify(tc.expected),
      actualDisplay: tc.hidden ? (passed ? "Passed" : "Failed") : parseErr ? "Runtime Error" : JSON.stringify(actual),
      error: parseErr,
      runtimeMs: Number((totalRuntimeMs / testCases.length).toFixed(2)),
    }
  })

  const passedCount = outcomes.filter((o) => o.passed).length
  res.status(200).json({
    language,
    engineLabel,
    passedCount,
    totalCount: testCases.length,
    allPassed: passedCount === testCases.length,
    totalRuntimeMs,
    outcomes,
  })
}
