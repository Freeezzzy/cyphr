# Context

## Project

**Cyphr** – a collaborative beat maker in the browser. 2–4 people build beats together in a shared room, in real time. It is the individual final project of the course "Computational Thinking 4" (HfG Schwäbisch Gmünd) and starts from the course's Miro clone (stand V_07), which already has login, rooms (boards), middleware and live WebSockets.

What makes Cyphr different from other online beat makers: **ownership, suggestions and majority votes**, visible through each person's colour.

### Core rule

Whoever owns something decides; everyone else suggests. What belongs to everyone is decided by majority.

### Concepts

- **Room** – a shared session. Members are linked via `room_members`. A new room starts from a drum style template (tracks, basic pattern, tempo) or empty.
- **Track** – one instrument line (e.g. Kick, Snare, Bass). A track is free (grey) or owned by one person. Free tracks can be claimed with one click; members can also add their own tracks.
- **Protected track** – a claimed track is locked per pattern: in every pattern it starts locked, and changes by others become **suggestions** ("ghost notes": dashed, can be previewed) that the owner accepts or rejects with one click. The owner can release one track in one pattern (track menu) or all of their tracks in a whole pattern (pattern picker); then everyone edits directly, and the last change wins.
- **Pattern** – a part of the song that is placed in the playlist (e.g. "Drums", "Melodie"). Tracks belong to the room and are the same in every pattern; notes belong to a pattern. Each track has its own length in steps per pattern (1–64, set with the step tool at the end of its row; 16 in a new pattern; polymeter, e.g. hi-hat 12 steps). A pattern is 1–16 bars long: as long as its content, or longer if set. Everyone may create, rename, duplicate and delete patterns; a pattern has the color of whoever created it. Everyone chooses for themselves which pattern they edit; initials show who is where.
- **Note** – the stored unit: start, length, pitch, velocity. The step grid, the piano roll and the song playlist are only different views of notes (concept and look close to FL Studio, but recognisably its own).
- **Song** – the playlist: pattern clips on lanes, snapped to bars. Everyone edits it live; a clip has the color of whoever placed it. At least 12 lanes, and it grows by itself in bars and lanes; fixed zoom (about 24 bars visible). A room from a template starts with its pattern "Drums" in lane 1, bar 1. Playback has a PAT/SONG switch; global play in PAT mode plays the pattern of whoever proposed it.
- **Tempo / swing** – controlled by the host; others can suggest a value.
- **Playback** – personal play (everyone listens alone, chooses pattern or song) and global play (everyone hears the same thing in sync). Global play is started by silent majority: a proposal with a countdown applies unless the majority objects.
- **Sounds** – built-in stock drum kits are the default; the app is fully usable without uploads. Members can additionally upload their own sounds (Supabase Storage, one folder per room); every client loads them automatically in the background. The uploader owns the sound.

### Playback principle

Every client plays audio locally (Web Audio). Only the pattern data is synchronised, never the sound.

## Technical Setup

- **Monorepo** based on **npm workspaces**
- **Nuxt** as the framework for the web application (`frontend/`)
- **Tailwind CSS** with **shadcn-vue** for styling and UI components
- **Hono** on Node.js as the backend API (`backend/`)
- **WebSockets** (`@hono/node-ws`) for live changes, presence and votes in a room
- **Supabase** (PostgreSQL) as the database; only the backend talks to it, via the Data API
- **Supabase Auth** (Google) for login; tokens live in cookies set by the backend
- **Supabase Storage** for uploaded sounds (private bucket `sounds`, served to members through the backend)
- **Web Audio API** for playback in the browser
- **Bruno** for testing the API, usable directly in VS Code (`bruno/`)

## Design

Dark room, light device: the grid sits on a bone-coloured faceplate with black rubber pads, a red LED row for the playhead and a dark display with red digits for the tempo. Type: Archivo, narrow and heavy in capitals for headlines (like a party flyer), wide small capitals for labels printed on the device; Martian Mono only for numbers and notes. Each person has a colour; ownership, suggestions and presence must be readable without text – but never through colour alone (also shape, initials, dashed outlines). No emojis in the UI, only icons. Touch targets ≥ 44 px; the grid must work on a phone.

## Scope until the deadline (22 January)

1. Safe core: rooms, track ownership, step sequencer with stock kits, own sound uploads, live sync, lock, suggestions
2. If time allows: song mode (playlist), box mode (one device plays sound, others control silently)
3. Later: microphone recording

## Status

Stage 1 done: rooms with drum style templates, step grid with synthesized stock drums, personal playback, live sync of notes and tempo, presence. Stage 2 done: claiming, locking and releasing tracks; suggestions on locked tracks that the owner hears first, then accepts or rejects. Stage 3 done: playing for everyone by silent majority (proposal with countdown, objection, stop for everyone, personal opt-out), synchronized over a server clock; late joiners come in at the right step. Stage 4 done: adding tracks (name, sound, length) and changing the sound of one's own track; uploading own sounds (up to 50 MB and 3 min), which every client loads in the background; a new hit on a track cuts off the previous one. The safe core is complete. Melodic stock sounds (piano from Salamander Grand Piano samples, CC BY 3.0; synth lead and pad, synthesized) with a mini piano roll: one octave at a time, chords, suggestions per pitch. Patterns and the song playlist done: pattern tabs (add, copy, rename, length, delete), step tool per track and pattern, release per track or whole pattern, playlist (place, drag, remove, grows), PAT/SONG playback, playing a pattern or the song for everyone. Next: a look close to FL Studio: toolbar on top, sound browser on the left, channel rack / piano roll / playlist as tabs, logo for now a synth knob whose ring is a C in the four person colors.
