# Urooj Ahmad — Portfolio

A 3D space-themed portfolio built with React, TypeScript, Vite, Tailwind CSS, React Router and Three.js (React Three Fiber).

```sh
npm install
npm run dev     # development
npm run build   # production build in dist/
```

Pages: `/`, `/about`, `/skills`, `/projects`, `/projects/:slug` and `/contact`. When hosting `dist/`, configure the server to fall back to `index.html` for these routes (on Netlify add a `_redirects` rule: `/* /index.html 200`).

The soft ambient background music is generated in the browser with the Web Audio API (`src/components/MusicToggle.tsx`), so no audio file is needed. It only starts when the visitor presses the music button.

Portfolio content lives in `src/data/portfolio.ts`. Project screenshots in `src/assets/shots.ts` were captured from the deployed projects and from the interfaces in the GitHub repositories.

The previous Mars Walk project is preserved in `mars-walk-archive/`.

Technology logos: [Devicon](https://devicon.dev) (MIT License).
