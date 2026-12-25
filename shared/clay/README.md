# Sculpted things

The small pictures of things in the apps are drawn as layers of flat colour with the kit in
`shared/drawn.tsx`, then sculpted here into clay objects with one light from the upper left.

- The layers are in each app's `drawn/` folder and are not part of the app itself; only the finished pictures
  are (`clay/*.webp`, 320 px).
- After changing or adding one: `PYTHON=<python> node shared/clay/make.mjs <module.ts> <export> <out folder> [key ...]`.
  The Python needs `numpy`, `scipy`, `pillow` and `skia-python`.
- A layer's third part (`1`) marks a detail: it hardly rises and casts a small shadow. Ellipses (`o`) swell into
  balls, boxes (`r`) into cushions with round edges, anything else into something in between.
