import { fileURLToPath, URL } from "node:url"
import type { IncomingMessage, ServerResponse } from "node:http"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, loadEnv, type ViteDevServer } from "vite"

const MAX_DEV_BODY_BYTES = 128 * 1024

function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let total = 0
    req.on("data", (chunk: Buffer) => {
      total += chunk.length
      if (total > MAX_DEV_BODY_BYTES) {
        reject(new Error("Request body exceeds 128 KB limit."))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8")
      if (!raw) {
        resolve({})
        return
      }
      try {
        resolve(JSON.parse(raw))
      } catch (err) {
        reject(err)
      }
    })
    req.on("error", reject)
  })
}

function attachDevApiMiddleware(server: ViteDevServer, routePath: string, moduleUrl: string) {
  server.middlewares.use(routePath, async (req: IncomingMessage, res: ServerResponse, next) => {
    if (req.method !== "POST") {
      next()
      return
    }
    try {
      const body = await readJsonBody(req)
      const mod = (await server.ssrLoadModule(moduleUrl)) as {
        default?: (
          mockReq: {
            method: string
            url?: string
            query?: Record<string, string | string[] | undefined>
            headers: IncomingMessage["headers"]
            body: unknown
            socket: { remoteAddress?: string }
          },
          mockRes: {
            status: (code: number) => unknown
            json: (payload: unknown) => void
            setHeader: (name: string, value: string) => void
          },
        ) => Promise<void>
      }
      if (!mod.default) {
        res.statusCode = 500
        res.end(JSON.stringify({ error: `Missing handler in ${moduleUrl}` }))
        return
      }
      let statusCode = 200
      const mockRes = {
        status(code: number) {
          statusCode = code
          return mockRes
        },
        setHeader(name: string, value: string) {
          res.setHeader(name, value)
        },
        json(payload: unknown) {
          res.statusCode = statusCode
          res.setHeader("Content-Type", "application/json")
          res.end(JSON.stringify(payload))
        },
      }
      const rawUrl = (req as IncomingMessage & { originalUrl?: string }).originalUrl ?? req.url ?? "/"
      const parsedUrl = new URL(rawUrl, "http://localhost")
      const queryObj: Record<string, string> = {}
      parsedUrl.searchParams.forEach((value, key) => {
        queryObj[key] = value
      })
      const actionMatch = parsedUrl.pathname.match(/^\/api\/(?:attendance|diagnostic)\/([^/?#]+)/)
      if (actionMatch?.[1] && !queryObj.action) {
        queryObj.action = actionMatch[1]
      }
      await mod.default(
        {
          method: req.method ?? "POST",
          url: rawUrl,
          query: queryObj,
          headers: req.headers,
          body,
          socket: { remoteAddress: req.socket?.remoteAddress },
        },
        mockRes,
      )
    } catch (err) {
      res.statusCode = 400
      res.setHeader("Content-Type", "application/json")
      res.end(JSON.stringify({ error: err instanceof Error ? err.message : "Dev API error" }))
    }
  })
}

export default defineConfig(({ mode }) => {
  // Hydrate server-side API keys (JUDGE0_*, DIAGNOSTIC_SESSION_SECRET, FIREBASE_*) into process.env
  // for local Vite dev API middlewares without exposing them to client bundles.
  const serverEnv = loadEnv(mode, process.cwd(), "")
  for (const key of [
    "JUDGE0_API_URL",
    "JUDGE0_AUTH_TOKEN",
    "JUDGE0_API_KEY",
    "JUDGE0_API_HOST",
    "PISTON_API_URL",
    "DIAGNOSTIC_SESSION_SECRET",
    "FIREBASE_DATABASE_ID",
    "FIREBASE_SERVICE_ACCOUNT_JSON",
    "ALLOWED_ORIGINS",
  ]) {
    if (!process.env[key] && serverEnv[key]) {
      process.env[key] = serverEnv[key]
    }
  }

  return {
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "smk-dev-api-routes",
      configureServer(server) {
        attachDevApiMiddleware(server, "/api/leetcode", "/api/leetcode.ts")
        attachDevApiMiddleware(server, "/api/execute", "/api/execute.ts")
        attachDevApiMiddleware(server, "/api/enquiry", "/api/enquiry.ts")
        attachDevApiMiddleware(server, "/api/attendance/check-in", "/api/attendance.ts")
        attachDevApiMiddleware(server, "/api/attendance/rotating-code", "/api/attendance.ts")
        attachDevApiMiddleware(server, "/api/cohorts/redeem", "/api/cohorts/redeem.ts")
        attachDevApiMiddleware(server, "/api/student/sync-summary", "/api/student/sync-summary.ts")
        attachDevApiMiddleware(server, "/api/oa/submit", "/api/oa/submit.ts")
        attachDevApiMiddleware(server, "/api/diagnostic/start", "/api/diagnostic.ts")
        attachDevApiMiddleware(server, "/api/diagnostic/answer", "/api/diagnostic.ts")
        attachDevApiMiddleware(server, "/api/diagnostic/finish", "/api/diagnostic.ts")
        attachDevApiMiddleware(server, "/api/diagnostic/claim", "/api/diagnostic.ts")
        attachDevApiMiddleware(server, "/api/admin/delete-user", "/api/admin/delete-user.ts")
      },
    },
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined
          if (id.includes("firebase") || id.includes("@firebase")) return "firebase-vendor"
          if (id.includes("react-router") || id.includes("react-dom") || id.includes("/react/")) {
            return "react-vendor"
          }
          if (id.includes("lucide-react")) return "icons-vendor"
          return undefined
        },
      },
    },
  },
  }
})
