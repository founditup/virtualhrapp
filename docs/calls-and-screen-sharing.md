# Calls and screen sharing

## Call lifecycle

Start a voice or video call from a conversation, client contact or supported meeting entry. The invited contact can accept or decline. Each participant joins the room explicitly before the browser captures their microphone or camera. A copied room link still requires the invited account.

A call negotiates WebRTC media through authenticated API signaling. A data channel carries screen-sharing control state when connected. Rooms are limited to two people. Busy checks prevent overlapping calls; unanswered ringing and old rooms expire.

## Permissions and network

HTTPS is required on physical devices. Localhost supports development on the same machine. Allow the microphone/camera when joining, and close other apps that hold the device if capture fails. Autoplay restrictions can require the Enable call audio button.

Configure TURN for restrictive networks and mobile data connections. STUN discovery alone does not guarantee that peers can exchange media. TURN credentials may be static entries in `RTC_ICE_SERVERS` or short-lived credentials generated using the configured server secret. The application does not provision the relay itself.

Desktop browsers that support display capture can share a screen, window or tab. Mobile screen capture depends on browser support; a mobile participant can receive shared video without being able to initiate display capture. Receiving a screen share still requires joining the call.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Cannot join | HTTPS, device availability, permissions, account access and room expiry |
| Connected controls but no media | Peer connectivity and a working TURN relay |
| No sound | Device mute, browser autoplay, selected microphone/speaker and OS permissions |
| Temporary API failure | The client validates JSON responses, retries reads once and continues call polling with backoff |
| Photo fails to load | The avatar falls back to initials |

Call polling clears its own error after a successful response. Write actions are not automatically replayed. The screen-sharing label appears only after joining and receiving remote media. Ending a call stops local tracks and closes peer resources.

Before launch, test audio, video, screen-share receipt, ending/rejoining and network changes using two physical devices and different networks. Synthetic signaling tests do not establish physical-device media quality.
