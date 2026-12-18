# Project state

## Baseline and release status

- Fork: `hajosattila/youtube-webos-hu-subs`. Use `testing` for approved work. Upstream: [webosbrew/youtube-webos](https://github.com/webosbrew/youtube-webos), fork point `f1b3b72`.
- Both branches were reset to `b87e507`, which differs from the fork point only in the Hungarian README. This handoff adds documentation to `testing`. The app remains upstream 0.5.3 with ID `youtube.leanback.v4`. The README describes a retired build.
- Status: paused. No application changes or packages are pending release approval. Closing the previous development thread did not authorize a release.

## Why work paused

- Native YouTube EN-to-HU timedtext requests stopped working on two LG TVs without an app update. On the owner's LG OLED C5 (webOS 25), `GhzDGMpBBwA` returned HTTP 200 for original English captions and HTTP 429 for Hungarian translation. Ungoogled Chromium still produced Hungarian subtitles. The owner already investigated the timedtext flow and confirmed that the stock LG YouTube app offers no Hungarian auto-translate option. The cause remains unconfirmed.
- The retired fork provided a synthetic Hungarian track by appending `tlang=hu` and also exposed a player-driven menu path. Neither restored reliable translation on the TV. Historical source: [PR #2](https://github.com/hajosattila/youtube-webos-hu-subs/pull/2). Reports from other clients, including desktop browsers, show similar failures. Follow [webOS #306](https://github.com/webosbrew/youtube-webos/issues/306), [Brave #61805](https://github.com/brave/brave-browser/issues/61805), and Mozilla [#2081615](https://bugzilla.mozilla.org/show_bug.cgi?id=2081615) and [#2090664](https://bugzilla.mozilla.org/show_bug.cgi?id=2090664).
- The retired Bergamot prototype ran on the C5, but its Hungarian output fell short on technical captions. Reconstructing sentences yielded little noticeable improvement and introduced a risk of mistimed text when redistributed by duration. That change was rolled back in historical testing commit `5fa5621`. Its 21 tests, builds, ES5 compatibility and IPK packaging passed. Full lint flagged existing README formatting, and the rollback IPK was not verified on the LG. Larger models demonstrated no quality gain on the project corpus, and their TV resource requirements remain unverified.

## Conditions for resuming

- Wait for actionable upstream evidence and owner approval before reopening the investigation. Preserve native CC controls, existing caption tracks, playback and player OSD. Any solution must run without root, a paid translation service, or a separate production host. Avoid Google Translate fallback, anti-bot bypasses and recording signed URLs or session secrets.
- If work resumes, validate against the C5 before proposing a subtitle release. The requested internal version is `0.5.3` and the Hungarian package filename is `youtube.leanback.v4_0.5.3_all-hu.ipk`.
- The injected script enters through `src/userScript.ts`. For application changes follow `package.json` and `AGENTS.md` for install, lint, build, compatibility and packaging checks.
