import { commands } from "./commands.js";

const builtIns = new Set(Object.values(commands).flat().map(entry => entry.command));

export function loadLibrary() {
  try {
    const data = JSON.parse(localStorage.getItem("library")) ?? {};
    // Read stars saved by versions before custom commands were added.
    const stars = data.favorites ?? JSON.parse(localStorage.getItem("favorites"));
    const custom = Array.isArray(data.custom) ? data.custom.filter(entry =>
      typeof entry?.command === "string" && entry.command.trim() &&
      typeof entry.description === "string" && !builtIns.has(entry.command)
    ) : [];
    return { custom, favorites: new Set(Array.isArray(stars) ? stars : []) };
  } catch {
    return { custom: [], favorites: new Set() };
  }
}

export function saveLibrary({ custom, favorites }) {
  // Save a command and its star together, including when it is renamed.
  localStorage.setItem("library", JSON.stringify({ custom, favorites: [...favorites] }));
}

export function updateCustom(library, previous, replacement) {
  const custom = library.custom.filter(entry => entry.command !== previous);
  if (replacement) {
    const command = replacement.command.trim();
    if (!command) throw new Error("Enter a command to save.");
    if (builtIns.has(command)) throw new Error("This command is already in the built-in catalog.");
    if (custom.some(entry => entry.command === command)) {
      throw new Error("You already saved this command. Edit it under Custom.");
    }
    custom.unshift({ command, description: replacement.description?.trim() ?? "" });
  }

  const favorites = new Set(library.favorites);
  if (favorites.delete(previous) && replacement) favorites.add(custom[0].command);
  return { custom, favorites };
}
