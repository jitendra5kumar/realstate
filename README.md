# Homevilla

Interactive 3D real estate site for the Solenne Bay development. Next.js (App Router), React Three Fiber, GSAP, Framer Motion and Tailwind CSS.

```bash
npm install
cp .env.example .env.local   # then fill it in
npm run dev
```

## Before launch

- `src/data/site.ts`: brand, phone, email and address are placeholders.
- `src/data/properties.ts`, `tower.ts`, `project.ts`: sample listings, availability, prices, dates and amenities.
- `LEAD_WEBHOOK_URL`: enquiries are posted here as JSON. In development without it they are written to `.data/leads.jsonl`. In production without it the form shows an error and offers WhatsApp, so no enquiry is silently lost.
- `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_WHATSAPP_NUMBER`: set both, then rebuild.
- `public/images`: stock photography. Replace with photos of the actual properties.

## How it fits together

| Folder | Holds |
| --- | --- |
| `src/data` | Content and measurements. `city.ts` draws the 3D city, the 3D location model and the SVG map. Journey routes and times are in `project.ts` (`travel`). `plans.ts` draws both the floor plans and the walkable apartment. |
| `src/three` | Shared 3D kit: geometry builder, façade glass shader, towers, trees, water, sky, canvas wrapper. |
| `src/components/scenes` | The five scenes: hero, city, tower, apartment, location. |
| `src/components/sections` | Page sections in HTML, with the scenes placed behind them. |

The opening loader (`SiteLoader`) waits only for the hero scene. The other scenes then load one after another in the background, in page order (queue in `src/lib/warmup.ts`); one that scrolls near jumps ahead. Scenes stay mounted and pause off screen. A link deep into the page (`/#location`) skips the loader and loads that section first. On a very slow connection the loader lifts after 30 s and loading continues behind it. On low-end devices only the hero is preloaded; the other scenes load just before they scroll into view and are released after. The still images are only shown without WebGL (the location section shows the SVG map instead). If you change how a scene looks, re-capture its still in `public/posters`. The gallery imports its images, so their URLs change with their content and browsers never keep an old copy.

## Using your own building model

Export a GLB in metres with its base at y = 0, compress it with `npx @gltf-transform/cli optimize in.glb out.glb --compress meshopt --texture-compress webp`, put it in `public/models`, and render it with `useGLTF` in place of `<Building make={() => solenneTower()} />`. Keep `TOWER` in `src/data/tower.ts` in step with its floor heights so floor selection still lines up.
