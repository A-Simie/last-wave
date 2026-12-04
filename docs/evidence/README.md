# Gameplay evidence

These captures show the playable route and the cooperative mechanic it depends on. [Play Last Wave](https://last-wave-ecru.vercel.app/) · [Verification commands and results](../TASKS.md)

| Capture | What to look for |
| --- | --- |
| [Beach evacuation warning](beach-automatic-warning.png) | The water retracts and inland route markers appear |
| [South Ward corridor](hospital-ward-corridor.png) | The hospital uses signs, lighting, and a map to guide both investigations |
| [Reciprocal phone evidence](hospital-phone-chart-exchange.png) | Both receivers are active. The partner’s chart arrives in the text receiver |
| [Ward phone voice](hospital-phone-connected.png) · [Media result](hospital-phone-webrtc-results.json) | Both receivers negotiate audio. The automated run used synthetic microphones and confirmed RTP in both directions and track cleanup |

Repeat the browser or protocol runners for fresh results. Generated logs and local captures are written under `verification.local/`. The hosted play session confirmed matching and clue delivery. Physical microphone and production TURN checks are recorded separately in [Verification](../TASKS.md#next-validation).
