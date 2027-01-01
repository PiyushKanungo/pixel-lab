# pixel-lab

An animated pixel-art home lab for a GitHub profile, drawn from real GitHub data.

![A pixel-art room with a server rack, a window over a city, a desk with two monitors and a cat asleep on the chair](https://raw.githubusercontent.com/PiyushKanungo/pixel-lab/output/room.svg)

## What you are looking at

| In the room | What it shows |
| --- | --- |
| Server rack | The last 12 weeks of contributions: one server per week, one drive bay per day. Today's bay pulses. |
| Main monitor | The latest public commits, with the repository and how long ago |
| Small monitor | Top languages across public repositories (Jupyter Notebook is left out, because saved output inflates it) |
| Sign | Contributions in the last year, current streak and today's count |
| Plant | Grows a leaf for every two days of streak |
| Window | The time of day in India, and the real phase of the moon |

## How it works

- `engine.mjs` is a small pixel-art engine. Objects are made of materials, and every pixel is lit by the lamp, the screens and the window, in flat steps. It writes plain SVG shapes, with no image files.
- `room.mjs` places everything by hand on a 320 × 152 grid and adds the animation in CSS.
- `data.mjs` reads the public data with one GraphQL call.
- A GitHub Action redraws the room every 3 hours and replaces the `output` branch, so there is no server and `main` stays clean.

There are no dependencies. The motion stops for anyone who has asked their system for reduced motion.

## Use it on your profile

1. Fork this repository and turn on Actions in the fork.
2. Run **Redraw the room** once from the Actions tab.
3. Add this to your profile README, with your username:

```md
![My home lab](https://raw.githubusercontent.com/YOUR-USERNAME/pixel-lab/output/room.svg)
```

The sky follows India time. To change it, edit the `5.5` hour offset in `phaseOf` in `room.mjs`.

To try changes on your computer, with Node 22 or later and a GitHub token:

```sh
GITHUB_TOKEN=... node preview.mjs YOUR-USERNAME
```

Licence: MIT
