# nfex-tetris

> **Nibfin experiments.** This repository is one of a series that tests how far [Nibfin](https://nibfin.com/) can go beyond everyday feature work. Each one starts from a Proposal with numbered rules. Nibfin splits it into Issues, its station writes and checks the work, and after every merge Nibfin starts a workflow that verifies the result.
>
> | Experiment | What Nibfin makes | Status |
> | --- | --- | --- |
> | [nfex-intro](https://github.com/taco3064/nfex-intro) | A narrated introduction film, as code | Done · [watch it](https://taco3064.github.io/nfex-intro/) |
> | [nfex-tetris](https://github.com/taco3064/nfex-tetris) | An old React 15 game, upgraded to React 19 | Upgrade done · [play it](https://taco3064.github.io/nfex-tetris/?lan=en) |
> | [nfex-spring](https://github.com/taco3064/nfex-spring) | A Spring Boot 2.6 backend, upgraded to Spring Boot 4 | Upgrade done |
> | [nfex-ctfd](https://github.com/taco3064/nfex-ctfd) | A Python platform on Flask 2 and SQLAlchemy 1.4, upgraded to Flask 3 and SQLAlchemy 2 | Upgrade done |
>
> **Try Nibfin:** [Quick start](https://nibfin.com/quick-start/) · [How it works](https://nibfin.com/how-it-works/) · [Beyond software](https://nibfin.com/extended-uses/) · [Live results](https://nibfin.com/live/) · [GitHub Marketplace](https://github.com/marketplace/nibfin) · [Claude plugin](https://claude.ai/customize/plugins/id/9d673008-814c-47be-8563-b7cfa7d05827%40anthropic-plugin-directory?via=directory)

A Tetris game written for React 15, upgraded by Nibfin to React 19 without changing how it plays.

**[Play the upgraded game](https://taco3064.github.io/nfex-tetris/?lan=en)**

**This is a fork, with thanks to [Chvin](https://github.com/chvin).** The game and its design are the original author's work, from [chvin/react-tetris](https://github.com/chvin/react-tetris), licensed under [Apache-2.0](LICENSE); the changes made in this fork are listed under [What changed](#what-changed). Please [play the original](https://chvin.github.io/react-tetris/?lan=en) and give that repository your star. The author's article on how the game was made is kept in this fork: [English](ORIGINAL-README-EN.md) · [中文](ORIGINAL-README.md).

**Why this project.** It is a complete, carefully made game whose class components, lifecycle methods and many timers make it a hard and honest test: can Nibfin upgrade every dependency and move the code to the style the new versions recommend, while the player notices nothing?

## How Nibfin built this

| Step | In this repo |
| --- | --- |
| Proposal | The game's behaviour and the upgrade rules, with numbered rules: what the player sees and does, how current the dependencies must be, and the order of an upgrade |
| Issues | [One request](https://github.com/taco3064/nfex-tetris/issues/1) became 17 Issues: tests first, then the upgrades, then the rewrites, then the clean-up. `Blocked by` decides the order |
| Build | Nibfin's station wrote the code for each Issue, checked the result against the rules and merged it |
| Verify | After each merge, Nibfin starts the `Test` and `E2E` workflows: they build the game and play it in a real browser, on desktop and mobile layouts. Only a build that passes is published to GitHub Pages |

## What changed

| Part | Before | After |
| --- | --- | --- |
| React | 15, class components with lifecycle methods | 19, function components with hooks |
| State | Redux 3, redux-immutable, Immutable 3 | Redux Toolkit, Immutable 5 |
| Build | webpack 1, Babel 6 | webpack 5, Babel 8 |
| Lint | ESLint 3 | ESLint 10 with a flat config |
| Browser tests | None | Playwright, written against the old version before anything was upgraded |

## What this experiment shows

- **A big upgrade can start from one request.** Going from React 15 to 19 took 17 Issues and less than eight hours.
- **New versions mean new style.** The rules ask for the style the new version recommends, so the class components were rewritten with hooks instead of being kept because they still worked.
- **Tests come first.** Nibfin wrote the browser tests on the old version, so every later step was compared with how the game really behaved.
- **The player notices nothing.** We kept 22 checks of the old game out of Nibfin's sight and ran them on the upgraded one. All 22 pass.
- **The limits are honest.** A person stepped in once: a network failure stopped one Issue, and Nibfin could not get past it on its own.

## Use it as a reference

| To see | Look at |
| --- | --- |
| How the checks and the verification after each merge are set up | [`.nibfin/settings.json`](.nibfin/settings.json) and [`.github/workflows/`](.github/workflows/) |
| How the game is tested in a browser with a controlled clock | [`e2e/`](e2e/) |
| How a timer-heavy class component looks with hooks | [`src/components/matrix/index.js`](src/components/matrix/index.js) |
| How the request was split and ordered | [Issues](https://github.com/taco3064/nfex-tetris/issues?q=is%3Aissue) |

## What is inside

| Part | Made with |
| --- | --- |
| Interface | React 19 and Less |
| Game state | Redux Toolkit and Immutable 5, saved in the browser so a game continues after a reload |
| Sound | Web Audio API |
| Build | webpack 5 and Babel 8 |
| Tests | Playwright |

## Scripts

Run `npm ci` first. The Node.js version is in [`.node-version`](.node-version).

| Script | Does |
| --- | --- |
| `npm start` | Runs the game locally with live reload |
| `npm run build` | Builds the game into `docs/` |
| `npm run lint` | Checks the code with ESLint |
| `npm run test:e2e` | Plays the built game in a browser; run `npm run build` first |

## Build your own with Nibfin

Write a Proposal for what you want, and Nibfin plans the Issues, builds each one, verifies the result after every merge and opens a fix when a check fails. It runs on your own Claude subscription, and you can drive it from a chat through the [Nibfin MCP](https://nibfin.com/mcp/).

[Get started](https://nibfin.com/quick-start/) · [See what else it builds](https://nibfin.com/extended-uses/) · [Install from GitHub Marketplace](https://github.com/marketplace/nibfin)
