import { media } from "./media";

interface ImageFraming { objectPosition?: string; objectFit?: "cover" | "contain" }
export interface Experience extends ImageFraming { title: string; when: string; text: string; image: string; alt: string }

/** Order used on the Comforts page. */
export const experiences: Experience[] = [
  { title: "Free WiFi", when: "In every room", text: "Stay in touch, stream or get some work done, at no extra charge.", image: media.tishaJuniorRoom, alt: "Junior Suite at Tisha Hotel" },
  { title: "DStv", when: "Every evening", text: "Settle in with something good to watch at the end of the day.", image: media.tishaStandardRoom, alt: "Television and furnishings in a Tisha Hotel room" },
  { title: "A stocked minibar", when: "In your room", text: "Something cold is only ever a few steps away.", image: media.tishaMasterRoom, alt: "Master Room with a minibar refrigerator at Tisha Hotel", objectPosition: "left center" },
  { title: "Cool, quiet nights", when: "Air conditioning", text: "Set the room the way you like it and sleep well.", image: media.tishaStandardRoomFront, alt: "Air-conditioned Standard Room at Tisha Hotel" },
  { title: "A bathroom of your own", when: "In every room", text: "Private in every room, and deluxe in the Master Room.", image: media.tishaRoomSide, alt: "Interior of a Tisha Hotel guest room" },
  { title: "Power that stays on", when: "24 hours", text: "An uninterrupted supply, so your evening carries on as planned.", image: media.tishaNight, alt: "Tisha Hotel illuminated at night" },
  { title: "Someone at the desk", when: "24/7", text: "Reception never closes, whatever time you arrive or need a hand.", image: media.tishaReception, alt: "Reception desk at Tisha Hotel" },
  { title: "Help on WhatsApp", when: "Any time", text: "Send us a message for a quick answer before or during your stay.", image: media.tishaLogo, alt: "Tisha Hotel logo", objectFit: "contain" },
  { title: "Eyes on the door", when: "Day and night", text: "24-hour security and CCTV, so you can rest easy.", image: media.tishaHotelSideNight, alt: "Illuminated exterior walkway at Tisha Hotel" },
];

export interface ShutterWindow extends ImageFraming { title: string; image: string; alt: string; tall?: boolean }

/** Order and sizes used by the shutters on the home page. */
export const shutterWindows: ShutterWindow[] = [
  { title: "Free WiFi", image: media.tishaJuniorRoom, alt: "Junior Suite at Tisha Hotel" },
  { title: "DStv", image: media.tishaStandardRoom, alt: "Television and furnishings in a Tisha Hotel room", tall: true },
  { title: "A stocked minibar", image: media.tishaMasterRoom, alt: "Master Room with a minibar refrigerator at Tisha Hotel", objectPosition: "left center" },
  { title: "Cool, quiet nights", image: media.tishaStandardRoomFront, alt: "Air-conditioned Standard Room at Tisha Hotel" },
  { title: "Power that stays on", image: media.tishaNight, alt: "Tisha Hotel illuminated at night", tall: true },
  { title: "Eyes on the door", image: media.tishaHotelSideNight, alt: "Illuminated exterior walkway at Tisha Hotel", tall: true },
  { title: "A bathroom of your own", image: media.tishaRoomSide, alt: "Interior of a Tisha Hotel guest room" },
  { title: "Someone at the desk", image: media.tishaReception, alt: "Reception desk at Tisha Hotel" },
  { title: "Help on WhatsApp", image: media.tishaLogo, alt: "Tisha Hotel logo", objectFit: "contain" },
];
