# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
_(none yet)_

## Open issues
- 2026-12-25 · Home first-screen render cannot run: owner Cloudflare browser unavailable (cloud_browser_held); the corrected draft (h1 "Timeblockplanner", linky hover fix) is kept as the last draft of / and waits for a render when the  — why: render_draft and self_check_draft both refused with owner_browser_unavailable:cloud_browser_held on run day 2026-12-25; the design contract itself passed check_design cleanly. (from run_c8087c5b-77b-design)

## Lessons
- 2026-12-24 · Analytics tags load client-side via components/site/AnalyticsTags.tsx (useEffect, gated on NEXT_PUBLIC_BUILD_ENV=production, reads lib/site-config.json analyticsTags): curl of a served page never shows the script tag — v — why: QA reported Clarity missing on the live page; the injected tag is invisible to server-side fetches, so the absence in curl output is not a regression. (from run_a7359d61-ffa)
- 2026-12-24 · DayPlanner empty state shows NO export actions at all (no details/"More options" either): Save plan / Print-Save as PDF / Export .ics render only in the visible .planner-actions row once blocks exist (and the printable b — why: The checker counts controls inside a closed <details> as first-screen decisions; folding the disabled exports there still read as 7 decisions. Removing them keeps the empty state uncluttered without looking usable (run_bce4dd11 rule) and tool-sample still sees (from run_683b5096-1d7)
- 2026-12-24 · DayPlanner export actions (Save plan / Print-Save as PDF / Export .ics): render them in the visible .planner-actions row once the grid has blocks; only the empty state folds them (aria-disabled + opacity .45) behind the  — why: QA's tool-sample probe needs their labels present in the sample's output text — hiding them in a closed details in the success state failed tool-sample-regressed on run_55513646-b84. (from run_4b717b7e-9f8)
- 2026-12-24 · Production/preview D1 plans_tiers lacks product_monthly_id/product_annual_id though migration 0005 was recorded as applied — backend/api.mjs tierLimits must read tiers without those columns (PRAGMA-guarded fallback) inst — why: Production go-live was blocked: /api/pay/status returned 500 "no such column: product_monthly_id"; the additive ALTER batch is consent-gated and was never approved. (from run_55513646-b84)
- 2026-12-23 · DayPlanner tool-sample lines: QA's tool-sample probe reads the surface element (.capability[data-capability][data-operation]) OWN data-state — put data-state={frameState} on that wrapper div (keep ToolFrame's state prop  — why: qa_findings showed all three day-planner samples observed "working" although a sealed-build Playwright repro showed real success/error states — the probe never sees ToolFrame's data-state, so it returns false forever; invalid-range also failed because its erro (from run_82b85483-c87)
- 2026-12-23 · 全站唯一允许的细线是小时轨网格的行线（真实表格）；页眉页脚用 surface 色带分隔，区块之间用间距或色阶。 — why: 首页渲染被 design-tell:hairline 拦截 12 条细线。 (from run_bce4dd11-59f-design)
- 2026-12-23 · 工具空态下导出/保存按钮必须 aria-disabled="true" 并降对比（opacity .45、保持形状与颜色），网格出现第一个块后才启用。 — why: 首页渲染时 tool-states:empty-state 拦截：空态导出按钮像已有结果一样可用。 (from run_bce4dd11-59f-design)
