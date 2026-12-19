# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- Primary: Mangino (site owner) preparing for interviews, networking, and technical discussions; needs a private-feeling study/playback space to internalize answers.
- Secondary: occasional site visitors may reach the pages directly, but the surface is not promoted or indexed.

## Product Purpose
Antique is a personal journal/publication (essays, notes, links) for slow, careful writing. The new Playbook surface extends it as a personal interview/self-introduction study tool: a structured library of prompts and answers plus a practice simulator to rehearse concise, confident responses.

## Positioning
A quiet, personal interview playbook that lives inside the owner's existing journal site—more like a kept notebook than a career-coaching product.

## Operating Context
- Used on desktop/mobile browser when preparing for interviews or conversations.
- Content is maintained by the owner via a local CLI that writes to the repo's content/data store.
- Site is static Astro; no backend/auth.

## Capabilities and Constraints
- Must integrate with existing Astro site conventions (content collections/data patterns, layouts, global styles, nav/footer components).
- Playbook must NOT be indexed by search engines (noindex, excluded from sitemap/robots as appropriate).
- Playbook link appears in footer only (not top nav).
- Interactive simulator is client-side only.
- CLI must be runnable via project scripts (e.g. `pnpm playbook ...` / npm script equivalent) and avoid manual data-file editing.
- No secrets, no external services required.

## Brand Commitments
- Name: Antique. Tone: quiet, personal, considered.
- Existing visual identity: paper-like light/dark/christmas themes, Cormorant Garamond/Inter/JetBrains Mono, antler mark, restrained editorial aesthetic.

## Evidence on Hand
- Existing content collections: journal, notes, links (`src/content.config.ts`).
- Existing layouts/components/styles: `BaseLayout.astro`, `SiteHeader.astro`, `SiteFooter.astro`, `src/styles/global.css`.
- No real interview answers provided; seed entries will be realistic samples (mixed personal-script/curated) marked as samples.

## Product Principles
- Personal over performative: helps the owner internalize answers, not market a persona.
- Calm rehearsal: practice UI reduces pressure and distraction.
- Structured but human: key points anchor memory; full answers stay natural.
- Honest provenance: distinguish "My script" from "Curated" answers.
- Fits Antique: reuse the site's editorial system; no foreign product UI.

## Accessibility & Inclusion
- Keyboard-operable controls, visible focus, sufficient contrast in all themes, reduced-motion respect where motion is added.
