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
_(none yet)_

## Lessons
- 2026-12-24 · Production/preview D1 plans_tiers lacks product_monthly_id/product_annual_id though migration 0005 was recorded as applied — backend/api.mjs tierLimits must read tiers without those columns (PRAGMA-guarded fallback) inst — why: Production go-live was blocked: /api/pay/status returned 500 "no such column: product_monthly_id"; the additive ALTER batch is consent-gated and was never approved. (from run_55513646-b84)
- 2026-12-23 · DayPlanner tool-sample lines: QA's tool-sample probe reads the surface element (.capability[data-capability][data-operation]) OWN data-state — put data-state={frameState} on that wrapper div (keep ToolFrame's state prop  — why: qa_findings showed all three day-planner samples observed "working" although a sealed-build Playwright repro showed real success/error states — the probe never sees ToolFrame's data-state, so it returns false forever; invalid-range also failed because its erro (from run_82b85483-c87)
- 2026-12-23 · 全站唯一允许的细线是小时轨网格的行线（真实表格）；页眉页脚用 surface 色带分隔，区块之间用间距或色阶。 — why: 首页渲染被 design-tell:hairline 拦截 12 条细线。 (from run_bce4dd11-59f-design)
- 2026-12-23 · 工具空态下导出/保存按钮必须 aria-disabled="true" 并降对比（opacity .45、保持形状与颜色），网格出现第一个块后才启用。 — why: 首页渲染时 tool-states:empty-state 拦截：空态导出按钮像已有结果一样可用。 (from run_bce4dd11-59f-design)
