import { commands } from "./commands.js";

// Enter copies the first result. Prefer an exact command or option spelling
// (e.g. usermod -L vs -l), even when the example starts with sudo.
function rank(command, query) {
  if (!query || command === query) return 0;
  const bare = command.replace(/^sudo /, "");
  if (command.startsWith(query + " ") || bare.startsWith(query + " ")) return 1;
  const lower = query.toLowerCase();
  if (bare.toLowerCase().startsWith(lower)) return 2;
  if (command.toLowerCase().includes(lower)) return 3;
  return 4;
}

function matchesTerm(text, term) {
  // Match short names at word boundaries so "rm" doesn't find "permissions".
  if (/^[a-z0-9]{1,3}$/.test(term)) {
    return text.split(/[^a-z0-9]+/).some(word => word.startsWith(term));
  }
  return text.includes(term);
}

export function searchCommands(input, topic = "", favorites = new Set(), custom = []) {
  const query = input.trim().replace(/\s+/g, " ");
  const terms = query.toLowerCase().split(" ");
  const favoritesOnly = topic === "favorites";
  const sections = [];

  for (const [name, entries] of Object.entries({ Custom: custom, ...commands })) {
    if (topic && !favoritesOnly && name !== topic) continue;
    const matches = entries.filter(({ command, description }) => {
      if (favoritesOnly && !favorites.has(command)) return false;
      const text = `${name} ${command} ${description}`.toLowerCase();
      return terms.every(term => matchesTerm(text, term));
    });
    if (!matches.length) continue;

    matches.sort((a, b) => rank(a.command, query) - rank(b.command, query));
    sections.push({ name, entries: matches, rank: rank(matches[0].command, query) });
  }
  return sections.sort((a, b) => a.rank - b.rank);
}
