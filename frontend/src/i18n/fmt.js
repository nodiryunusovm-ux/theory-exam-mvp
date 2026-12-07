/** Fills {placeholders} in a translated string: fmt('{n} ta savol', { n: 5 }). */
export const fmt = (text, vars = {}) =>
  String(text).replace(/\{(\w+)\}/g, (match, key) => (key in vars ? String(vars[key]) : match));
