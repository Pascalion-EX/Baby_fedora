# Baby Fedora

A Manifest V3 Chrome extension for finding and copying Fedora terminal commands.

| Topic | What you can look up |
| --- | --- |
| Terminal | Bash help, history, environment variables, pipes, redirection, processes and jobs |
| Filesystem | Navigation, files, directories, links, text search, archives, disks and mounts |
| Permissions | Ownership, numeric and symbolic modes, umask, ACLs and file attributes |
| Users | Accounts, sessions, login shells, passwords and expiration |
| Groups | Group IDs, primary and supplementary memberships, and Fedora’s wheel group |

The catalog also covers DNF5, system information, firewalld, SELinux and RPM
packages. Some examples use optional tools such as `tree` and `rsync`.

The popup works offline and requests no extension permissions. It copies plain
text to the clipboard and never runs commands.

## Load in Chrome

1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select the folder containing `manifest.json`.
3. Open **Baby Fedora** from Chrome’s Extensions menu.

No build or dependency installation is required.

## Try it

Search for `kernel` and press **Enter** in the search field to copy the first
match. Paste into a text editor to verify you get `uname -r` without the prompt.
Use the topic menu to narrow the list or the copy button next to any command
to copy that specific result.

## Favorites

Click the star beside a command to save it. A filled star marks a favorite.
Choose **Favorites** in the topic menu to browse or search your saved commands.
Click a filled star to remove it. Favorites stay in this browser profile when
you close the popup.

## Custom commands

Click **Add**, enter a command and an optional description, then choose
**Save command**. The **Custom** filter opens with your newest entry first.
Your commands also appear in **All topics** and work with search, copy and
favorites.

Click the pencil beside a custom command to edit or delete it. Editing a
starred command keeps its star. Custom commands are stored locally in this
browser profile. Leave passwords and tokens out of saved commands.

## Use command templates

Replace fields such as `{file}`, `{dir}`, `{user}` and `{group}` with your own
values, including removing the braces. For example, `stat "{path}"` becomes
`stat "/etc/fedora-release"`. Keep the quotes around paths with spaces.
The popup lists the fields to replace after you copy a template.

Read the description and any caution before running a command. Check the
target and option spelling carefully, especially for `sudo`, recursive changes
and deletion. A search for `usermod -L` puts password locking first, while
`usermod -l` puts login renaming first.

## Extend the built-in catalog

Edit [commands.js](commands.js) and add an entry to the appropriate topic array.
For example, under `"System info"`, add

```js
{ command: "uptime", description: "Show how long the system has been running" },
```

Reopen the popup and search for `uptime`. New topic names appear in the menu
automatically. If you edit `manifest.json`, reload Baby Fedora on
`chrome://extensions` before testing.

Use lowercase names inside braces for placeholders. Add an optional `warning`
string for commands that can overwrite data, remove access or grant privileges.
Run `node --test tests/catalog.test.mjs` with Node.js 24 to check the catalog
and search behavior. The tests never execute the listed commands.
