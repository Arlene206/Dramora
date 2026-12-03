# Dramora Web

A separate React browser product for 果幕 · Dramora. It does not render or embed Flutter widgets. Flutter remains the Android/iOS client and the reference for upstream API contracts.

## Stack

- React + TypeScript + Vite
- React Router for shareable URLs and browser history
- TanStack Query for remote data and cache lifecycle
- HTMLVideoElement + hls.js for browser playback
- Same-origin \`/__proxy\` when deployed behind \`Arlene206/hggo-web\`

## Development

\`\`\`sh
cd webapp
npm install
npm run dev
npm run typecheck
npm test
npm run build
\`\`\`

Create a \`.env\` from \`.env.example\`. GitHub Pages calls the configured Huangguo source directly. The N1 gateway build sets \`VITE_HG_WEB_PROXY_ENABLED=true\`; API, artwork and media then use the gateway's same-origin proxy.

## Routes

- \`/\` — home
- \`/discover\` — catalog
- \`/ranking\` — hot, recommended and potential rankings
- \`/search?q=...\` — searchable catalog
- \`/video/:id\` — shareable work detail and episode list
- \`/watch/:id/:episode\` — browser video player

Temporary playback URLs are requested on demand and are not persisted. Account tokens are added only to API routes that require them, never to playback routes.