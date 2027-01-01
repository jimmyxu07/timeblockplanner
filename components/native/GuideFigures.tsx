// Code-drawn figures for the long guide sections: a diagram or a small table
// the eye can land on, built from the facts the section already states. No
// photographs.
import type { ReactNode } from "react";

export function MethodSteps() {
  const steps = [
    { n: "1", label: "List the day's tasks" },
    { n: "2", label: "Estimate each one" },
    { n: "3", label: "Place it on a block" },
    { n: "4", label: "Protect deep work" },
    { n: "5", label: "Move blocks when the day shifts" },
  ];
  return (
    <figure className="guide-figure">
      <figcaption>The five moves of time blocking</figcaption>
      <ol className="guide-steps">
        {steps.map((step) => (
          <li key={step.n}>
            <span className="guide-step-n">{step.n}</span>
            <span>{step.label}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

export function ExampleDay() {
  const rows = [
    ["7:00", "Email and admin"],
    ["8:00", "Deep work: the hard task"],
    ["10:00", "Meetings"],
    ["12:00", "Lunch"],
    ["13:00", "Deep work: second block"],
    ["15:00", "Overflow and follow-ups"],
  ];
  return (
    <figure className="guide-figure">
      <figcaption>One planned day, 7 a.m. to 7 p.m.</figcaption>
      <table className="guide-table">
        <thead>
          <tr>
            <th scope="col">Hour</th>
            <th scope="col">The job of that hour</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[0]}>
              <td>{row[0]}</td>
              <td>{row[1]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export function HourRangeCompare() {
  return (
    <figure className="guide-figure">
      <figcaption>The same day, two grids</figcaption>
      <div className="guide-compare">
        <div>
          <p className="guide-compare-label">Fixed 24-hour template</p>
          <ul className="guide-hours" aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => (
              <li key={i} className={i < 3 || i > 9 ? "guide-hour-dead" : ""}>
                {String(i * 2).padStart(2, "0")}
              </li>
            ))}
          </ul>
          <p className="guide-compare-note">Rows you will never write in.</p>
        </div>
        <div>
          <p className="guide-compare-label">7 a.m. to 7 p.m., set by you</p>
          <ul className="guide-hours" aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => (
              <li key={i}>{String(7 + i).padStart(2, "0")}</li>
            ))}
          </ul>
          <p className="guide-compare-note">Every row is an hour you work.</p>
        </div>
      </div>
    </figure>
  );
}

export function PrintPath() {
  const steps = ["Set the hour range", "Press Print", "Paper, or Save as PDF"];
  return (
    <figure className="guide-figure">
      <figcaption>One dialog, two destinations</figcaption>
      <ol className="guide-path">
        {steps.map((step, index) => (
          <li key={step}>
            {index > 0 ? <span className="guide-path-arrow" aria-hidden="true">→</span> : null}
            <span>{step}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

export function PaperOrScreen() {
  return (
    <figure className="guide-figure">
      <figcaption>The same plan, two places</figcaption>
      <div className="guide-compare">
        <div>
          <p className="guide-compare-label">On paper</p>
          <p>Deep-work mornings: print the finished day and keep it next to the keyboard.</p>
        </div>
        <div>
          <p className="guide-compare-label">On screen</p>
          <p>Meeting-heavy days: drag the blocks as the day shifts.</p>
        </div>
      </div>
    </figure>
  );
}

export function NamedHourCompare() {
  return (
    <figure className="guide-figure">
      <figcaption>The same hour, two owners</figcaption>
      <div className="guide-compare">
        <div>
          <p className="guide-compare-label">9:00–10:30, no name</p>
          <p>Email, chat, whatever asks loudest. The hour gets spent before anyone decides what it was for.</p>
        </div>
        <div>
          <p className="guide-compare-label">9:00–10:30, Draft the report</p>
          <p>Decided once, in advance, when your head was clear. The block is the commitment.</p>
        </div>
      </div>
    </figure>
  );
}

export function FourRulesTable() {
  const rows = [
    ["Plan before the day", "Ten quiet minutes in advance turns the schedule from a wish into a decision"],
    ["Batch the shallow work", "Email, messages and admin stay in the windows you chose"],
    ["Deep work in your best hours", "The drafting and the hard problem get your strongest hours; meetings and admin fill the rest"],
    ["Name breaks and the shutdown", "Pauses stay breaks instead of becoming browsing; the last block closes the day"],
  ];
  return (
    <figure className="guide-figure">
      <figcaption>The four rules, and what each protects</figcaption>
      <table className="guide-table guide-table--wide">
        <thead>
          <tr>
            <th scope="col">Rule</th>
            <th scope="col">What it protects</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[0]}>
              <td>{row[0]}</td>
              <td>{row[1]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export function AdjustMoves() {
  const rows = [
    ["Drag a block", "Move it to a new time"],
    ["Drag its edge", "Stretch it when a task needs more minutes"],
    ["Click it", "Relabel it when the work changes"],
  ];
  return (
    <figure className="guide-figure">
      <figcaption>Three gestures edit the day</figcaption>
      <table className="guide-table guide-table--wide">
        <thead>
          <tr>
            <th scope="col">Gesture</th>
            <th scope="col">What it does</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[0]}>
              <td>{row[0]}</td>
              <td>{row[1]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export function MondayPlan() {
  const rows = [
    ["9:00", "Deep work on the report"],
    ["10:30", "Break"],
    ["10:45", "Deep work: more report"],
    ["12:00", "Lunch"],
    ["13:00", "Meeting"],
    ["14:00", "Design review prep"],
    ["14:30", "Email"],
    ["15:30", "Admin"],
    ["16:30", "Shutdown"],
  ];
  return (
    <figure className="guide-figure">
      <figcaption>Monday, built in two minutes</figcaption>
      <table className="guide-table">
        <thead>
          <tr>
            <th scope="col">Hour</th>
            <th scope="col">The job of that hour</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[0]}>
              <td>{row[0]}</td>
              <td>{row[1]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export function TemplatePath() {
  const steps = ["Yesterday's plan", "Delete what is done", "Keep the shape", "Relabel the hours"];
  return (
    <figure className="guide-figure">
      <figcaption>Yesterday becomes tomorrow's template</figcaption>
      <ol className="guide-path">
        {steps.map((step, index) => (
          <li key={step}>
            {index > 0 ? <span className="guide-path-arrow" aria-hidden="true">→</span> : null}
            <span>{step}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

export function WaysTable() {
  const rows = [
    ["Free online planner", "Days that move: drag blocks, paste tasks, edit all day, print when done"],
    ["Printable daily sheet", "Hours you want off-screen: plan online, work on paper"],
    ["Cal Newport guide", "The original rules and notation, explained in full"],
    ["Short ADHD day", "A sample day already loaded, so the next block is ready"],
  ];
  return (
    <figure className="guide-figure">
      <figcaption>Pick the surface that matches where you work</figcaption>
      <table className="guide-table guide-table--wide">
        <thead>
          <tr>
            <th scope="col">Way</th>
            <th scope="col">Good for</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[0]}>
              <td>{row[0]}</td>
              <td>{row[1]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export function guideFigure(id: string): ReactNode {
  if (id === "the-method") return <MethodSteps />;
  if (id === "hour-range") return <HourRangeCompare />;
  if (id === "print-and-pdf") return <PrintPath />;
  if (id === "print-or-plan-online") return <PaperOrScreen />;
  if (id === "what-time-blocking-is") return <NamedHourCompare />;
  if (id === "the-four-rules") return <FourRulesTable />;
  if (id === "building-blocks-in-the-planner") return <MethodSteps />;
  if (id === "adjusting-the-schedule") return <AdjustMoves />;
  if (id === "a-full-day-with-the-tool") return <MondayPlan />;
  if (id === "templates-and-variations") return <TemplatePath />;
  if (id === "three-ways-to-run-the-method") return <WaysTable />;
  return null;
}
