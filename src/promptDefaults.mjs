import catalog from "./promptCatalog.json" with { type: "json" };

// Paths are stable identifiers, independent of the UI language and list order.
const defaults = new Map(
  catalog.map(([path, en, zhText = "", enText = ""]) => {
    const parts = path.split("/");
    const zh = parts.pop();
    return [path, { parent: parts.join("/"), zh, en, zhText, enText }];
  }),
);
const key = (parent, name) => JSON.stringify([parent, name]);

export function withDefaults(existing, english) {
  const result = existing.slice();
  const names = new Map(existing.map((n) => [key(n.parent, n.name), n.id]));
  const parents = new Map([["", null]]);
  for (const [path, d] of defaults) {
    const parent = parents.get(d.parent);
    const name = english ? d.en : d.zh;
    const match =
      names.get(key(parent, name)) ??
      names.get(key(parent, english ? d.zh : d.en));
    if (match != null) {
      // Reuse a user category without replacing its text or its children.
      parents.set(path, match);
      continue;
    }
    const id = "loyo:" + path;
    result.push({ id, parent, name, text: english ? d.enText : d.zhText });
    parents.set(path, id);
  }
  return result;
}

// Translate only untouched built-ins. Imported and user-written text stays literal.
export function localizeDefaults(rows, english) {
  const names = new Set(rows.map((n) => key(n.parent, n.name)));
  return rows.map((n) => {
    if (!n.id.startsWith("loyo:")) return n;
    const d = defaults.get(n.id.slice(5));
    if (!d) return n;
    const from = english ? d.zh : d.en,
      to = english ? d.en : d.zh;
    const name = n.name === from && !names.has(key(n.parent, to)) ? to : n.name;
    const text =
      n.text === (english ? d.zhText : d.enText)
        ? english
          ? d.enText
          : d.zhText
        : n.text;
    return { ...n, name, text };
  });
}

const storageKey = "framecut.promptBank.v3";
export function loadPrompts(storage, legacy, english) {
  const saved = storage.getItem(storageKey);
  return saved === null
    ? withDefaults(legacy(), english)
    : localizeDefaults(JSON.parse(saved), english);
}
export function savePrompts(storage, rows) {
  storage.setItem(storageKey, JSON.stringify(rows));
}
