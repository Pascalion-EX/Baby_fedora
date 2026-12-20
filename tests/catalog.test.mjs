import assert from "node:assert/strict";
import test from "node:test";
import { commands } from "../commands.js";
import { updateCustom } from "../library.js";
import { searchCommands } from "../search.js";

const results = (query, topic) => searchCommands(query, topic)
  .flatMap(section => section.entries.map(entry => entry.command));

test("commands are unique single lines with descriptions", () => {
  const seen = new Set();
  for (const { command, description, warning } of Object.values(commands).flat()) {
    assert.ok(command.trim() && description.trim());
    assert.equal(command, command.trim());
    assert.doesNotMatch(command, /[\r\n]/);
    assert.ok(!seen.has(command), `Duplicate command: ${command}`);
    seen.add(command);
    if (warning !== undefined) assert.ok(warning.trim());
  }
});

test("browsing a topic preserves the catalog order", () => {
  for (const [name, entries] of Object.entries(commands)) {
    assert.deepEqual(results("", name), entries.map(entry => entry.command));
  }
  assert.deepEqual(results("kernel", "Groups"), []);
  assert.deepEqual(results("  version   KERNEL "), ["uname -r"]);
});

test("favorites filter across topics and combine with search", () => {
  const favorites = new Set(["uname -r", "pwd", "clear"]);
  const saved = query => searchCommands(query, "favorites", favorites);
  assert.deepEqual(saved("").map(section => section.name), ["Terminal", "Filesystem", "System info"]);
  assert.deepEqual(saved("kernel").flatMap(section => section.entries.map(entry => entry.command)), ["uname -r"]);
  assert.deepEqual(saved("history"), []);
  assert.deepEqual(searchCommands("", "favorites"), []);
  favorites.delete("uname -r");
  assert.deepEqual(saved("kernel"), []);
  assert.deepEqual(searchCommands("kernel", "System info", favorites), searchCommands("kernel"));
});

test("custom entries appear in All topics, Custom and Favorites", () => {
  const custom = [
    { command: "uptime -p", description: "Human readable uptime" },
    { command: "date -I", description: "" },
  ];
  const favorites = new Set(["uptime -p", "ls"]);
  const find = (query, topic) => searchCommands(query, topic, favorites, custom);
  assert.deepEqual(find("", "Custom").map(section => section.entries), [custom]);
  assert.deepEqual(find("human uptime", "")[0].entries, [custom[0]]);
  assert.deepEqual(find("uptime", "Terminal"), []);
  assert.deepEqual(find("date", "Custom")[0].entries, [custom[1]]);
  assert.deepEqual(find("uptime", "favorites")[0].entries, [custom[0]]);
  assert.deepEqual(find("date -I", "favorites"), []);
});

test("custom commands reject blanks and exact duplicates, preserving option case", () => {
  const library = { custom: [], favorites: new Set() };
  const add = command => updateCustom(library, null, { command, description: "" });
  assert.throws(() => add("   "), /Enter a command/);
  assert.throws(() => add("  ls  "), /built-in/);
  const saved = add("  date -I  ");
  assert.equal(saved.custom[0].command, "date -I");
  assert.throws(() => updateCustom(saved, null, saved.custom[0]), /already saved/);
  const more = updateCustom(saved, null, { command: "date -i", description: "" });
  assert.deepEqual(more.custom.map(row => row.command), ["date -i", "date -I"]);
  assert.deepEqual(library.custom, []);
});

test("editing and deleting a custom command keeps favorites consistent", () => {
  const library = {
    custom: [{ command: "uptime", description: "" }],
    favorites: new Set(["uptime", "ls"]),
  };
  const entry = { command: "uptime -p", description: "Show uptime" };
  const edited = updateCustom(library, "uptime", entry);
  assert.deepEqual(edited.custom, [entry]);
  assert.deepEqual(edited.favorites, new Set(["uptime -p", "ls"]));
  const removed = updateCustom(edited, "uptime -p", null);
  assert.deepEqual(removed.custom, []);
  assert.deepEqual(removed.favorites, new Set(["ls"]));
  assert.deepEqual(library.favorites, new Set(["uptime", "ls"]));
});

test("short names match commands ahead of incidental text", () => {
  assert.equal(results("ls")[0], "ls");
  assert.equal(results("ls -l")[0], "ls -l");
  assert.equal(results("id")[0], "id");
  assert.equal(results("rm")[0], 'rm -i -- "{file}"');
  assert.ok(results("rm").every(command => command.startsWith("rm")));
});

test("the first result respects option case and optional sudo", () => {
  assert.equal(results("usermod -L")[0], "sudo usermod -L {user}");
  assert.equal(results("sudo usermod -l")[0], "sudo usermod -l {new_name} {user}");
  assert.equal(results("add user to group")[0], "sudo usermod -aG {group} {user}");
  assert.equal(results("chmod 755")[0], 'chmod 755 "{dir}"');
});
