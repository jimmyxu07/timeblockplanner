// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.

/** Every string the site's code uses, in the primary language. */
const primary = {
  // The day planner tool.
  plannerToolLabel: "Day planner",
  plannerGridLabel: "Today's hour-by-hour plan grid",
  plannerEmptyTitle: "Your blocks land here, on today's hours.",
  plannerEmptyDrag: "Add a task on the right, or click and drag on the grid.",
  savePlan: "Save plan",
  printPdf: "Print / Save as PDF",
  exportIcs: "Export .ics",
  addTasksHint: "Write your tasks first — one per line.",
  plannerStartLabel: "Day starts at",
  plannerEndLabel: "Day ends at",
  plannerTasksLabel: "One task per line",
  plannerTasksPlaceholder: "9:00-10:30 Deep work\n14:00-15:00 Gym",
  plannerAddTasks: "Add tasks",
  skipToContent: "Skip to content",
  menuLabel: "Menu",
  faqTitle: "Frequently asked questions",
  rangeInvalid: "Day end must come after day start. Set the end hour later than the start, then press Add tasks again.",
  rangeMissing: "Set both the start and the end of your day.",
  savedStatus: "Plan saved in this browser",
  icsFail: "The .ics file could not be created. Try again.",
  pdfFail: "The PDF could not be created. Try again.",
  blockNew: "New block",
  blockDelete: "Delete block",
  blockRename: "Rename block",
  blockAria: "{title}, {range}. Enter renames the block, Delete removes it.",
  blockInputAria: "Block name",
  parseWarn:
    "{count} line could not be read as a task: “{line}”. Times must fit the day and end after they start.",
  parseWarnMany:
    "{count} lines could not be read as tasks. Times must fit the day and end after they start.",
  tasksAddedOne: "1 task added to today's plan.",
  tasksAddedMany: "{count} tasks added to today's plan.",
  tasksAlreadyOnPlan: "Nothing new was added — these tasks are already on today's plan.",
  saveFail: "This browser refused to save. Private windows may block saving.",
  moreOptions: "More options",

  // The contact form.
  contactNameLabel: "Your name",
  contactEmailLabel: "Your email",
  contactMessageLabel: "Your message",
  contactSend: "Send message",
  contactSending: "Sending…",
  contactSent: "Thanks — your message reached us. We read everything and reply within a few days.",
  contactError: "Something went wrong sending your message. Try again in a moment.",
  contactRateLimited: "A few messages arrived from here in a short time — try again a little later.",
  contactNetwork: "The message didn't leave your browser. Check your connection and try again.",

  // The pricing page.
  pricingMonthly: "Monthly",
  pricingYearly: "Annual",
  pricingBillingLabel: "Billing period",
  pricingRecommended: "Recommended",
  pricingComingSoon: "Paid plans are coming soon",
  pricingForever: "free forever",
  pricingPerMo: "/mo",
  pricingFirstMonth: "first month",
  pricingCtaPlus: "Start Plus",
  pricingCtaPro: "Start Pro",
  pricingCtaPlusAnnual: "Start Plus annual",
  pricingCtaProAnnual: "Start Pro annual",
  pricingIntroTerms: "Intro price for new customers, once.",
  pricingIntroTermsRest: "After the first month the plan renews at the regular monthly rate unless you cancel.",
  pricingPlusYearlyTerms: "Billed $40 yearly — save 17% compared to monthly.",
  pricingProMonthlyTerms: "Billed monthly. Cancel any time.",
  pricingProYearlyTerms: "Billed $80 yearly — save 17% compared to monthly.",
  pricingNoDifference: "No difference compared to monthly.",
  pricingPayMethods: "Pay by card, Apple Pay or Google Pay at checkout.",
  pricingCheckoutComplete: "Payment complete — your plan is active.",
  pricingCheckoutPending: "Your payment is still processing. Your plan activates once it clears.",
  pricingCheckoutSignin: "Sign-in isn't set up yet, so checkout can't start. Write to us and we'll sort your plan out.",
  pricingCheckoutNotConnected: "Checkout isn't connected yet — paid plans can't start right now.",
  pricingCheckoutError: "Checkout didn't complete and nothing was charged. You can try again.",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
