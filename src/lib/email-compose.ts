// The layout shared by every email (server only): a heading, an intro, a table of details,
// an optional button and a footer, as plain text and as simple HTML.
import { site } from "./site";
import type { EmailMessage } from "./email";

export const escape = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export type Row = [label: string, value: string | number | null | undefined];
export type Action = { label: string; url: string; note?: string };
export type Block = { heading: string; intro: string; rows: Row[]; footer?: string; action?: Action };

// The language an email (or one part of it) is written in
export type Voice = { language: string; dir: "ltr" | "rtl"; locale: string; t: (text: string, values?: Record<string, string | number>) => string };

// "Wednesday, 10 Mar 2027" for "2027-03-10", in the reader's language (Western digits in Arabic,
// as on the receipt and the website's prices)
export function day(date: string, { locale }: Voice) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  const format = new Intl.DateTimeFormat(locale.startsWith("ar") ? "ar-u-nu-latn" : locale, {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  return format.format(new Date(`${date}T00:00:00Z`));
}

const STYLE = "font-family:Arial,sans-serif;color:#13281b;max-width:600px";

function blockText({ heading, intro, rows, footer, action }: Block) {
  const filled = rows.filter(([, v]) => v !== "" && v !== null && v !== undefined) as [string, string | number][];
  return [
    heading,
    "",
    intro,
    "",
    ...filled.map(([l, v]) => `${l}: ${v}`),
    action ? `\n${action.label}: ${action.url}${action.note ? `\n${action.note}` : ""}` : "",
    footer ? `\n${footer}` : "",
  ].join("\n");
}

function blockHtml({ heading, intro, rows, footer, action }: Block) {
  const filled = rows.filter(([, v]) => v !== "" && v !== null && v !== undefined) as [string, string | number][];
  return `
  <h2 style="color:#22432d">${escape(heading)}</h2>
  <p>${escape(intro)}</p>
  <table style="border-collapse:collapse;width:100%">
    ${filled
      .map(
        ([l, v]) =>
          `<tr><td style="padding:6px 12px 6px 0;padding-inline:0 12px;color:#5b685c;vertical-align:top;white-space:nowrap">${escape(l)}</td><td style="padding:6px 0;white-space:pre-wrap">${escape(String(v))}</td></tr>`,
      )
      .join("")}
  </table>
  ${
    action
      ? `<p style="margin-top:28px"><a href="${escape(action.url)}" style="display:inline-block;background:#FFA91A;color:#13281b;padding:14px 28px;text-decoration:none;font-weight:bold;letter-spacing:1px">${escape(action.label)}</a></p>${action.note ? `<p style="color:#5b685c;font-size:13px">${escape(action.note)}</p>` : ""}`
      : ""
  }
  ${footer ? `<p style="margin-top:24px;color:#5b685c">${escape(footer)}</p>` : ""}`;
}

const signature = (v: Voice) =>
  `<p style="margin-top:24px;color:#5b685c">${escape(site.name)} · ${escape(v.t(site.location))} · <span dir="ltr">${escape(site.phone)}</span></p>`;

// One email in one language
export function compose(block: Block, v: Voice): Pick<EmailMessage, "text" | "html"> {
  return {
    text: blockText(block),
    html: `
<div dir="${v.dir}" lang="${v.language}" style="${STYLE}">${blockHtml(block)}
  ${signature(v)}
</div>`,
  };
}

// The same email in several languages, one after the other
export function composeEach(parts: [Voice, Block][]): Pick<EmailMessage, "text" | "html"> {
  const last = parts[parts.length - 1][0];
  return {
    text: parts.map(([, block]) => blockText(block)).join("\n\n------------------------------\n\n"),
    html: `
<div style="${STYLE}">
  ${parts
    .map(([v, block]) => `<div dir="${v.dir}" lang="${v.language}">${blockHtml(block)}</div>`)
    .join(`\n  <hr style="border:none;border-top:1px solid #d1d9c7;margin:32px 0">`)}
  ${signature(last)}
</div>`,
  };
}
