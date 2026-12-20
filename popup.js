import { commands } from "./commands.js";
import { loadLibrary, saveLibrary, updateCustom } from "./library.js";
import { searchCommands } from "./search.js";

const topic = document.querySelector("#topic");
const search = document.querySelector('input[type="search"]');
const results = document.querySelector("main");
const row = document.querySelector("#row");
const edit = document.querySelector("#edit");
const status = document.querySelector('[role="status"]');
const hint = document.querySelector("#hint");
const editor = document.querySelector("dialog");
const commandField = document.querySelector("#command");
const descriptionField = document.querySelector("#description");
const error = document.querySelector("#error");
const deleteButton = document.querySelector("#delete");
let library = loadLibrary();
let editing = null;

for (const name of Object.keys(commands)) {
  topic.add(new Option(name, name));
}

function openEditor(entry = null) {
  editing = entry?.command ?? null;
  document.querySelector("#editor-title").textContent = entry ? "Edit custom command" : "Add custom command";
  commandField.value = entry?.command ?? "";
  descriptionField.value = entry?.description ?? "";
  deleteButton.hidden = !entry;
  error.textContent = "";
  editor.showModal();
}

function saveCustom(replacement) {
  let updated;
  try {
    updated = updateCustom(library, editing, replacement);
  } catch (err) {
    error.textContent = err.message;
    commandField.focus();
    return;
  }
  try {
    saveLibrary(updated);
  } catch {
    error.textContent = "Couldn’t save changes in this browser. Please try again.";
    return;
  }
  library = updated;
  editor.close();
  topic.value = "Custom";
  search.value = "";
  render();
  search.focus();
}

function updateStar(star, command) {
  const selected = library.favorites.has(command);
  star.setAttribute("aria-pressed", String(selected));
  star.title = selected ? "Remove from favorites" : "Add to favorites";
}

function toggleFavorite(star, command) {
  const favorites = new Set(library.favorites);
  if (favorites.has(command)) favorites.delete(command);
  else favorites.add(command);

  try {
    saveLibrary({ ...library, favorites });
  } catch {
    status.textContent = "Couldn’t save favorites on this device.";
    hint.hidden = true;
    return;
  }
  library.favorites = favorites;

  if (topic.value !== "favorites") {
    updateStar(star, command);
    return;
  }

  // Removing a favorite also removes its row. Keep keyboard focus nearby.
  const index = [...results.querySelectorAll(".favorite")].indexOf(star);
  const scrollTop = results.scrollTop;
  render();
  results.scrollTop = scrollTop;
  const stars = results.querySelectorAll(".favorite");
  (stars[index] ?? stars[index - 1] ?? topic).focus();
}

function render() {
  results.replaceChildren();
  results.scrollTop = 0;
  let count = 0;

  const sections = searchCommands(search.value, topic.value, library.favorites, library.custom);
  for (const { name, entries } of sections) {
    const section = document.createElement("section");
    const heading = document.createElement("h2");
    heading.textContent = name;
    section.append(heading);

    for (const { command, description, warning } of entries) {
      const item = row.content.cloneNode(true);
      const code = item.querySelector("code");
      code.textContent = command;
      item.querySelector(".description").textContent = description;
      if (warning) item.querySelector(".warning").textContent = `Caution! ${warning}`;
      if (name === "Custom") {
        const pencil = edit.content.firstElementChild.cloneNode(true);
        pencil.setAttribute("aria-label", `Edit ${command}`);
        pencil.addEventListener("click", () => openEditor({ command, description }));
        item.querySelector(".actions").prepend(pencil);
      }
      const star = item.querySelector(".favorite");
      star.setAttribute("aria-label", `Favorite ${command}`);
      updateStar(star, command);
      star.addEventListener("click", () => toggleFavorite(star, command));
      const copyButton = item.querySelector(".copy");
      copyButton.setAttribute("aria-label", `Copy ${command}`);
      copyButton.addEventListener("click", () => copy(code));
      section.append(item);
      count++;
    }

    results.append(section);
  }

  if (!count) {
    const empty = document.createElement("p");
    empty.textContent = "No matches. Try another search or topic.";
    if (topic.value === "Custom" && !library.custom.length) {
      empty.textContent = "No custom commands yet. Choose Add to save your first command.";
    } else if (topic.value === "favorites" && !search.value.trim()) {
      empty.textContent = "No favorites yet. Choose All topics and click the star beside a command to save it.";
    }
    results.append(empty);
  }
  status.textContent = `${count} command${count === 1 ? "" : "s"}`;
  hint.hidden = count === 0;
}

async function copy(code) {
  try {
    const text = code.textContent;
    await navigator.clipboard.writeText(text);
    // A Bash variable such as ${name} is not a template field.
    const fields = text.match(/(?<!\$)\{[a-z_]+\}/g);
    if (fields) {
      status.textContent = `Copied. Replace ${fields.join(", ")} before running.`;
    } else {
      status.textContent = text.length > 40 ? "Command copied." : `Copied ${text}`;
    }
  } catch {
    window.getSelection().selectAllChildren(code);
    status.textContent = "Press Ctrl+C or ⌘C to copy the selected command.";
  }
  hint.hidden = true;
}

document.querySelector("#add").addEventListener("click", () => openEditor());
document.querySelector("#cancel").addEventListener("click", () => editor.close());
editor.querySelector("form").addEventListener("submit", event => {
  event.preventDefault();
  saveCustom({ command: commandField.value, description: descriptionField.value });
});
deleteButton.addEventListener("click", () => {
  if (confirm("Delete this custom command and remove it from favorites?")) saveCustom(null);
});

topic.addEventListener("change", render);
search.addEventListener("input", render);
search.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.isComposing) {
    results.querySelector(".copy")?.click();
  }
});
render();
