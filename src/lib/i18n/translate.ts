// Translating the site's text (safe to import in the browser).
//
// The English text is the key: t("Guest orders") looks it up in the chosen language's
// dictionary and falls back to the English when a line is missing, so nothing ever breaks.
// Values go in {braces}: t("Bill · {name}", { name }) -> "බිල · Nimal".
//
// scripts/check-translations.mjs lists every t("...") text a dictionary is missing.

export type Dictionary = Record<string, string>;
export type Vars = Record<string, string | number>;
export type T = (text: string, vars?: Vars) => string;

const fill = (text: string, vars?: Vars) => (vars ? text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : text);

export function makeT(dictionary: Dictionary | null): T {
  return (text, vars) => fill(dictionary?.[text] ?? text, vars);
}

// Messages that come from the server already filled in, e.g. "Sorry, Tennis is not free at that
// time." A dictionary line with {braces} matches them too, and the values are carried over -
// translated as well when the dictionary has them (e.g. "Please fill in the offer name."),
// so names and other values not in the dictionary stay as they are.
export function makeMessageT(dictionary: Dictionary | null): (message: string) => string {
  if (!dictionary) return (m) => m;
  // Most specific first (the most fixed words), and none that are almost all values, such as
  // "{used} of {total}": those would match unrelated messages.
  const fixedLetters = (key: string) => key.replace(/\{\w+\}/g, "").replace(/[^\p{L}]/gu, "").length;
  const patterns = Object.entries(dictionary)
    .filter(([key]) => /\{\w+\}/.test(key) && fixedLetters(key) >= 5)
    .sort(([a], [b]) => fixedLetters(b) - fixedLetters(a))
    .map(([key, value]) => {
      const names: string[] = [];
      const source = key
        .split(/(\{\w+\})/)
        .map((part) => {
          const name = part.match(/^\{(\w+)\}$/)?.[1];
          if (name) {
            names.push(name);
            return "(.+?)";
          }
          return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        })
        .join("");
      return { regex: new RegExp(`^${source}$`), names, value };
    });
  const translate = (message: string, depth: number): string => {
    if (dictionary[message]) return dictionary[message];
    if (depth > 2) return message;
    for (const p of patterns) {
      const m = message.match(p.regex);
      if (m) return fill(p.value, Object.fromEntries(p.names.map((n, i) => [n, translate(m[i + 1], depth + 1)])));
    }
    return message;
  };
  return (message) => translate(message, 0);
}
