# Verification evidence

A tracked subset of the artifacts behind the claims in [TASKS.md](../TASKS.md). Full capture sets stay in the ignored `verification.local/` folder because they run to thousands of files; what is here is enough to check the strongest claims without cloning a 3 GB working folder.

Each entry states the command, what the artifact shows, and what it does not cover.

## Cooperative hospital, two live clients

| File | Shows |
| --- | --- |
| `hospital-phone-chart-exchange.png` | The reciprocal load-chart handoff between patients 017 and 018 at their ward phones |
| `hospital-ward-corridor.png` | A streamed ward floor with Halloween dressing and flickering fixtures |
| `hospital-sealed-mortuary.png` | A sealed scenic room, which is intentionally not a walkable puzzle room |
| `hospital-walkthrough-browser-errors.json` | The console/network error list from the muted walkthrough: empty |
| `hospital-walkthrough-capture-limits.txt` | What the screenshot pass could not frame, recorded rather than omitted |

Command: `node scripts/verify-kiro-ui.mjs` against an isolated preview server and a second live Colyseus client, muted, closing its own browser.

Not covered: physical devices, public networks, or the corrected floor-5-to-ground-floor-1 route, which is still open as task 19 in `.kiro/specs/hospital-coop/tasks.md`.

## Ward phone voice

| File | Shows |
| --- | --- |
| `hospital-phone-webrtc-results.json` | Headless Chrome 158.0.8127.38, `actualNativeWebRtc: true`, both roles `connected` with inbound RTP (9 packets, 357 bytes each), every track `ended` and every audio context `closed` after hangup and after focus loss, `issues: []` |
| `hospital-phone-connected.png` | Both phone panels live during the call |

Command: `node scripts/verify-hospital-phone.mjs`, muted, synthetic microphones.

Not covered, quoted from the artifact itself: real hardware, two physical devices, public-network NAT and TURN, and deployment. Signalling authorisation is simulated in this run and covered separately by the live Colyseus runner.

## Beach life and the automatic warning

| File | Shows |
| --- | --- |
| `beach-life-groups-report.json` | Ten assertions passing with `issues: []` on 2026-12-01, including 45 walkers still moving after five minutes, grounded umbrella bases, animated horses, quad bikes and water-following boats, and a warning that starts at three seconds with no manual controls |
| `beach-life-performance.json` | The frame sample for that run |
| `beach-automatic-warning.png` | The retreating-water warning mid-shot |

Command: `node scripts/verify-beach-life.mjs`.

Not covered: physical-device frame times. Every figure in these reports is headless.

## Repository checks

| File | Shows |
| --- | --- |
| `kiro-workflow-verification.json` | The machine-readable report the `PostTaskExec` hook writes: Node version, each check and its exit code |

Command: `node scripts/kiro-workflow.mjs verify`, which runs `tsc --noEmit`, `eslint .` and `node --test tests/*.test.mjs` in sequence and stops on the first failure.

## Reading these honestly

These are headless browser runs on one Windows machine, captured on the dates in each file. They demonstrate that the systems work under automation. They are not a substitute for physical-device acceptance, public deployment or a hosted database, none of which this project claims.
