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
- **Note** – the stored unit: start, length, pitch, velocity, muted. The step grid, the piano roll and the song playlist are only different views of notes (concept and look close to FL Studio, but recognisably its own).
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
- **Hosting**: one Node process under one address; the backend also delivers the built frontend. API and WebSocket lie under `/api`, the login under `/auth` (see `docs/Hosting.md`)
- **Bruno** for testing the API, usable directly in VS Code (`bruno/`)

## Design

Close to FL Studio, recognisably its own: one dark screen like a DAW. A toolbar on top in FL's order: first row back, logo, menu bar, PAT/SONG, Für mich / Für alle, tempo and a time display (bar:beat:step) as dark displays with red digits, people on the right; second row the room's name, window buttons and the pattern picker (below lg one row, picker up), a sound browser on the left (click plays a sound, + or drag adds it as a track; below lg it opens over the window), and a workspace with floating windows as in FL Studio: Channel Rack, Piano Roll (C2–C7 with a drawn keyboard, opens around C4) and Playlist (lane heads, clips with a name strip in the placer's colour and a note preview). Windows start maximised in their place (playlist and channel rack open, rack in front); they move by the title bar when floating, resize at edges and corners, switch maximised/floating (double click) and close; the window in front is the active one, whose keys work anywhere; F5/F6/F7 and the window buttons in the toolbar toggle them, Alt+F8 the browser, whose width can be dragged. Layout is personal (kept in the browser). Below 1024 px a window fills the workspace and its title bar switches between them like tabs. A German menu bar (Datei, Bearbeiten, Hinzufügen, Patterns, Ansicht, Hilfe) reaches every feature and shows its key; below lg it is one Menü button. Pads are 32 px (44 px for touch), in groups of four with every other beat tinted; set pads glow in the owner's colour. Phones only in landscape; upright, the room shows a rotate hint. The overview is a dense list like a DAW browser. Logo: drum pads in a grid of 3 × 4, the lit ones form a C; along the C each person colour appears twice, side by side. Then the name. Type: Archivo, narrow and heavy in capitals only for titles; small and plain inside the device; Martian Mono only for numbers and notes. Each person has a colour; ownership, suggestions and presence must be readable without text – but never through colour alone (also shape, initials, dashed outlines). No emojis in the UI, only icons.

## Scope until the deadline (22 January)

1. Safe core: rooms, track ownership, step sequencer with stock kits, own sound uploads, live sync, lock, suggestions
2. If time allows: song mode (playlist), box mode (one device plays sound, others control silently)
3. Later: microphone recording

## Status

Stage 1 done: rooms with drum style templates, step grid with synthesized stock drums, personal playback, live sync of notes and tempo, presence. Stage 2 done: claiming, locking and releasing tracks; suggestions on locked tracks that the owner hears first, then accepts or rejects. Stage 3 done: playing for everyone by silent majority (proposal with countdown, objection, stop for everyone, personal opt-out), synchronized over a server clock; late joiners come in at the right step. Stage 4 done: adding tracks (name, sound, length) and changing the sound of one's own track; uploading own sounds (up to 50 MB and 3 min), which every client loads in the background; a new hit on a track cuts off the previous one. The safe core is complete. Melodic stock sounds (piano from Salamander Grand Piano samples, CC BY 3.0; synth lead and pad, synthesized) with a piano roll: chords, suggestions per pitch. Patterns and the song playlist done: pattern tabs (add, copy, rename, length, delete), step tool per track and pattern, release per track or whole pattern, playlist (place, drag, remove, grows), PAT/SONG playback, playing a pattern or the song for everyone. The look close to FL Studio is done (see Design). Working like FL Studio (agreed with the lecturers), step 1 done: the piano roll with note lengths, dragging, resizing, selection, copy/paste, velocity lane. Step 2 done: the channel rack with painting steps (left drag sets, right drag clears), mute light with solo on right click, volume and pan knobs per track (owner only, stored), channel menu (rename with F2, change sound, clone, delete). Step 3 done: floating windows, menu bar, browser width. Step 4 done: the playlist like FL (place and drag on, Shift copies, right edge sets a clip's length – longer repeats the pattern, right drag erases, Ctrl selects, Ctrl+A/B, Delete, start marker on the bar numbers, Ctrl/Alt + wheel zoom). Pattern list inside the playlist window on the left, like FL's picker (width draggable, can be hidden): every pattern with creator colour and visitors; click works on it, the arrow opens it to show each track with notes as a mini line, dragging places it in the playlist; the picker in the toolbar stays. Piano roll zoom done (Ctrl/Alt + wheel, kept per browser). Playlist lanes like FL ("Spur N", a light that mutes the lane for me, lower edge drags the lane height), dark clips with the placer's colour only in the name strip, clips can be muted for everyone. Playlist tools like FL (pen P, brush B paints the pattern again and again, delete D, mute T, select E, zoom Z; right button always removes) and an overview strip (drag the frame to scroll, its ends to zoom). Header like FL (PAT/SONG first, time display). Track length by dragging the grip behind a channel row's last step (1–64, preview while dragging, double click 16). Playlist look refined like FL: clips preview their notes by pitch and length, the overview shows clips in the placer's colour, faint beat lines when zoomed in. Shortcuts like FL done: Space plays/stops for me, L switches PAT/SONG, F4 new pattern, Ctrl+Z / Ctrl+Shift+Z (Ctrl+Y) undo and redo only one's own notes and clips, one gesture per step; a change someone else made since is skipped with a hint. Help → Tastenkürzel lists every key and gesture. More FL keys: number pad +/− switch patterns, Ctrl+C/X/V in the playlist (pasted at the start marker) and Ctrl+X in the piano roll, in the channel rack ↑/↓ select a track, Alt+↑/↓ move it (the order belongs to everyone), Alt+Delete deletes one's own. The piano roll has the playlist's tools (P, B, D, T, E, Z); T mutes notes for everyone (notes.muted). No Ctrl+Q: notes always sit on steps. The piano roll reaches one bar past the end of the track; a note there makes the track longer (to the end of that bar, up to 64 steps), as in FL.
