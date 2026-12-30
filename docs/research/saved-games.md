# How long a browser keeps a saved game

Read on December 30, 2026. The game saves in the browser's `localStorage` and nowhere else ([decision 34](../decisions.md)).

| Browser | What it does | Source |
|---|---|---|
| Safari, and every browser on an iPhone or iPad | **Clears it after seven days** in which the browser was used and nobody touched the page | [WebKit, Tracking Prevention](https://webkit.org/tracking-prevention/), and [the announcement of March 2020](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/) |
| The same, for a page on the Home Screen | It has a count of its own, which starts again with every visit | The same two pages |
| Chrome, Edge and Firefox | Keep it until somebody clears it, or the computer runs out of room | Not looked up again. Nothing here depends on it |

**What the game does about it:** the page after the last finished level and the About page say so, in Safari's engine only (`src/ui/forgets.ts`). A press or a key on the page is enough to start the week again.

**What doesn't help:** asking the browser to keep it, with `navigator.storage.persist()`. [WebKit's page about storage](https://webkit.org/blog/14403/updates-to-storage-policy/) says that this is about running out of room, and says nothing about the seven days.

**What would:** a code or a file that a player can take along and type in again. It isn't built. Somebody who has played all of Hot Springs and comes back a month later in Safari begins again at level 1, or at level 2 with the test.
