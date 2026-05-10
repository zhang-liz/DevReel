# DevReel

DevReel is an MVP for an AI DevRel and product marketing video producer. It turns a company URL into a branded motion-graphics video led by a configured HeyGen avatar.

## MVP Flow

1. Enter a company or product URL.
2. Analyze the site with Tavily and lightweight AI synthesis.
3. Infer product, messaging, and brand signals.
4. Generate three one-minute demo video ideas.
5. Select an idea and draft a DevRel-style avatar intro script.
6. Send the script to HeyGen using an avatar configured in `.env.local`.
7. Compose the avatar with Arize-inspired motion graphics into a branded final video.

## Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

FFmpeg must be available on your machine:

```bash
ffmpeg -version
```

## Environment

- `TAVILY_API_KEY`: Required for URL extraction.
- `OPENAI_API_KEY`: Required for structured AI generation.
- `OPENAI_MODEL`: Defaults to `gpt-4.1-mini`.
- `HEYGEN_API_KEY`: Required for avatar video generation.
- `HEYGEN_AVATAR_ID`: Required avatar id from HeyGen.
- `HEYGEN_AVATAR_IDS`: Optional comma-separated avatar ids; the first is used when `HEYGEN_AVATAR_ID` is empty.
- `HEYGEN_VOICE_ID`: Required voice id from HeyGen.
- `UPLOAD_DIR`: Local upload directory, defaults to `storage/uploads`.
- `RENDER_DIR`: Local render output directory, defaults to `public/renders`.

## MVP Limits

This version is intentionally simple. It does not include auth, cloud storage, job queues, browser automation, automated screen recording, advanced motion graphics, or multi-user project persistence.
