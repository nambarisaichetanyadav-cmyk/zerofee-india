---
name: "HackStation — Central Terminal"
version: "1.0"
style_prompt_short: "High-contrast nocturnal railway station aesthetic: obsidian black canvas, signal yellow accents, crisp white signage typography, vintage tri-panel perforated tickets, and calm kinetic departure-board motion."
style_prompt_full: "Obsidian black (#0A0A0A) central railway terminal interface with matte charcoal (#141414 / #161616) paper ticket surfaces, railway signal yellow (#FFD400) primary accents, and crisp white (#FFFFFF) display typography. Features Barlow Condensed bold editorial headlines, JetBrains Mono serial numbers (Nº. XXXXXX-0XX), scalloped perforated ticket edges, semicircular thumb punch cutouts, V-shaped tear notches, 2×2 ruled ledger grids, and rotated vertical yellow control stubs. Motion is disciplined and purposeful: one-shot kinetic headline reveal, subtle opacity-only signal lamp pulse, GPU-composited live departures ticker, split-flap stat count-up on mount, and thin playback progress bar on the featured spotlight reel. Zero glassmorphism, zero purple/neon gradients, zero distracting looping card animations."
colors:
  primary:
    - name: "Obsidian Canvas"
      hex: "#0A0A0A"
      role: "Global background, punch cutouts, deep contrast base"
    - name: "Railway Yellow"
      hex: "#FFD400"
      role: "Primary CTA, active tab, control stubs, platform numbers, signal trim"
    - name: "Signal White"
      hex: "#FFFFFF"
      role: "Headlines, ticket titles, primary numeric values"
  neutral:
    - name: "Matte Charcoal"
      hex: "#141414"
      role: "Elevated panels, sidebar filters, modals"
    - name: "Ticket Stock"
      hex: "#161616"
      role: "Tri-panel vintage horizontal ticket body"
    - name: "Control Stub Base"
      hex: "#101010"
      role: "Dark stub backdrop, media wells"
    - name: "Hairline Rule"
      hex: "#2A2A2A"
      role: "Default borders and ledger dividers"
    - name: "Muted Silver"
      hex: "#A3A3A3"
      role: "Secondary metadata, organizer copy, descriptions"
typography:
  display: "Barlow Condensed (600, 700, 800) — uppercase editorial signage"
  ui: "Space Grotesk (500, 600, 700) — ticket titles, buttons, interactive labels"
  body: "Inter (400, 500, 600, 700) — descriptions, paragraphs, forms"
  mono: "JetBrains Mono (500, 600) — serial numbers (Nº.), platform codes, timestamps"
motion:
  ticker: "38s linear infinite translate3d marquee (pauses on hover, disabled in reduced-motion)"
  hero_reveal: "520ms cubic-bezier(0.22, 1, 0.36, 1) staggered fade-up"
  counters: "650ms ease-out exponential count-up once on mount"
  spotlight_reel: "6s interval with linear yellow progress bar, pauses on hover"
  hover: "120ms ease border-color only (zero layout shift or heavy repaint)"
---
# HackStation Visual Style Specification

Generated using OpenMontage's `visual-style` system to keep the web app, future pages, and launch promo videos unified under one exact railway-station art direction.
