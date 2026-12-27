# Limoncello

A 1:1 TypeScript migration of the free Framer template [Limoncello](https://www.framer.com/marketplace/templates/limoncello/) by Mahmud Azimov, built with React and Vite.

## Run it

```
npm install
npm run dev
```

Then open http://localhost:5180. `npm run build` makes the finished site in `dist`.

## Change things

- **Photos:** replace a file in `public/images` (keep its name), then restart `npm run dev`. Smaller copies are made for you. `src/content/media.ts` lists which photo is used where.
- **Text, rooms, prices, articles:** the files in `src/content`.
- **Colours:** the top of `src/styles/base.css`. Text sizes are in `src/styles/type.css`.

## Forms

The booking and newsletter forms check what is typed but do not send it anywhere yet.

## Licence

The design belongs to Mahmud Azimov and is used under Framer's [Limited Commercial License](https://www.framer.com/legal/community-terms) (section 7.3.1). It may be used and changed in your own projects, including commercial ones. It may not be resold, shared as a template, or presented as your own original design.
