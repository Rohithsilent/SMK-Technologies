import type { AuthPageMode } from "@/pages/AuthPage"

export default function AuthIllustration({ mode }: { mode: AuthPageMode }) {
  return (
    <div
      className="auth-illustration-stage relative w-full overflow-hidden border border-border"
      aria-hidden="true"
    >
      {mode === "register" ? (
        /* ─── Campus Cohort Onboarding Pipeline (4.8s sequence) ─── */
        <svg
          viewBox="0 0 460 256"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-auto w-full"
        >
          {/* Base Connection Wires */}
          <line x1="142" y1="108" x2="170" y2="108" stroke="var(--svg-stroke)" strokeWidth="1.6" />
          <line x1="290" y1="108" x2="318" y2="108" stroke="var(--svg-stroke)" strokeWidth="1.6" />

          {/* Sequential Animated Signal Wires */}
          <line x1="142" y1="108" x2="170" y2="108" stroke="var(--svg-coral)" strokeWidth="2.6" className="anim-auth-wire-1" />
          <line x1="290" y1="108" x2="318" y2="108" stroke="var(--svg-blue)" strokeWidth="2.6" className="anim-auth-wire-2" />

          {/* Node 1: Account Credentials */}
          <g>
            <rect x="18" y="42" width="124" height="132" fill="var(--svg-panel)" stroke="var(--svg-ink)" strokeWidth="1.5" />
            <rect x="18" y="42" width="124" height="132" fill="none" stroke="var(--svg-coral)" strokeWidth="2" className="anim-auth-ring-1" />
            <rect x="18" y="42" width="124" height="24" fill="var(--svg-header-bar)" />
            <circle cx="31" cy="54" r="2.6" fill="#FFFFFF" />
            <circle cx="41" cy="54" r="2.6" fill="#FFFFFF" fillOpacity="0.6" />
            <text x="53" y="57.5" fill="#FFFFFF" fontSize="8.5" fontFamily="monospace" fontWeight="700">01 · ACCOUNT</text>

            {/* Avatar Placeholder */}
            <rect x="30" y="78" width="28" height="28" fill="var(--svg-blue)" stroke="var(--svg-ink)" strokeWidth="1.2" />
            <circle cx="44" cy="88" r="4.5" fill="#FFFFFF" />
            <path d="M36 101C36 96.5 40 94.5 44 94.5C48 94.5 52 96.5 52 101" fill="#FFFFFF" />

            <rect x="65" y="81" width="64" height="7" fill="var(--svg-panel-inner)" stroke="var(--svg-stroke-soft)" strokeWidth="1" />
            <rect x="65" y="93" width="46" height="6" fill="var(--svg-panel-inner)" stroke="var(--svg-stroke-soft)" strokeWidth="1" />

            <text x="30" y="124" fill="var(--svg-muted)" fontSize="7.4" fontFamily="monospace" fontWeight="600">@college.edu.in</text>
            <rect x="30" y="131" width="100" height="18" fill="var(--svg-panel-inner)" stroke="var(--svg-stroke)" strokeWidth="1" />
            <rect x="30" y="131" width="100" height="2" fill="var(--svg-coral)" className="anim-auth-scan" />
            <text x="80" y="143" textAnchor="middle" fill="var(--svg-text)" fontSize="7.5" fontFamily="monospace" fontWeight="700">GOOGLE / EMAIL</text>

            <rect x="30" y="155" width="100" height="11" fill="var(--svg-panel)" />
            <g className="anim-auth-badge-1">
              <text x="80" y="163" textAnchor="middle" fill="var(--success-ink)" fontSize="7.4" fontFamily="monospace" fontWeight="700">✔ IDENTITY OK</text>
            </g>
          </g>

            {/* Node 2: Campus Cohort Verification */}
          <g>
            <rect x="170" y="34" width="120" height="148" fill="var(--svg-panel)" stroke="var(--svg-ink)" strokeWidth="1.5" />
            <rect x="170" y="34" width="120" height="148" fill="none" stroke="var(--svg-blue)" strokeWidth="2.2" className="anim-auth-ring-2" />
            <rect x="170" y="34" width="120" height="24" fill="var(--svg-blue)" stroke="var(--svg-ink)" strokeWidth="1.5" />
            <text x="230" y="49.5" textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontFamily="monospace" fontWeight="700">02 · COHORT</text>

            <rect x="182" y="70" width="96" height="24" fill="var(--svg-panel)" stroke="var(--svg-stroke)" strokeWidth="1.1" />
            <text x="190" y="80" fill="var(--svg-muted)" fontSize="6.5" fontFamily="monospace" fontWeight="600">ROLL NO</text>
            <text x="190" y="90" fill="var(--svg-text)" fontSize="8.2" fontFamily="monospace" fontWeight="700">22R01A0512</text>

            <rect x="182" y="101" width="46" height="22" fill="var(--svg-panel)" stroke="var(--svg-stroke)" strokeWidth="1.1" />
            <text x="205" y="115" textAnchor="middle" fill="var(--svg-text)" fontSize="7.8" fontFamily="monospace" fontWeight="700">CSE</text>

            <rect x="232" y="101" width="46" height="22" fill="var(--svg-panel)" stroke="var(--svg-stroke)" strokeWidth="1.1" />
            <text x="255" y="115" textAnchor="middle" fill="var(--svg-text)" fontSize="7.8" fontFamily="monospace" fontWeight="700">3RD YR</text>

            {/* Invite Code Pill */}
            <rect x="182" y="131" width="96" height="24" fill="var(--svg-panel)" stroke="var(--svg-coral)" strokeWidth="1.4" />
            <text x="230" y="146" textAnchor="middle" fill="var(--svg-text)" fontSize="8" fontFamily="monospace" fontWeight="700">SMK-CSE-2026</text>
            <g className="anim-auth-code-fill">
              <rect x="182" y="131" width="96" height="24" fill="var(--svg-coral)" />
              <text x="230" y="146" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontFamily="monospace" fontWeight="700">SMK-CSE-2026</text>
            </g>

            <text x="230" y="170" textAnchor="middle" fill="var(--svg-muted)" fontSize="7.2" fontFamily="monospace" fontWeight="600">NAAC / NBA LINK</text>
          </g>

          {/* Node 3: Unlocked LMS Portal */}
          <g>
            <rect x="318" y="42" width="124" height="132" fill="var(--svg-panel)" stroke="var(--svg-ink)" strokeWidth="1.5" />
            <rect x="318" y="42" width="124" height="132" fill="none" stroke="var(--success-ink)" strokeWidth="2" className="anim-auth-ring-3" />
            <rect x="318" y="42" width="124" height="24" fill="var(--svg-header-bar)" />
            <text x="380" y="57.5" textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontFamily="monospace" fontWeight="700">03 · PORTAL</text>

            {/* Mini Modules */}
            <rect x="330" y="76" width="100" height="18" fill="var(--svg-panel-inner)" stroke="var(--svg-stroke)" strokeWidth="1" />
            <text x="339" y="88" fill="var(--svg-text)" fontSize="7.4" fontFamily="monospace" fontWeight="700">DSA CODE LAB</text>
            <circle cx="419" cy="85" r="3" fill="var(--svg-blue)" />

            <rect x="330" y="100" width="100" height="18" fill="var(--svg-panel-inner)" stroke="var(--svg-stroke)" strokeWidth="1" />
            <text x="339" y="112" fill="var(--svg-text)" fontSize="7.4" fontFamily="monospace" fontWeight="700">TIMED OA IDE</text>
            <circle cx="419" cy="109" r="3" fill="var(--svg-coral)" />

            <rect x="330" y="124" width="100" height="18" fill="var(--svg-panel-inner)" stroke="var(--svg-stroke)" strokeWidth="1" />
            <text x="339" y="136" fill="var(--svg-text)" fontSize="7.4" fontFamily="monospace" fontWeight="700">LEETCODE SYNC</text>
            <circle cx="419" cy="133" r="3" fill="var(--success-ink)" />

            {/* Unlock Badge */}
            <rect x="330" y="149" width="100" height="17" fill="var(--svg-panel)" stroke="var(--svg-stroke-soft)" strokeWidth="1" />
            <text x="380" y="160" textAnchor="middle" fill="var(--svg-muted)" fontSize="7.2" fontFamily="monospace" fontWeight="600">LOCKED</text>
            <g className="anim-auth-unlock">
              <rect x="330" y="149" width="100" height="17" fill="var(--success-fill)" stroke="var(--success-ink)" strokeWidth="1" />
              <text x="380" y="160" textAnchor="middle" fill="#FFFFFF" fontSize="7.6" fontFamily="monospace" fontWeight="700">✔ UNLOCKED</text>
            </g>
          </g>

          {/* Bottom Telemetry Bar */}
          <rect x="18" y="206" width="424" height="30" fill="var(--svg-panel)" stroke="var(--svg-ink)" strokeWidth="1.4" />
          <circle cx="34" cy="221" r="3.5" fill="var(--svg-coral)" className="anim-blink" />
          <text x="46" y="224" fill="var(--svg-text)" fontSize="8.2" fontFamily="monospace" fontWeight="700">
            Account → Batch Invite → Verified Workspace
          </text>
          <rect x="348" y="212" width="84" height="18" fill="var(--svg-blue)" stroke="var(--svg-ink)" strokeWidth="1" />
          <text x="390" y="224" textAnchor="middle" fill="#FFFFFF" fontSize="7.8" fontFamily="monospace" fontWeight="700">LIVE READY</text>
        </svg>
      ) : mode === "login" ? (
        /* ─── Role-Scoped Workspace Sign-In Handshake (4.8s sequence) ─── */
        <svg
          viewBox="0 0 460 256"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-auto w-full"
        >
          {/* Base Wires */}
          <line x1="142" y1="108" x2="188" y2="108" stroke="var(--svg-stroke)" strokeWidth="1.6" />
          <line x1="272" y1="108" x2="314" y2="56" stroke="var(--svg-stroke)" strokeWidth="1.4" />
          <line x1="272" y1="108" x2="314" y2="108" stroke="var(--svg-stroke)" strokeWidth="1.4" />
          <line x1="272" y1="108" x2="314" y2="160" stroke="var(--svg-stroke)" strokeWidth="1.4" />

          {/* Animated Signal Wires */}
          <line x1="142" y1="108" x2="188" y2="108" stroke="var(--svg-coral)" strokeWidth="2.6" className="anim-auth-wire-1" />
          <line x1="272" y1="108" x2="314" y2="56" stroke="var(--svg-blue)" strokeWidth="2.2" className="anim-auth-wire-2" />
          <line x1="272" y1="108" x2="314" y2="108" stroke="var(--svg-coral)" strokeWidth="2.2" className="anim-auth-wire-2" />
          <line x1="272" y1="108" x2="314" y2="160" stroke="var(--success-ink)" strokeWidth="2.2" className="anim-auth-wire-2" />

          {/* Left: Credential Card */}
          <g>
            <rect x="18" y="48" width="124" height="120" fill="var(--svg-panel)" stroke="var(--svg-ink)" strokeWidth="1.5" />
            <rect x="18" y="48" width="124" height="24" fill="var(--svg-header-bar)" />
            <text x="80" y="63.5" textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontFamily="monospace" fontWeight="700">SIGN IN KEY</text>

            <rect x="30" y="84" width="100" height="20" fill="var(--svg-panel-inner)" stroke="var(--svg-stroke)" strokeWidth="1" />
            <text x="38" y="97" fill="var(--svg-text)" fontSize="7.4" fontFamily="monospace" fontWeight="600">user@college.edu</text>

            <rect x="30" y="110" width="100" height="20" fill="var(--svg-panel-inner)" stroke="var(--svg-stroke)" strokeWidth="1" />
            <circle cx="42" cy="120" r="2.2" fill="var(--svg-ink)" />
            <circle cx="52" cy="120" r="2.2" fill="var(--svg-ink)" />
            <circle cx="62" cy="120" r="2.2" fill="var(--svg-ink)" />
            <circle cx="72" cy="120" r="2.2" fill="var(--svg-ink)" />
            <circle cx="82" cy="120" r="2.2" fill="var(--svg-ink)" />
            <circle cx="92" cy="120" r="2.2" fill="var(--svg-ink)" />
            <rect x="30" y="110" width="100" height="2" fill="var(--svg-coral)" className="anim-auth-scan" />

            <rect x="30" y="138" width="100" height="18" fill="var(--svg-blue)" stroke="var(--svg-ink)" strokeWidth="1" />
            <text x="80" y="150" textAnchor="middle" fill="#FFFFFF" fontSize="7.4" fontFamily="monospace" fontWeight="700">VERIFY SESSION</text>
          </g>

          {/* Center: Orbital RBAC Auth Gate */}
          <g>
            <g className="anim-orbital-1" style={{ transformOrigin: "230px 108px" }}>
              <ellipse cx="230" cy="108" rx="44" ry="26" fill="none" stroke="var(--svg-ink)" strokeWidth="1.25" />
              <circle cx="274" cy="108" r="4" fill="var(--svg-coral)" />
              <circle cx="186" cy="108" r="3.8" fill="var(--svg-blue)" stroke="var(--svg-ink)" strokeWidth="1" />
            </g>
            <g className="anim-orbital-2" style={{ transformOrigin: "230px 108px" }}>
              <ellipse cx="230" cy="108" rx="36" ry="36" fill="none" stroke="var(--svg-ink)" strokeWidth="1.1" strokeDasharray="4 3" />
              <circle cx="230" cy="72" r="3.5" fill="var(--svg-coral)" />
            </g>

            {/* Core Shield Hexagon */}
            <polygon
              points="230,84 252,96 252,120 230,132 208,120 208,96"
              fill="var(--svg-panel)"
              stroke="var(--svg-ink)"
              strokeWidth="1.8"
            />
            <polygon
              points="230,90 246,99 246,117 230,126 214,117 214,99"
              fill="var(--svg-blue)"
              className="anim-auth-gate-pulse"
            />
            <text x="230" y="111" textAnchor="middle" fill="#FFFFFF" fontSize="7.6" fontFamily="monospace" fontWeight="700">RBAC</text>
          </g>

          {/* Right: 3 Role-Scoped Destinations */}
          <g>
            <rect x="314" y="34" width="128" height="44" fill="var(--svg-panel)" stroke="var(--svg-ink)" strokeWidth="1.5" />
            <rect x="314" y="34" width="128" height="44" fill="var(--svg-blue-soft)" className="anim-auth-role-1" />
            <text x="326" y="53" fill="var(--svg-text)" fontSize="8.8" fontFamily="monospace" fontWeight="700">STUDENT</text>
            <text x="326" y="67" fill="var(--svg-muted)" fontSize="7.6" fontFamily="monospace">/portal · Coding Lab</text>
            <circle cx="428" cy="56" r="4" fill="var(--svg-blue)" />

            <rect x="314" y="86" width="128" height="44" fill="var(--svg-panel)" stroke="var(--svg-ink)" strokeWidth="1.5" />
            <rect x="314" y="86" width="128" height="44" fill="var(--coral-bg)" className="anim-auth-role-2" />
            <text x="326" y="105" fill="var(--svg-text)" fontSize="8.8" fontFamily="monospace" fontWeight="700">TPO CELL</text>
            <text x="326" y="119" fill="var(--svg-muted)" fontSize="7.6" fontFamily="monospace">/tpo · Analytics</text>
            <circle cx="428" cy="108" r="4" fill="var(--svg-coral)" />

            <rect x="314" y="138" width="128" height="44" fill="var(--svg-panel)" stroke="var(--svg-ink)" strokeWidth="1.5" />
            <rect x="314" y="138" width="128" height="44" fill="rgba(16,185,129,0.16)" className="anim-auth-role-3" />
            <text x="326" y="157" fill="var(--svg-text)" fontSize="8.8" fontFamily="monospace" fontWeight="700">MENTOR</text>
            <text x="326" y="171" fill="var(--svg-muted)" fontSize="7.6" fontFamily="monospace">/mentor · Studio</text>
            <circle cx="428" cy="160" r="4" fill="var(--success-ink)" />
          </g>

          {/* Bottom Telemetry Bar */}
          <rect x="18" y="206" width="424" height="30" fill="var(--svg-panel)" stroke="var(--svg-ink)" strokeWidth="1.4" />
          <circle cx="34" cy="221" r="3.5" fill="var(--success-ink)" className="anim-blink" />
          <text x="46" y="224" fill="var(--svg-text)" fontSize="8.2" fontFamily="monospace" fontWeight="700">
            Firebase Auth · Auto Role-Routed Workspace
          </text>
          <rect x="348" y="212" width="84" height="18" fill="var(--svg-header-bar)" stroke="var(--svg-ink)" strokeWidth="1" />
          <text x="390" y="224" textAnchor="middle" fill="#FFFFFF" fontSize="7.8" fontFamily="monospace" fontWeight="700">ROLE SCOPED</text>
        </svg>
      ) : (
        /* ─── Password Recovery Dispatch Diagram (4.2s sequence) ─── */
        <svg
          viewBox="0 0 460 220"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-auto w-full"
        >
          <line x1="168" y1="92" x2="292" y2="92" stroke="var(--svg-stroke)" strokeWidth="1.6" strokeDasharray="5 4" />
          <line x1="168" y1="92" x2="292" y2="92" stroke="var(--svg-coral)" strokeWidth="2.6" className="anim-auth-wire-1" />

          {/* Left: Inbox Dispatch */}
          <rect x="28" y="42" width="140" height="100" fill="var(--svg-panel)" stroke="var(--svg-ink)" strokeWidth="1.5" />
          <rect x="28" y="42" width="140" height="22" fill="var(--svg-header-bar)" />
          <text x="98" y="56.5" textAnchor="middle" fill="#FFFFFF" fontSize="8.2" fontFamily="monospace" fontWeight="700">01 · RECOVERY EMAIL</text>
          <rect x="48" y="78" width="100" height="46" fill="var(--svg-panel-inner)" stroke="var(--svg-ink)" strokeWidth="1.2" />
          <path d="M48 78 L98 105 L148 78" stroke="var(--svg-coral)" strokeWidth="1.6" fill="none" />

          {/* Traveling Token */}
          <circle cx="230" cy="92" r="9" fill="var(--svg-blue)" stroke="var(--svg-ink)" strokeWidth="1.4" className="anim-auth-gate-pulse" />
          <circle cx="230" cy="92" r="3.5" fill="#FFFFFF" />

          {/* Right: New Password Lock */}
          <rect x="292" y="42" width="140" height="100" fill="var(--svg-panel)" stroke="var(--svg-ink)" strokeWidth="1.5" />
          <rect x="292" y="42" width="140" height="22" fill="var(--svg-blue)" stroke="var(--svg-ink)" strokeWidth="1.5" />
          <text x="362" y="56.5" textAnchor="middle" fill="#FFFFFF" fontSize="8.2" fontFamily="monospace" fontWeight="700">02 · SET NEW KEY</text>
          <rect x="332" y="84" width="60" height="36" fill="var(--svg-panel-inner)" stroke="var(--svg-ink)" strokeWidth="1.4" />
          <path d="M348 84 V75 A14 14 0 0 1 376 75 V84" stroke="var(--svg-coral)" strokeWidth="2.2" fill="none" />
          <circle cx="362" cy="102" r="4" fill="var(--success-ink)" />

          {/* Bottom Bar */}
          <rect x="28" y="170" width="404" height="28" fill="var(--svg-panel)" stroke="var(--svg-ink)" strokeWidth="1.4" />
          <text x="42" y="187.5" fill="var(--svg-text)" fontSize="8" fontFamily="monospace" fontWeight="700">
            One-time reset link sent to your verified inbox
          </text>
          <rect x="338" y="175" width="84" height="18" fill="var(--success-fill)" stroke="var(--success-ink)" strokeWidth="1" />
          <text x="380" y="187" textAnchor="middle" fill="#FFFFFF" fontSize="7.6" fontFamily="monospace" fontWeight="700">✔ DISPATCH</text>
        </svg>
      )}
    </div>
  )
}
