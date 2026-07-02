---
name: Discord bot presence/bio limitations
description: What a Discord bot can and cannot see about a member's profile, and how this project detects "server link in bio" style features.
---

Discord's bot API does not expose a user's real profile "About Me" bio field — there is no gateway event or REST endpoint for it. The closest available signal is a member's **custom status / activity text**, which requires the privileged `GuildPresences` gateway intent (must be enabled in the Discord Developer Portal under Bot > Privileged Gateway Intents, or the bot fails to log in with "disallowed intents").

**Why:** The user asked for detection of a server link placed in a member's bio to auto-assign a role. Bio text is unreachable, so the feature was implemented against custom status/activity (`presenceUpdate` event) instead, with real-time updates, a join-time check, and a periodic sweep as a fallback for missed events.

**How to apply:** Any future "read a member's bio/profile text" request in this codebase should be redirected to custom status/activity detection, and the user should be told explicitly that real bio text isn't accessible — don't silently approximate without disclosure.
