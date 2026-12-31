# How long a browser keeps a saved game

Read on December 30, 2026. The game saves in the browser's `localStorage` and nowhere else ([decision 34](../decisions.md)).

| Browser | What it does | Source |
|---|---|---|
| Safari, and every browser on an iPhone or iPad | **Clears it after seven days** in which the browser was used and nobody touched the page | [WebKit, Tracking Prevention](https://webkit.org/tracking-prevention/), and [the announcement of March 2020](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/) |
| The same, for a page that was added to the Home Screen and opened from there | **Never clears it.** The page is left out of the seven days altogether. What it saves is also kept apart from Safari's, so a game that was begun in Safari isn't there | [WebKit, Tracking Prevention](https://webkit.org/tracking-prevention/), under "Home Screen Web Application Domain Exempt From ITP" |
| Chrome, Edge and Firefox | Keep it until somebody clears it, or the computer runs out of room | Not looked up again. Nothing here depends on it |

**When an icon on the Home Screen opens as a page of its own:** on every iPhone and iPad if the page has the tag `apple-mobile-web-app-capable` ([Apple, Configuring Web Applications](https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/ConfiguringWebApplications/ConfiguringWebApplications.html)), and since iOS 26 whether it does or not. Before that, an icon for a page without it only led back into the browser, where the week goes for it too ([WebKit, June 2025](https://webkit.org/blog/16993/news-from-wwdc25-web-technology-coming-this-fall-in-safari-26-beta/)). `index.html` has the tag. `navigator.standalone` says whether a page was opened that way, and only an iPhone or iPad knows that word (Apple, the same page).

**What the game does about it:** the page after the last finished level and the About page say so, in Safari's engine only (`src/ui/forgets.ts`), and not in a game that was opened from the Home Screen. On an iPhone or iPad they also say that a game is kept there, and that this one doesn't come along. A press or a key on the page is enough to start the week again.

**When it has happened:** whoever has no saved game can begin in Reno, by a test of what Hot Springs asks (`src/ui/lessons/reno-test.ts`). It's on the title.

**What doesn't help:** asking the browser to keep it, with `navigator.storage.persist()`. [WebKit's page about storage](https://webkit.org/blog/14403/updates-to-storage-policy/) says that this is about running out of room, and says nothing about the seven days.

**What does:**

- **Adding the game to the Home Screen** before beginning it. The announcement of March 2020 said only that such a page counts its days by itself, so that every visit starts them again. WebKit's page about tracking goes further, and leaves it out for good.
- **A code or a file** that a player can take along and type in again would. It isn't built.

**What nobody has tried:** a real iPhone with the game on its Home Screen. All of this is from Apple's own pages.
