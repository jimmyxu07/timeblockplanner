// Copy as the plan wrote it, as paragraphs: a blank-line block per <p>, with
// the copy's markdown links ([Plan today's blocks](/)) rendered as real links.
// Shared by every page that sets body copy from the content prop.
import type { ReactNode } from "react";
import { inline } from "@/components/Layout";

export function prose(text: string): ReactNode {
  return text
    .split(/\n{2,}/)
    .filter((part) => part.trim())
    .map((part, index) => <p key={index}>{inline(part)}</p>);
}
