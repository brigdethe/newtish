# Tisha Hotel preloader

The opening uses inline **Tisha Hotel** vector lettering. During the final fullscreen image expansion, Hotel slides fully off the left edge and Tisha off the right edge. Both keep their size and opacity until they are offscreen. There is no shrinking or docking into a corner and no persistent top-left logo.

After the reveal, the ocean landing image now carries a Nord-style floating header: a text name and expandable menu, booking controls, direct-booking information, Guest Hub and guest support panels. It uses the page's existing Display font; no Nord/Copenhagen font is imported. The original agency navigation, social links, replay button, Sofia clock, headline, about text and scroll label remain removed. The earlier lettering and image-wipe stages, palette and WebGL cloth transition remain.

The header becomes visible and interactive only once the intro completes, and resets on replay. Its original type and panel sizes are restored. The expanded menu opens and closes smoothly, is bounded by the dynamic viewport height, and scrolls internally while the name bar and booking controls stay visible. Guest counts, date ranges, month navigation, keyboard date navigation, informational panels and a stay summary work locally. No live room inventory, reservation submission or account service is connected yet. `header.css`, `header.js` and `calendar.js` contain the header interface and date selection.

The landing image fills the viewport without an outer margin or rounded frame. Both the DOM image container and the WebGL cloth corners become square during the fullscreen expansion; the smaller preloader images retain their rounded corners.

Header panels share a short exit and eased expansion/entry transition, including menu, calendar, Guest Hub, support and detail views. The backdrop fades in and out; calendar months, selected dates and guest counts have subtle motion. New actions cancel previous transitions, and reduced-motion preferences disable these animations. The viewport height limits remain active.

The collapse now animates each panel's own height, padding and spacing while it remains in layout, and hides it only on completion. The two image wipes use explicit numeric reveal masks through `image-wipe.js`; the first WebGL layer is cleared at the second image's handoff. Transition lifecycle tests and actual GSAP mask tests are in `.tools/`; these do not replace browser visual verification.

Directly below the hero is the About section (`about.css`, `about.js`), with facts and contact details taken from https://www.tisha-hotel.com/about.html and `/contact.html`; the menu and footer "About Tisha" links lead to it. Next is a full-screen slider of the three room types (`tour.css`, `tour.js`); its text is in `index.html`. Its photos, names and prices come from https://www.tisha-hotel.com/rooms.html, with copies of the photos saved in `assets/` (`junior-room.jpg`, `standard-room.jpg`, `master-room.jpg`). Choosing dates from a slide carries that room type into the stay summary. Below it are the room selector (`rooms.css`, `rooms.js`) and the spaces section (`spaces.css`, `spaces.js`), a looping photo carousel with a short introduction and an Inquire Now button that opens the enquiry dialog. All photographs on the page are Tisha Hotel's own, saved in `assets/` from the ImageKit folder `tishaimages` as `hotel-*.jpg` and `*-room*.jpg`. After it, the white Discover panel (`focus.css`, `focus.js`) sets the headline behind the hotel. The hotel is `assets/tisha-night.jpg` cut out by `assets/tisha-night-mask.svg`, which is traced to that exact photograph, so a new photo needs a new mask. Scroll-triggered effects and button responses for the whole page live in `motion.css` and `motion.js`; removing those two lines from `index.html` turns them all off, and they never run for visitors who prefer reduced motion. Resizing the window no longer replays the introduction once it has finished.

Current local preview: http://127.0.0.1:4178/ (served from this directory). Press **R** to replay during development. The original ZIP in Downloads remains unchanged.

## Supplied recreation notes (historical, before branding and landing cleanup)


All scripts, fonts and images are local. Use the included local server for the full WebGL expansion; opening index.html directly may fall back to the ordinary DOM transition because browsers restrict local texture uploads.

For a local server, double-click `START.cmd` (Node.js required), or run `node server.cjs`, then visit http://127.0.0.1:4173.

Click **Replay intro**, click the logo, or press **R** to replay.

## What is reproduced

- Original SVG wordmarks, including the original path order and stagger from the end.
- Background #dcd9ce and lettering #232c29.
- The custom easing curve `M0,0 C0.7,0.05,0.15,0.95,1,1`.
- 0.75-second animation stages played at 1 / 0.85 speed (637.5 ms each).
- Image growth, alternating text positions, successive image wipes and fullscreen expansion.
- Original desktop 14vw image sizing, mobile 30vw sizing, 767px breakpoint, and matching lettering scale.
- Original display and monospace fonts, and the final hero typography.

The timeline runs for 4.794 seconds, after a 250 ms start delay and asset decoding. Real time from navigation depends on asset loading, as it does on the reference site. Fullscreen expansion occupies 663 ms. The final hero copy settles over 1.19 seconds.

## Intentional differences

This is a faithful recreation of the choreography and geometry, not a pixel-identical copy of the complete original.

- Three freely available Unsplash photographs replace the original award image, second project image, and showreel video.
- The cloth effect now uses the reference's WebGL2 renderer, 56 × 36 mesh, GLSL shaders, seeded wrinkle functions, edge lag, lighting, and texture crop calculation. The adapter supplies the free local photos.
- The final contact action is replaced by a replay action; navigation labels are presentation-only because the requested scope is the preloader.
- The Sofia clock uses the current time, and reduced-motion users see the final state immediately.
- Images decode before animation begins, avoiding blank frames on a cold load.

## Sources

Design, choreography, SVG wordmarks and font references: https://www.onioncreative.studio/

Free photo files (saved locally):
- https://images.unsplash.com/photo-1481627834876-b7833e8f5570 — library
- https://images.unsplash.com/photo-1487958449943-2429e8be8625 — architecture
- https://images.unsplash.com/photo-1518837695005-2083093ee35b — ocean
- Unsplash license: https://unsplash.com/license

Animation library: GSAP 3.14.2 and CustomEase, distributed with their license notices in `assets/`.

## Verification and fidelity ledger

Reference: live source in the in-app browser. Comparison images inspected with `view_image` as well as browser screenshots. Desktop checked at 1280 × 720; mobile checked at 390 × 844. No horizontal overflow, missing image assets, or browser console errors/warnings were observed. Logo replay was clicked and confirmed to restart the sequence. JavaScript syntax checks passed.

| Comparison | Result |
| --- | --- |
| Centered wordmarks | Same SVG geometry, widths, spacing and placement as the reference screenshots |
| Stagger and timing | Same path order, 40 ms stagger, 200 ms offset, easing, and playback multiplier |
| Image stages | Same 14vw/30vw frame dimensions, text destinations, wipe directions and zooms |
| Palette | Exact reference CSS colors |
| Typography | Fixed an uppercase inheritance error; matched source fonts, 51.072px desktop heading scale, 30px mobile heading, and mono tracking |
| Navigation spacing | Corrected vertical position after screenshot comparison |
| Image expansion revision | Replaced the approximate canvas renderer with the reference WebGL renderer. Corrected parent opacity so the flat image is fully hidden behind the warped image. Checked growth midpoint, fullscreen midpoint, mobile expansion, and final handoff; no console errors/warnings |
| Above-the-fold copy | Reference headline/about preserved; contact text intentionally replaced by Replay intro |
| Cloth and photography | Original deformation math and parameters retained; free photo substitutions remain |

The requested preloader's lettering, choreography, geometry, palette and source timing were faithfully checked against the reference. The substituted imagery remains a material visual difference. WebGL2 is required for the full deformation; an ordinary DOM transition is used when it is unavailable.
