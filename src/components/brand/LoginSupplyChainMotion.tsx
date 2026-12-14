import React from "react";

interface LoginSupplyChainMotionProps {
  subtitle?: string;
}

/**
 * Full-bleed, theme-adaptive (White in Light Mode / Black in Dark Mode),
 * seamlessly looping 22s 5-Act Supply Chain story animation for /login:
 * - Act 1 (0–20%): 2D specialist at laptop placing a Purchase Order (typing, cursor click, PO card confirm).
 * - Act 2 (19–38%): Stylized Romania logistics map with animated dispatch route & hub pulses.
 * - Act 3 (37–53%): Top-down aerial highway focus with Trident freight truck cruising the corridor.
 * - Act 4 (52–73%): Side-view logistics corridor, detailed Trident truck, parcel release, bounce & optical scan.
 * - Act 5 (70–100%): Trident kinetic logo reveal with shimmer & calm hero hold.
 */
export function LoginSupplyChainMotion({
  subtitle = "SUPPLY CHAIN ERP",
}: LoginSupplyChainMotionProps) {
  return (
    <div className="trident-ad-stage relative w-full h-full min-h-[540px] flex flex-col items-center justify-center select-none overflow-hidden">
      {/* Subtle radial studio spotlight */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background: "radial-gradient(circle at 50% 48%, var(--ad-spotlight) 0%, transparent 68%)",
        }}
        aria-hidden="true"
      />

      {/* Subtle masked architectural dot texture */}
      <div
        className="trident-ad-dot-texture pointer-events-none absolute inset-0 z-0"
        aria-hidden="true"
      />

      {/* Subtle breathing ambient aura behind Act 5 logo */}
      <div
        className="trident-ad-aura pointer-events-none absolute w-[380px] h-[380px] rounded-full blur-3xl z-[1]"
        style={{
          background: "radial-gradient(circle, var(--ad-aura) 0%, transparent 72%)",
        }}
        aria-hidden="true"
      />

      {/* =======================================================
          ACT 1: EDITORIAL 2D OPERATOR DISPATCHING PO (0–19.5%)
          ======================================================= */}
      <svg
        className="trident-act-1 absolute inset-0 w-full h-full pointer-events-none z-[2]"
        viewBox="0 0 800 640"
        preserveAspectRatio="xMidYMid meet"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="tridentScreenGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--ad-accent-cyan)" stopOpacity="0.2" />
            <stop offset="100%" stopColor="var(--ad-accent-cyan)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="tridentWindowShaft" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--ad-accent-cyan)" stopOpacity="0.09" />
            <stop offset="100%" stopColor="transparent" />
          </linearGradient>
          <linearGradient id="tridentBlazerGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--ad-cab-top)" />
            <stop offset="100%" stopColor="var(--ad-cab-bottom)" />
          </linearGradient>
          <linearGradient id="act1SkinGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--ad-box-top)" />
            <stop offset="100%" stopColor="var(--ad-box-left)" />
          </linearGradient>
          <linearGradient id="act1AluminumGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--ad-box-left)" />
            <stop offset="100%" stopColor="var(--ad-box-right)" />
          </linearGradient>
          <linearGradient id="act1CardSheen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.14" />
            <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.02" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <filter id="act1CardShadow" x="-15%" y="-15%" width="130%" height="140%">
            <feDropShadow
              dx="0"
              dy="10"
              stdDeviation="9"
              floodColor="#020617"
              floodOpacity="0.16"
            />
          </filter>
          <filter id="act1ContactBlur" x="-10%" y="-60%" width="120%" height="220%">
            <feGaussianBlur stdDeviation="2.5" />
          </filter>
        </defs>

        {/* Subtle architectural window frame & daylight shaft */}
        <g opacity="0.32" stroke="var(--ad-skyline-stroke)" strokeWidth="1">
          <rect x="128" y="128" width="136" height="176" rx="2" />
          <line x1="196" y1="128" x2="196" y2="304" />
          <line x1="128" y1="216" x2="264" y2="216" />
        </g>
        <path d="M128 128 L264 128 L440 434 L196 434 Z" fill="url(#tridentWindowShaft)" />
        <ellipse cx="450" cy="310" rx="210" ry="125" fill="url(#tridentScreenGlow)" />

        {/* Architectural desk surface + subtle reflection */}
        <line
          x1="130"
          y1="434"
          x2="670"
          y2="434"
          stroke="var(--ad-trailer-border)"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.65"
        />
        <rect x="160" y="436" width="480" height="5" rx="2.5" fill="var(--ad-road-fill)" />

        {/* Minimalist ceramic coffee mug with gentle rising steam */}
        <g transform="translate(588, 405)">
          <rect
            x="0"
            y="5"
            width="20"
            height="24"
            rx="3"
            fill="var(--ad-trailer-bg)"
            stroke="var(--ad-trailer-border)"
            strokeWidth="1.5"
          />
          <path
            d="M20 10 C27 10 27 22 20 22"
            stroke="var(--ad-trailer-border)"
            strokeWidth="1.5"
            fill="none"
          />
          <path
            className="trident-act1-steam"
            d="M6 1 Q9 -5 6 -11 M13 0 Q16 -6 13 -12"
            stroke="var(--ad-skyline-stroke)"
            strokeWidth="1.2"
            strokeLinecap="round"
            fill="none"
          />
        </g>

        {/* Ergonomic Chair + Detailed 2D Procurement Director */}
        <g className="trident-act1-person">
          {/* Chair back with contour */}
          <path
            d="M196 318 C196 302 206 292 220 292 H228 C236 292 242 298 242 308 V433 H208 V318 Z"
            fill="var(--ad-skyline-fill)"
            stroke="var(--ad-skyline-stroke)"
            strokeWidth="1.5"
          />

          {/* Blazer Torso with structured shoulder, lapel & crisp contrast contour */}
          <path
            d="M228 433 L242 332 C246 308 264 294 290 294 H316 C338 294 352 308 360 336 L372 386 L342 433 Z"
            fill="url(#tridentBlazerGrad)"
            stroke="var(--ad-trailer-border)"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          {/* Crisp shirt collar & lapel lines */}
          <path
            d="M292 294 L308 326 L324 294 Z"
            fill="var(--ad-trailer-bg)"
            stroke="var(--ad-trailer-border)"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <path
            d="M284 296 L298 332 L308 326"
            stroke="var(--ad-accent-cyan)"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.7"
          />
          <path
            d="M332 296 L318 332 L308 326"
            stroke="var(--ad-accent-cyan)"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.7"
          />

          {/* Neck & Head in focused 3/4 profile */}
          <rect
            x="298"
            y="272"
            width="16"
            height="24"
            rx="7"
            fill="var(--ad-box-left)"
            stroke="var(--ad-trailer-border)"
            strokeWidth="1.2"
          />
          <circle
            cx="308"
            cy="248"
            r="24"
            fill="url(#act1SkinGrad)"
            stroke="var(--ad-trailer-border)"
            strokeWidth="1.35"
          />
          {/* Subtle top-left rim light on head */}
          <path
            d="M292 238 C296 230 306 226 316 228"
            stroke="#FFFFFF"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.35"
            fill="none"
          />
          {/* Expressive subtle eye & calm focused smile */}
          <circle cx="321" cy="247" r="1.9" fill="var(--ad-chassis)" />
          <path
            d="M317 258 Q322 260 326 257"
            stroke="var(--ad-trailer-border)"
            strokeWidth="1.25"
            strokeLinecap="round"
            fill="none"
          />
          {/* Sculpted modern hair silhouette */}
          <path
            d="M284 250 C282 230 294 218 313 220 C327 221 334 230 333 241 C324 235 312 234 299 238 C293 240 289 245 289 252 C286 252 284 251 284 250 Z"
            fill="var(--ad-chassis)"
            stroke="var(--ad-trailer-border)"
            strokeWidth="1"
          />

          {/* Articulated Forearm + Cuff + Hand reaching smoothly onto Laptop */}
          <g className="trident-act1-arm">
            <path
              d="M312 342 L354 398 L404 416 C409 418 411 424 408 428 C405 432 398 433 392 431 L336 413 L294 356 Z"
              fill="url(#tridentBlazerGrad)"
              stroke="var(--ad-trailer-border)"
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
            {/* Shirt cuff detail */}
            <path d="M394 413 L402 416 L397 431 L389 428 Z" fill="var(--ad-trailer-bg)" />
            {/* Hand */}
            <ellipse
              cx="410"
              cy="424"
              rx="8.5"
              ry="6"
              fill="url(#act1SkinGrad)"
              stroke="var(--ad-trailer-border)"
              strokeWidth="1.2"
            />
          </g>
        </g>

        {/* Precision-Contoured Laptop */}
        <g transform="translate(396, 342)">
          {/* Soft blurred contact shadow under laptop */}
          <ellipse
            cx="78"
            cy="92"
            rx="84"
            ry="4.5"
            fill="var(--ad-truck-shadow)"
            opacity="0.55"
            filter="url(#act1ContactBlur)"
          />
          {/* Brushed aluminum chassis base */}
          <path
            d="M4 82 H150 L158 90 H-4 Z"
            fill="url(#act1AluminumGrad)"
            stroke="var(--ad-trailer-border)"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          {/* Top metallic bevel highlight */}
          <line
            x1="6"
            y1="83.2"
            x2="148"
            y2="83.2"
            stroke="#FFFFFF"
            strokeWidth="0.9"
            opacity="0.5"
          />
          {/* Keyboard deck line */}
          <line
            x1="16"
            y1="85.5"
            x2="112"
            y2="85.5"
            stroke="var(--ad-trailer-border)"
            strokeWidth="1.1"
            opacity="0.45"
          />
          {/* Angled Lid */}
          <path
            d="M110 82 L142 6 C144 2 147 0 151 0 H158 L126 82 Z"
            fill="var(--ad-chassis)"
            stroke="var(--ad-trailer-border)"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          {/* Glowing screen edge */}
          <line x1="111" y1="79" x2="141" y2="7" stroke="var(--ad-accent-cyan)" strokeWidth="2.2" />
          {/* Tiny Trident dot on lid back */}
          <circle cx="141" cy="41" r="2.2" fill="#FF5A1F" />
        </g>

        {/* Crisp Floating ERP Order Dispatch Card */}
        <g className="trident-act1-order-card" filter="url(#act1CardShadow)">
          <rect
            x="404"
            y="162"
            width="214"
            height="134"
            rx="10"
            fill="var(--ad-trailer-bg)"
            stroke="var(--ad-trailer-border)"
            strokeWidth="1.35"
          />
          {/* Subtle glass reflection sheen */}
          <rect
            x="404"
            y="162"
            width="214"
            height="134"
            rx="10"
            fill="url(#act1CardSheen)"
            pointerEvents="none"
          />
          {/* Top accent header */}
          <path
            d="M404 172 C404 166.5 408.5 162 414 162 H608 C613.5 162 618 166.5 618 172 V186 H404 Z"
            fill="var(--ad-brand-bar)"
          />
          <circle cx="419" cy="174" r="2.8" fill="#FF5A1F" />
          <circle cx="429" cy="174" r="2.8" fill="var(--ad-accent-cyan)" />
          <text
            x="442"
            y="177.5"
            fill="#FFFFFF"
            fontSize="8.5"
            fontWeight="700"
            letterSpacing="0.08em"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            PO-2026 · DISPATCH
          </text>

          {/* Line items with clean alignment */}
          <text
            x="418"
            y="206"
            fill="var(--ad-trailer-border)"
            fontSize="9.5"
            fontWeight="700"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            SKU-4092 · 240 PCS
          </text>
          <text
            x="604"
            y="206"
            textAnchor="end"
            fill="var(--ad-accent-cyan)"
            fontSize="9.5"
            fontWeight="700"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            IAȘI → TM
          </text>

          {/* Progress / Stock bars + mini live telemetry sparkline */}
          <rect x="418" y="217" width="114" height="5" rx="2.5" fill="var(--ad-road-fill)" />
          <rect
            x="418"
            y="217"
            width="84"
            height="5"
            rx="2.5"
            fill="var(--ad-accent-cyan)"
            opacity="0.75"
          />
          <rect
            x="418"
            y="229"
            width="92"
            height="4.5"
            rx="2.2"
            fill="var(--ad-skyline-stroke)"
            opacity="0.35"
          />
          {/* Mini sparkline chart on card right */}
          <path
            d="M544 234 L554 228 L564 231 L576 221 L588 224 L602 214"
            stroke="#10B981"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <circle cx="602" cy="214" r="2.4" fill="#10B981" />

          {/* Orange Dispatch CTA */}
          <g className="trident-act1-cta-btn" style={{ transformOrigin: "552px 266px" }}>
            <rect x="500" y="252" width="104" height="28" rx="6" fill="#FF5A1F" />
            <text
              x="552"
              y="269.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="9.5"
              fontWeight="800"
              letterSpacing="0.09em"
              fontFamily="Inter, system-ui, sans-serif"
            >
              SEND ORDER
            </text>
          </g>

          {/* Confirmation ripple + check badge */}
          <circle
            className="trident-act1-click-ring"
            cx="552"
            cy="266"
            r="22"
            stroke="#10B981"
            strokeWidth="2"
            fill="none"
          />
          <g className="trident-act1-check-badge">
            <circle
              cx="608"
              cy="174"
              r="11.5"
              fill="#10B981"
              stroke="var(--ad-trailer-bg)"
              strokeWidth="2"
            />
            <path
              d="M603.5 174 L606.8 177.3 L613.5 170.5"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* Pointer cursor */}
          <g className="trident-act1-cursor">
            <path
              d="M552 266 L552 284 L557 279.5 L560.5 286.5 L563.5 285 L560 278 L566 278 Z"
              fill="var(--ad-chassis)"
              stroke="#FFFFFF"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          </g>
        </g>

        {/* Quiet editorial step caption */}
        <text
          x="400"
          y="518"
          textAnchor="middle"
          fill="var(--ad-skyline-stroke)"
          fontSize="10"
          fontWeight="600"
          letterSpacing="0.22em"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        >
          01 · ORDER DISPATCHED
        </text>
      </svg>

      {/* =======================================================
          ACT 2: EXACT ROMANIA CARTOGRAPHIC MAP (20–39%)
          ======================================================= */}
      <svg
        className="trident-act-2 absolute inset-0 w-full h-full pointer-events-none z-[2]"
        viewBox="0 0 800 640"
        preserveAspectRatio="xMidYMid meet"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="tridentRomaniaFill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--ad-map-fill-start)" />
            <stop offset="100%" stopColor="var(--ad-map-fill-end)" />
          </linearGradient>
          <pattern
            id="tridentMapHatch"
            width="8"
            height="8"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="8"
              stroke="var(--ad-trailer-border)"
              strokeWidth="0.6"
              opacity="0.09"
            />
          </pattern>
          <filter id="romaniaElevation" x="-10%" y="-10%" width="120%" height="130%">
            <feDropShadow
              dx="0"
              dy="12"
              stdDeviation="10"
              floodColor="#020617"
              floodOpacity="0.16"
            />
          </filter>
        </defs>

        <g className="trident-act2-camera" style={{ transformOrigin: "400px 320px" }}>
          {/* Minimalist Cartographic Compass Rose (top-left) */}
          <g transform="translate(152, 178)" opacity="0.55">
            <circle
              cx="0"
              cy="0"
              r="18"
              stroke="var(--ad-skyline-stroke)"
              strokeWidth="1"
              strokeDasharray="2 3"
            />
            <path d="M0 -14 L3.5 -2 L0 -4.5 L-3.5 -2 Z" fill="#FF5A1F" />
            <path d="M0 14 L3.5 2 L0 4.5 L-3.5 2 Z" fill="var(--ad-skyline-stroke)" />
            <line
              x1="-12"
              y1="0"
              x2="12"
              y2="0"
              stroke="var(--ad-skyline-stroke)"
              strokeWidth="0.9"
            />
            <text
              x="0"
              y="-22"
              textAnchor="middle"
              fill="var(--ad-trailer-border)"
              fontSize="8"
              fontWeight="700"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            >
              N
            </text>
          </g>

          {/* Subtle Black Sea coastal waves east of Dobrogea */}
          <g stroke="var(--ad-accent-cyan)" strokeWidth="1.1" strokeLinecap="round" opacity="0.38">
            <path d="M622 366 Q632 362 642 366 Q652 370 662 366" />
            <path d="M612 388 Q622 384 632 388 Q642 392 652 388" />
            <path d="M592 412 Q602 408 612 412 Q622 416 632 412" />
          </g>

          {/* Subtle neighboring international border lines (matching reference cartography) */}
          <g stroke="var(--ad-skyline-stroke)" strokeWidth="1" opacity="0.28">
            <path d="M80 178 L236 164 L256 120" />
            <path d="M236 164 L276 196" />
            <path d="M80 326 L160 295" />
            <path d="M292 442 L292 520" />
            <path d="M556 444 L610 518" />
            <path d="M602 356 L690 264" />
            <path d="M468 152 L580 128" />
          </g>

          {/* 1:1 Exact Faceted Cartographic Outline of Romania (elevated studio relief) */}
          <path
            d="M160 295
               L198 250
               L236 198
               L276 168
               L330 168
               L384 190
               L438 152
               L468 152
               L502 206
               L526 266
               L536 336
               L602 356
               L590 384
               L556 408
               L556 444
               L494 420
               L430 438
               L360 444
               L292 442
               L268 396
               L218 376
               L180 338
               Z"
            fill="url(#tridentRomaniaFill)"
            stroke="var(--ad-trailer-border)"
            strokeWidth="2.1"
            strokeLinejoin="round"
            filter="url(#romaniaElevation)"
          />
          {/* Subtle diagonal cartographic texture overlay */}
          <path
            d="M160 295 L198 250 L236 198 L276 168 L330 168 L384 190 L438 152 L468 152 L502 206 L526 266 L536 336 L602 356 L590 384 L556 408 L556 444 L494 420 L430 438 L360 444 L292 442 L268 396 L218 376 L180 338 Z"
            fill="url(#tridentMapHatch)"
          />
          {/* Subtle Carpathian Arc Topographic Relief Lines */}
          <g
            stroke="var(--ad-trailer-border)"
            strokeWidth="1"
            strokeLinecap="round"
            strokeDasharray="3 5"
            opacity="0.22"
            fill="none"
          >
            <path d="M372 206 Q418 252 434 318 Q402 362 328 368 Q284 366 264 344" />
            <path d="M358 224 Q398 262 412 314 Q388 346 332 352" opacity="0.65" />
          </g>

          {/* Clean ROMANIA cartographic label */}
          <text
            x="408"
            y="344"
            textAnchor="middle"
            fill="var(--ad-trailer-border)"
            fontSize="13.5"
            fontWeight="700"
            letterSpacing="0.24em"
            fontFamily="Inter, system-ui, sans-serif"
            opacity="0.42"
          >
            ROMANIA
          </text>

          {/* Animated Supply Chain Corridor Route: Iasi -> Bucuresti -> Cluj-Napoca -> Timisoara */}
          <path
            className="trident-act2-route"
            d="M502 206 Q486 306 448 394 Q388 332 326 254 Q254 274 202 318"
            stroke="#FF5A1F"
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
          />

          {/* Logistics Hub Pins */}
          {[
            {
              cx: 502,
              cy: 206,
              label: "IAȘI",
              align: "start" as const,
              dx: 12,
              dy: 4,
              pulse: true,
            },
            {
              cx: 448,
              cy: 394,
              label: "BUCUREȘTI",
              align: "middle" as const,
              dx: 0,
              dy: 20,
              pulse: true,
            },
            {
              cx: 326,
              cy: 254,
              label: "CLUJ-NAPOCA",
              align: "middle" as const,
              dx: 0,
              dy: -14,
              pulse: false,
            },
            {
              cx: 202,
              cy: 318,
              label: "TIMIȘOARA",
              align: "end" as const,
              dx: -12,
              dy: 4,
              pulse: true,
            },
            {
              cx: 572,
              cy: 382,
              label: "CONSTANȚA",
              align: "start" as const,
              dx: 12,
              dy: 4,
              pulse: false,
            },
          ].map((hub) => (
            <g key={hub.label}>
              {hub.pulse && (
                <circle
                  className="trident-act2-hub-pulse"
                  cx={hub.cx}
                  cy={hub.cy}
                  r="11"
                  stroke="var(--ad-accent-cyan)"
                  strokeWidth="1.4"
                  opacity="0.6"
                  style={{ transformOrigin: `${hub.cx}px ${hub.cy}px` }}
                />
              )}
              <circle
                cx={hub.cx}
                cy={hub.cy}
                r="5"
                fill="var(--ad-trailer-border)"
                stroke="var(--ad-trailer-bg)"
                strokeWidth="2"
              />
              <circle cx={hub.cx} cy={hub.cy} r="2.2" fill="#FF5A1F" />
              <text
                x={hub.cx + hub.dx}
                y={hub.cy + hub.dy}
                textAnchor={hub.align}
                fill="var(--ad-trailer-border)"
                fontSize="9.5"
                fontWeight="700"
                letterSpacing="0.08em"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                opacity="0.85"
              >
                {hub.label}
              </text>
            </g>
          ))}
        </g>

        <text
          x="400"
          y="518"
          textAnchor="middle"
          fill="var(--ad-skyline-stroke)"
          fontSize="10"
          fontWeight="600"
          letterSpacing="0.22em"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        >
          02 · NATIONAL ROUTING
        </text>
      </svg>

      {/* =======================================================
          ACT 3: TOP-DOWN AERIAL HIGHWAY FOCUS (37–53%)
          ======================================================= */}
      <svg
        className="trident-act-3 absolute inset-0 w-full h-full pointer-events-none z-[2]"
        viewBox="0 0 800 640"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="tridentTopBeam" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="var(--ad-beam-start)" />
            <stop offset="100%" stopColor="var(--ad-beam-end)" />
          </linearGradient>
          <radialGradient id="tridentLampPool" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--ad-accent-cyan)" stopOpacity="0.16" />
            <stop offset="100%" stopColor="var(--ad-accent-cyan)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="aerialAsphaltGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--ad-road-line)" stopOpacity="0.14" />
            <stop offset="15%" stopColor="var(--ad-road-fill)" stopOpacity="1" />
            <stop offset="50%" stopColor="var(--ad-road-line)" stopOpacity="0.1" />
            <stop offset="85%" stopColor="var(--ad-road-fill)" stopOpacity="1" />
            <stop offset="100%" stopColor="var(--ad-road-line)" stopOpacity="0.14" />
          </linearGradient>
        </defs>

        {/* Subtle topographic landscape bands & highway exit curve above & below highway */}
        <g className="trident-act3-terrain" opacity="0.48">
          <path
            d="M520 236 Q580 212 630 146"
            stroke="var(--ad-road-line)"
            strokeWidth="18"
            strokeLinecap="round"
            opacity="0.16"
          />
          <path
            d="M520 236 Q580 212 630 146"
            stroke="var(--ad-road-dash)"
            strokeWidth="1.2"
            strokeDasharray="8 8"
            opacity="0.45"
          />
          {[80, 220, 380, 540, 700, 860].map((tx) => (
            <g key={`top-${tx}`}>
              <circle
                cx={tx}
                cy="168"
                r="19"
                fill="var(--ad-skyline-fill)"
                stroke="var(--ad-skyline-stroke)"
                strokeWidth="0.9"
              />
              <circle cx={tx - 6} cy="164" r="9" fill="var(--ad-skyline-stroke)" opacity="0.15" />
              <circle
                cx={tx + 46}
                cy="194"
                r="12"
                fill="var(--ad-skyline-fill)"
                stroke="var(--ad-skyline-stroke)"
                strokeWidth="0.7"
              />
              <circle
                cx={tx + 24}
                cy="472"
                r="17"
                fill="var(--ad-skyline-fill)"
                stroke="var(--ad-skyline-stroke)"
                strokeWidth="0.9"
              />
              <rect
                x={tx - 28}
                y="486"
                width="42"
                height="24"
                rx="2.5"
                fill="var(--ad-skyline-fill)"
                stroke="var(--ad-skyline-stroke)"
                strokeWidth="0.8"
              />
              <line
                x1={tx - 20}
                y1="494"
                x2={tx + 6}
                y2="494"
                stroke="var(--ad-window)"
                strokeWidth="2"
              />
            </g>
          ))}
        </g>

        {/* Aerial 2-Lane Highway Corridor */}
        <g>
          {/* Shoulder & asphalt with depth gradient */}
          <rect x="0" y="236" width="800" height="168" fill="url(#aerialAsphaltGrad)" />
          {/* Guardrails with subtle metallic highlight */}
          <line x1="0" y1="236" x2="800" y2="236" stroke="var(--ad-road-line)" strokeWidth="2.2" />
          <line
            x1="0"
            y1="238.5"
            x2="800"
            y2="238.5"
            stroke="#FFFFFF"
            strokeWidth="0.75"
            opacity="0.25"
          />
          <line x1="0" y1="404" x2="800" y2="404" stroke="var(--ad-road-line)" strokeWidth="2.2" />
          <line
            x1="0"
            y1="401.5"
            x2="800"
            y2="401.5"
            stroke="#FFFFFF"
            strokeWidth="0.75"
            opacity="0.25"
          />
          {/* Center median double line */}
          <line
            x1="0"
            y1="318"
            x2="800"
            y2="318"
            stroke="var(--ad-road-line)"
            strokeWidth="1.2"
            opacity="0.65"
          />
          <line
            x1="0"
            y1="322"
            x2="800"
            y2="322"
            stroke="var(--ad-road-line)"
            strokeWidth="1.2"
            opacity="0.65"
          />
          {/* Fast-streaming lane dashes */}
          <line
            className="trident-ad-road-dashes"
            x1="0"
            y1="278"
            x2="800"
            y2="278"
            stroke="var(--ad-road-dash)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <line
            className="trident-ad-road-dashes"
            x1="0"
            y1="362"
            x2="800"
            y2="362"
            stroke="var(--ad-road-dash)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Directional lane chevrons */}
          {[140, 420, 680].map((cx) => (
            <path
              key={`chev-${cx}`}
              d={`M${cx} 376 L${cx + 8} 382 L${cx} 388`}
              stroke="var(--ad-road-dash)"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.4"
            />
          ))}
          {/* Roadside streetlamp light pools along shoulders */}
          {[120, 340, 560, 740].map((lx) => (
            <g key={`lamp-${lx}`}>
              <circle cx={lx} cy="242" r="24" fill="url(#tridentLampPool)" />
              <circle cx={lx} cy="236" r="2.2" fill="var(--ad-accent-cyan)" opacity="0.65" />
              <circle cx={lx + 80} cy="398" r="24" fill="url(#tridentLampPool)" />
              <circle cx={lx + 80} cy="404" r="2.2" fill="var(--ad-accent-cyan)" opacity="0.65" />
            </g>
          ))}
        </g>

        {/* Subtle oncoming vehicle on upper lane for realistic highway scale */}
        <g className="trident-act3-oncoming-car" opacity="0.72">
          <rect
            x="640"
            y="250"
            width="46"
            height="20"
            rx="6"
            fill="var(--ad-skyline-stroke)"
            stroke="var(--ad-trailer-border)"
            strokeWidth="1"
          />
          <rect
            x="652"
            y="253"
            width="16"
            height="14"
            rx="3"
            fill="var(--ad-windshield)"
            opacity="0.7"
          />
          <circle cx="641" cy="254" r="1.8" fill="#FDE68A" />
          <circle cx="641" cy="266" r="1.8" fill="#FDE68A" />
        </g>

        {/* Top-Down Aerial Trident Freight Truck Rig */}
        <g className="trident-act3-truck-top">
          {/* Soft offset aerial drop shadow */}
          <rect
            x="216"
            y="346"
            width="236"
            height="44"
            rx="7"
            fill="var(--ad-truck-shadow)"
            opacity="0.55"
          />

          {/* Forward twin volumetric headlight cones */}
          <path d="M448 345 L560 326 V356 L448 353 Z" fill="url(#tridentTopBeam)" />
          <path d="M448 369 L560 366 V396 L448 377 Z" fill="url(#tridentTopBeam)" />

          {/* Trailer roof */}
          <rect
            x="212"
            y="338"
            width="174"
            height="46"
            rx="4"
            fill="var(--ad-trailer-bg)"
            stroke="var(--ad-trailer-border)"
            strokeWidth="2"
          />
          {/* Roof ribs */}
          <line
            x1="246"
            y1="339"
            x2="246"
            y2="383"
            stroke="var(--ad-trailer-rib)"
            strokeWidth="1"
          />
          <line
            x1="352"
            y1="339"
            x2="352"
            y2="383"
            stroke="var(--ad-trailer-rib)"
            strokeWidth="1"
          />
          {/* Orange roof racing stripes */}
          <rect x="214" y="342" width="170" height="2.4" fill="#FF5A1F" />
          <rect x="214" y="377.6" width="170" height="2.4" fill="#FF5A1F" />

          {/* Top-down Trident emblem on trailer roof */}
          <g transform="translate(314, 349) rotate(90) scale(0.11)">
            <path
              d="M110 10 L138 76.7 L120 66 V248 H100 V66 L82 76.7 L110 10 Z"
              fill="var(--ad-trailer-logo)"
            />
            <path
              d="M88 214 L34 182 V60 L54 80 V171 L88 191 V214 Z"
              fill="var(--ad-trailer-logo)"
            />
            <path
              d="M132 214 L186 182 V60 L166 80 V171 L132 191 V214 Z"
              fill="var(--ad-trailer-logo)"
            />
          </g>

          {/* Coupling bridge */}
          <rect x="386" y="352" width="12" height="18" fill="var(--ad-chassis)" />

          {/* Rear red taillight glow dots on aerial trailer */}
          <circle cx="211" cy="344" r="2.2" fill="#EF4444" opacity="0.85" />
          <circle cx="211" cy="378" r="2.2" fill="#EF4444" opacity="0.85" />

          {/* Top-down Tractor Cab */}
          <rect
            x="396"
            y="341"
            width="52"
            height="40"
            rx="6"
            fill="var(--ad-cab-top)"
            stroke="var(--ad-cab-border)"
            strokeWidth="1.5"
          />
          {/* Cab sunroof / wind deflector */}
          <rect
            x="404"
            y="347"
            width="16"
            height="28"
            rx="3"
            fill="var(--ad-accent-cyan)"
            opacity="0.7"
          />
          {/* Top-down windshield curve */}
          <path
            d="M430 344 C438 345 441 352 441 361 C441 370 438 377 430 378 Z"
            fill="var(--ad-windshield)"
          />
          {/* Side mirrors */}
          <rect x="434" y="335" width="4" height="6" rx="1" fill="var(--ad-chrome)" />
          <rect x="434" y="381" width="4" height="6" rx="1" fill="var(--ad-chrome)" />
        </g>

        {/* Overhead highway gantry bridge + A1 sign sweeping past */}
        <g className="trident-act3-overpass" opacity="0.52">
          <rect x="640" y="220" width="22" height="200" fill="var(--ad-chassis)" opacity="0.55" />
          <line
            x1="651"
            y1="220"
            x2="651"
            y2="420"
            stroke="var(--ad-accent-cyan)"
            strokeWidth="1.2"
            strokeDasharray="6 6"
          />
          <rect
            x="636"
            y="346"
            width="30"
            height="44"
            rx="2.5"
            fill="#0A4D96"
            stroke="#FFFFFF"
            strokeWidth="1"
          />
          <text
            x="651"
            y="372"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="9"
            fontWeight="800"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            A1
          </text>
        </g>

        <text
          x="400"
          y="518"
          textAnchor="middle"
          fill="var(--ad-skyline-stroke)"
          fontSize="10"
          fontWeight="600"
          letterSpacing="0.22em"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        >
          03 · IN TRANSIT
        </text>
      </svg>

      {/* =======================================================
          ACT 4: SIDE-VIEW HIGHWAY, PORT & TRIDENT TRUCK (52–73%)
          ======================================================= */}
      <svg
        className="trident-ad-highway absolute inset-0 w-full h-full pointer-events-none z-[2]"
        viewBox="0 0 800 640"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="tridentHeadlightBeam" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="var(--ad-beam-start)" />
            <stop offset="100%" stopColor="var(--ad-beam-end)" />
          </linearGradient>
          <linearGradient id="tridentHorizonGlow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="transparent" />
            <stop offset="100%" stopColor="var(--ad-horizon)" />
          </linearGradient>
          <linearGradient id="tridentCabGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--ad-cab-top)" />
            <stop offset="100%" stopColor="var(--ad-cab-bottom)" />
          </linearGradient>
          <linearGradient id="tridentRoadFade" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="transparent" />
            <stop offset="14%" stopColor="var(--ad-road-line)" />
            <stop offset="86%" stopColor="var(--ad-road-line)" />
            <stop offset="100%" stopColor="transparent" />
          </linearGradient>
          <linearGradient id="tridentScanSweep" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="transparent" />
            <stop offset="50%" stopColor="var(--ad-accent-cyan)" stopOpacity="0.45" />
            <stop offset="100%" stopColor="transparent" />
          </linearGradient>
          <radialGradient id="tridentBrakeHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#EF4444" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="trailerMetalGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--ad-trailer-bg)" />
            <stop offset="78%" stopColor="var(--ad-trailer-bg)" />
            <stop offset="100%" stopColor="var(--ad-box-left)" />
          </linearGradient>
          <filter id="truckGroundBlur" x="-5%" y="-80%" width="110%" height="260%">
            <feGaussianBlur stdDeviation="2.6" />
          </filter>
        </defs>

        <rect x="0" y="276" width="800" height="70" fill="url(#tridentHorizonGlow)" />

        {/* Subtle slow-drifting high-altitude clouds */}
        <g className="trident-ad-skyline" opacity="0.22">
          <path
            d="M120 176 H196 C196 168 188 164 180 166 C176 156 160 156 156 165 C148 162 136 166 136 174 Z"
            fill="var(--ad-skyline-stroke)"
          />
          <path
            d="M560 158 H648 C648 150 638 146 630 148 C624 138 608 138 602 148 C592 145 578 149 578 156 Z"
            fill="var(--ad-skyline-stroke)"
          />
        </g>

        <g opacity="0.35">
          <path
            className="trident-ad-route-arc"
            d="M 80 245 Q 290 135 510 218"
            stroke="var(--ad-accent-cyan)"
            strokeWidth="1"
            strokeDasharray="4 6"
            fill="none"
          />
          <path
            className="trident-ad-route-arc-2"
            d="M 280 232 Q 520 120 740 228"
            stroke="var(--ad-skyline-stroke)"
            strokeWidth="1"
            strokeDasharray="3 7"
            fill="none"
          />
          <circle cx="80" cy="245" r="2" fill="var(--ad-accent-cyan)" />
          <circle cx="510" cy="218" r="2" fill="var(--ad-accent-cyan)" />
          <circle cx="740" cy="228" r="1.8" fill="var(--ad-skyline-stroke)" />
        </g>

        <g className="trident-ad-skyline">
          <rect x="34" y="308" width="98" height="38" rx="1" fill="var(--ad-skyline-fill)" />
          <path d="M34 308 L83 292 L132 308 Z" fill="var(--ad-skyline-fill)" />
          <rect x="48" y="318" width="12" height="7" rx="1" fill="var(--ad-window)" />
          <rect x="66" y="318" width="12" height="7" rx="1" fill="var(--ad-window)" />
          <rect x="84" y="318" width="12" height="7" rx="1" fill="var(--ad-window)" />

          <path
            d="M206 346 V266 L272 246 M206 282 L254 282 M224 346 V272 M206 312 L224 294"
            stroke="var(--ad-skyline-stroke)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <circle className="trident-ad-beacon" cx="206" cy="264" r="2.2" fill="#EF4444" />
          <line
            x1="256"
            y1="251"
            x2="256"
            y2="292"
            stroke="var(--ad-skyline-stroke)"
            strokeWidth="1"
            strokeDasharray="2 2"
          />
          <rect
            x="249"
            y="292"
            width="14"
            height="6"
            rx="1"
            fill="var(--ad-skyline-stroke)"
            opacity="0.6"
          />

          <g opacity="0.55">
            <path
              d="M436 346 L444 334 H536 L542 346 Z"
              fill="var(--ad-skyline-fill)"
              stroke="var(--ad-skyline-stroke)"
              strokeWidth="0.9"
            />
            <rect
              x="454"
              y="324"
              width="22"
              height="10"
              rx="0.8"
              fill="var(--ad-skyline-stroke)"
              opacity="0.28"
            />
            <rect
              x="478"
              y="320"
              width="24"
              height="14"
              rx="0.8"
              fill="var(--ad-skyline-fill)"
              stroke="var(--ad-skyline-stroke)"
              strokeWidth="0.7"
            />
            <rect x="504" y="325" width="16" height="9" rx="0.8" fill="var(--ad-window)" />
            <rect
              x="522"
              y="314"
              width="10"
              height="20"
              rx="0.8"
              fill="var(--ad-skyline-fill)"
              stroke="var(--ad-skyline-stroke)"
              strokeWidth="0.8"
            />
          </g>

          <rect x="316" y="326" width="44" height="20" rx="1" fill="var(--ad-skyline-fill)" />
          <rect x="364" y="314" width="52" height="32" rx="1" fill="var(--ad-skyline-fill)" />
          <rect
            x="370"
            y="302"
            width="38"
            height="12"
            rx="1"
            fill="var(--ad-skyline-stroke)"
            opacity="0.22"
          />

          <path
            d="M554 346 V260 L626 240 M554 276 L608 276 M572 346 V266 M554 308 L572 290"
            stroke="var(--ad-skyline-stroke)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <circle className="trident-ad-beacon-2" cx="554" cy="258" r="2.2" fill="#EF4444" />
          <line
            x1="606"
            y1="246"
            x2="606"
            y2="284"
            stroke="var(--ad-skyline-stroke)"
            strokeWidth="1"
            strokeDasharray="2 2"
          />

          <rect x="668" y="302" width="112" height="44" rx="1" fill="var(--ad-skyline-fill)" />
          <rect x="684" y="314" width="16" height="9" rx="1" fill="var(--ad-window)" />
          <rect x="708" y="314" width="16" height="9" rx="1" fill="var(--ad-window)" />
          <rect x="732" y="314" width="16" height="9" rx="1" fill="var(--ad-window)" />
        </g>

        <g className="trident-ad-pylons" opacity="0.55">
          {[110, 290, 470, 650, 830].map((px) => (
            <g key={px}>
              <path
                d={`M${px} 346 V314 L${px + 9} 310`}
                stroke="var(--ad-skyline-stroke)"
                strokeWidth="1.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx={px + 9} cy="311" r="1.8" fill="var(--ad-accent-cyan)" />
              <path
                d={`M${px + 9} 313 L${px - 2} 346 H${px + 20} Z`}
                fill="var(--ad-accent-cyan)"
                opacity="0.06"
              />
            </g>
          ))}
        </g>

        <line
          className="trident-ad-wind-1"
          x1="40"
          y1="206"
          x2="760"
          y2="206"
          stroke="var(--ad-wind-1)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <line
          className="trident-ad-wind-2"
          x1="90"
          y1="242"
          x2="710"
          y2="242"
          stroke="var(--ad-wind-2)"
          strokeWidth="1.15"
          strokeLinecap="round"
        />
        <line
          className="trident-ad-wind-3"
          x1="20"
          y1="312"
          x2="780"
          y2="312"
          stroke="var(--ad-wind-3)"
          strokeWidth="1.3"
          strokeLinecap="round"
        />

        <g>
          <rect x="0" y="346" width="800" height="24" fill="var(--ad-road-fill)" />
          <line
            x1="0"
            y1="346"
            x2="800"
            y2="346"
            stroke="url(#tridentRoadFade)"
            strokeWidth="1.5"
          />
          <line
            className="trident-ad-road-dashes"
            x1="0"
            y1="358"
            x2="800"
            y2="358"
            stroke="var(--ad-road-dash)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <line
            x1="0"
            y1="370"
            x2="800"
            y2="370"
            stroke="var(--ad-road-bottom)"
            strokeWidth="1.1"
          />
        </g>

        {/* Detailed Side-View Freight Truck Rig */}
        <g className="trident-ad-truck-rig">
          <g className="trident-ad-truck-suspension">
            <rect
              x="40"
              y="340.5"
              width="352"
              height="6.5"
              rx="3.25"
              fill="var(--ad-truck-shadow)"
              filter="url(#truckGroundBlur)"
            />
            <rect x="266" y="230" width="4" height="36" rx="1.5" fill="var(--ad-chrome)" />
            <path
              d="M266 232 L263 227"
              stroke="var(--ad-chrome)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle
              className="trident-ad-exhaust-1"
              cx="262"
              cy="224"
              r="3.8"
              fill="var(--ad-exhaust)"
            />
            <circle
              className="trident-ad-exhaust-2"
              cx="254"
              cy="216"
              r="5.2"
              fill="var(--ad-exhaust)"
            />

            <rect x="52" y="324" width="330" height="8" rx="2" fill="var(--ad-chassis)" />
            <rect x="44" y="327" width="10" height="4" rx="1" fill="var(--ad-chrome)" />
            <rect
              x="148"
              y="324"
              width="52"
              height="10"
              rx="2.5"
              fill="var(--ad-chrome)"
              opacity="0.7"
            />
            <circle cx="72" cy="328" r="1.5" fill="#F59E0B" />
            <circle cx="140" cy="328" r="1.5" fill="#F59E0B" />
            <circle cx="218" cy="328" r="1.5" fill="#F59E0B" />

            <rect
              x="48"
              y="232"
              width="212"
              height="92"
              rx="4"
              fill="url(#trailerMetalGrad)"
              stroke="var(--ad-trailer-border)"
              strokeWidth="1.8"
            />
            {/* Top metallic specular rim on trailer */}
            <line
              x1="52"
              y1="234"
              x2="256"
              y2="234"
              stroke="#FFFFFF"
              strokeWidth="1.2"
              opacity="0.45"
            />
            <line
              x1="92"
              y1="234"
              x2="92"
              y2="296"
              stroke="var(--ad-trailer-rib)"
              strokeWidth="1"
            />
            <line
              x1="124"
              y1="234"
              x2="124"
              y2="296"
              stroke="var(--ad-trailer-rib)"
              strokeWidth="1"
            />
            <line
              x1="198"
              y1="234"
              x2="198"
              y2="296"
              stroke="var(--ad-trailer-rib)"
              strokeWidth="1"
            />
            <line
              x1="230"
              y1="234"
              x2="230"
              y2="296"
              stroke="var(--ad-trailer-rib)"
              strokeWidth="1"
            />

            <rect x="49.5" y="234" width="17" height="88" fill="var(--ad-chassis)" />
            <rect
              x="52"
              y="286"
              width="12"
              height="16"
              rx="1"
              fill="var(--ad-chrome)"
              opacity="0.28"
            />
            <rect
              x="52"
              y="304"
              width="12"
              height="15"
              rx="1"
              fill="var(--ad-chrome)"
              opacity="0.4"
            />
            <line
              className="trident-ad-trailer-door"
              x1="48"
              y1="234"
              x2="48"
              y2="322"
              stroke="var(--ad-door)"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <circle
              className="trident-ad-brake-light"
              cx="46"
              cy="318"
              r="14"
              fill="url(#tridentBrakeHalo)"
            />
            <rect
              className="trident-ad-brake-light"
              x="45.5"
              y="314"
              width="4"
              height="8"
              rx="1.5"
              fill="#EF4444"
            />

            <rect x="67" y="302" width="191" height="8" fill="var(--ad-brand-bar)" />
            <rect x="67" y="297" width="191" height="2.8" fill="#FF5A1F" />

            <g transform="translate(139, 239) scale(0.21)">
              <path
                d="M110 10 L138 76.7 L120 66 V248 H100 V66 L82 76.7 L110 10 Z"
                fill="var(--ad-trailer-logo)"
              />
              <path
                d="M88 214 L34 182 V60 L54 80 V171 L88 191 V214 Z"
                fill="var(--ad-trailer-logo)"
              />
              <path
                d="M132 214 L186 182 V60 L166 80 V171 L132 191 V214 Z"
                fill="var(--ad-trailer-logo)"
              />
            </g>

            <rect x="260" y="314" width="16" height="10" fill="var(--ad-chassis)" />
            <path
              d="M274 248 H336 C348 248 356 254 362 268 L378 286 C382 290 384 295 384 301 V324 H274 V248 Z"
              fill="url(#tridentCabGrad)"
              stroke="var(--ad-cab-border)"
              strokeWidth="1.5"
            />
            <path d="M274 248 L314 234 H334 L336 248 Z" fill="var(--ad-accent-cyan)" />
            {/* Cab roof clearance amber LEDs */}
            <circle cx="330" cy="249.5" r="1.4" fill="#F59E0B" />
            <circle cx="338" cy="249.5" r="1.4" fill="#F59E0B" />
            <path
              d="M324 256 H346 C351 256 355 259 358 265 L368 282 H324 V256 Z"
              fill="var(--ad-windshield)"
            />
            <path d="M332 256 L340 256 L331 282 L325 282 Z" fill="rgba(255, 255, 255, 0.38)" />
            <path
              d="M352 266 H359 V278 H355"
              stroke="var(--ad-chrome)"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <line
              x1="316"
              y1="256"
              x2="316"
              y2="322"
              stroke="rgba(0, 0, 0, 0.22)"
              strokeWidth="1"
            />
            <line
              x1="322"
              y1="291"
              x2="329"
              y2="291"
              stroke="var(--ad-chrome)"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <rect x="274" y="297" width="110" height="4" fill="#FF5A1F" />
            <rect x="379" y="308" width="5" height="8" rx="1.5" fill="#FF5A1F" />
            <path d="M384 307 L492 292 V334 L384 317 Z" fill="url(#tridentHeadlightBeam)" />
            <line
              x1="384"
              y1="303"
              x2="384"
              y2="320"
              stroke="var(--ad-accent-cyan)"
              strokeWidth="2"
            />
          </g>

          {[86, 118, 292, 356].map((cx) => (
            <g key={cx} style={{ transformOrigin: `${cx}px 333px` }} className="trident-ad-wheel">
              <circle
                cx={cx}
                cy="333"
                r="13.5"
                fill="var(--ad-chassis)"
                stroke="var(--ad-wheel-rim)"
                strokeWidth="1.4"
              />
              <circle
                cx={cx}
                cy="333"
                r="9.5"
                fill="none"
                stroke="var(--ad-chrome)"
                strokeWidth="0.7"
                opacity="0.45"
              />
              <circle cx={cx} cy="333" r="5" fill="var(--ad-wheel-hub)" />
              <line
                x1={cx}
                y1="322"
                x2={cx}
                y2="344"
                stroke="var(--ad-accent-cyan)"
                strokeWidth="1.25"
              />
              <line
                x1={cx - 11}
                y1="333"
                x2={cx + 11}
                y2="333"
                stroke="var(--ad-accent-cyan)"
                strokeWidth="1.25"
              />
              <circle cx={cx} cy="333" r="1.8" fill="var(--ad-chassis)" />
            </g>
          ))}
        </g>

        <g className="trident-ad-impact-spark" style={{ transformOrigin: "400px 346px" }}>
          <line
            x1="354"
            y1="344"
            x2="334"
            y2="333"
            stroke="#FF5A1F"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <line
            x1="360"
            y1="339"
            x2="346"
            y2="327"
            stroke="var(--ad-accent-cyan)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <line
            x1="446"
            y1="344"
            x2="466"
            y2="333"
            stroke="#FF5A1F"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <line
            x1="440"
            y1="339"
            x2="454"
            y2="327"
            stroke="var(--ad-accent-cyan)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </g>

        <text
          x="400"
          y="518"
          textAnchor="middle"
          fill="var(--ad-skyline-stroke)"
          fontSize="10"
          fontWeight="600"
          letterSpacing="0.22em"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        >
          04 · RECEIVED &amp; VERIFIED
        </text>
      </svg>

      {/* PARCEL DROP & SHADOW (ACT 4 -> ACT 5 BRIDGE, CLEAN PHYSICAL MOTION) */}
      <svg
        className="trident-ad-parcel-wrap absolute inset-0 w-full h-full pointer-events-none z-[3]"
        viewBox="0 0 800 640"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        aria-hidden="true"
      >
        <ellipse
          className="trident-ad-parcel-shadow"
          cx="400"
          cy="346"
          rx="42"
          ry="6.5"
          fill="var(--ad-parcel-shadow)"
        />

        <g className="trident-ad-falling-parcel">
          <path
            d="M356 266 L400 292 V362 L356 336 Z"
            fill="var(--ad-box-left)"
            stroke="var(--ad-box-stroke)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M444 266 L400 292 V362 L444 336 Z"
            fill="var(--ad-box-right)"
            stroke="var(--ad-box-stroke)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M400 240 L444 266 L400 292 L356 266 Z"
            fill="var(--ad-box-top)"
            stroke="var(--ad-box-stroke)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <line
            x1="378"
            y1="279"
            x2="422"
            y2="253"
            stroke="var(--ad-box-stroke)"
            strokeWidth="1"
            opacity="0.22"
          />
          <path
            d="M378 253 L422 279 V298"
            stroke="#FF5A1F"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <path d="M420 307 L437 297 V313 L420 323 Z" fill="var(--ad-label-bg)" />
          <line
            x1="423"
            y1="311"
            x2="434"
            y2="305"
            stroke="var(--ad-box-stroke)"
            strokeWidth="1.1"
            opacity="0.6"
          />
          <line
            x1="423"
            y1="315"
            x2="431"
            y2="310"
            stroke="var(--ad-box-stroke)"
            strokeWidth="1.1"
            opacity="0.45"
          />
          <path
            d="M366 322 V314 M364 316 L366 314 L368 316 M372 325 V317 M370 319 L372 317 L374 319"
            stroke="var(--ad-box-stroke)"
            strokeWidth="1.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.38"
          />
        </g>
      </svg>

      {/* =======================================================
          ACT 5: TRIDENT KINETIC LOGO HERO REVEAL (70–100%)
          ======================================================= */}
      <div className="trident-ad-logo-stage relative z-[4] flex flex-col items-center justify-center">
        <svg
          width="206"
          viewBox="0 0 220 260"
          fill="none"
          className="overflow-visible text-[#002B5B] dark:text-white transition-colors duration-300"
          aria-hidden="true"
        >
          <defs>
            <filter id="tridentLogoDepth" x="-15%" y="-10%" width="130%" height="125%">
              <feDropShadow
                dx="0"
                dy="8"
                stdDeviation="6"
                floodColor="#020617"
                floodOpacity="0.16"
              />
            </filter>
          </defs>
          <circle
            className="trident-ad-ripple"
            cx="110"
            cy="92"
            r="46"
            stroke="var(--ad-accent-cyan)"
            strokeWidth="1.4"
            fill="none"
          />
          <circle
            className="trident-ad-ripple-2"
            cx="110"
            cy="92"
            r="46"
            stroke="currentColor"
            strokeWidth="1"
            fill="none"
          />

          <g className="trident-ad-wireframe">
            <path
              d="M110 66.5 L158 95 L110 123.5 L62 95 Z"
              fill="currentColor"
              fillOpacity="0.04"
              stroke="currentColor"
              strokeOpacity="0.48"
              strokeWidth="1.15"
              strokeDasharray="3 3"
              strokeLinejoin="round"
            />
            <path
              d="M86 80.75 L134 109.25 V123"
              stroke="rgba(255, 90, 31, 0.9)"
              strokeWidth="1.45"
              strokeDasharray="3.5 2.5"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M62 95 V171 L110 199.5 L158 171 V95"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.34"
              strokeWidth="1.1"
              strokeDasharray="3 3"
              strokeLinejoin="round"
            />
            <line
              x1="110"
              y1="123.5"
              x2="110"
              y2="199.5"
              stroke="currentColor"
              strokeOpacity="0.42"
              strokeWidth="1.15"
              strokeDasharray="3 3"
            />
            <path
              d="M110 66.5 V142.5 L62 171 M110 142.5 L158 171"
              stroke="currentColor"
              strokeOpacity="0.18"
              strokeWidth="0.9"
              strokeDasharray="1.5 3.5"
              fill="none"
            />
          </g>

          <g filter="url(#tridentLogoDepth)">
            <path
              className="trident-ad-arm-left"
              d="M88 214 L34 182 V60 L54 80 V171 L88 191 V214 Z"
              fill="currentColor"
            />
            <path
              className="trident-ad-arm-right"
              d="M132 214 L186 182 V60 L166 80 V171 L132 191 V214 Z"
              fill="currentColor"
            />
            <path
              className="trident-ad-arrow"
              d="M110 10 L138 76.7 L120 66 V248 H100 V66 L82 76.7 L110 10 Z"
              fill="currentColor"
            />
          </g>
        </svg>

        <div className="trident-ad-brand-text mt-6 text-center">
          <div className="trident-ad-wordmark text-[32px] font-extrabold text-[#002B5B] dark:text-white leading-none tracking-[0.1em] uppercase transition-colors duration-300">
            TRIDENT
          </div>
          {subtitle && (
            <div className="mt-2 text-[10px] font-medium text-slate-500 dark:text-zinc-400 tracking-[0.16em] uppercase transition-colors duration-300">
              {subtitle}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
