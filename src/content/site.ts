import { media } from "./media";

export const site = {
  name: "Tisha Hotel",
  nav: [
    { label: "Rooms", to: "/rooms" },
    { label: "Comforts", to: "/experiences" },
    { label: "Gallery", to: "/gallery" },
    { label: "Guide", to: "/journal" },
  ],
  phone: { label: "+233 24 170 3838", href: "tel:+233241703838" },
  secondPhone: { label: "+233 24 749 1908", href: "tel:+233247491908" },
  whatsapp: "https://wa.me/233241703838",
  map: "https://maps.google.com/?q=Tisha+Hotel+Asuaba",
};

export interface Floor { button: string; name: string; caption: string; image: string }
export const floors: Floor[] = [
  { button: "0", name: "Tisha Hotel", caption: "A comfortable hotel in Asuaba, next to Adeiso. Press a floor.", image: media.liftLobby },
  { button: "1", name: "Rooms", caption: "Junior Suite, Standard Room and Master Room.", image: media.tishaMasterRoom },
  { button: "2", name: "Comfort", caption: "Free WiFi, DStv and a well-stocked minibar.", image: media.tishaStandardRoom },
  { button: "3", name: "Care", caption: "Someone at the front desk, day and night.", image: media.tishaReception },
  { button: "4", name: "Security", caption: "24-hour security, CCTV and power that stays on.", image: media.tishaNight },
];

export const postcards = [media.tishaJuniorRoom, media.tishaMasterRoom, media.tishaChandelier, media.tishaReception, media.tishaNight, media.liftLobby];

export interface Note { quote: string; name: string; stay: string }
/** The hotel's own words, signed by the hotel. Replace with real guest reviews when there are some. */
export const notes: Note[] = [
  { quote: "In the heart of Asuaba, luxury meets comfort and security. Escape to elegance and experience a stay beyond expectations.", name: "Tisha Hotel", stay: "Asuaba, next to Adeiso" },
  { quote: "The ease of being at home, and someone at the front desk whenever you need them.", name: "Tisha Hotel", stay: "Reception, day and night" },
  { quote: "A warm welcome. A memorable stay. Your home away from home.", name: "Tisha Hotel", stay: "Every guest, every stay" },
];

export const dining = [
  { title: "The minibar", text: "Well stocked and waiting, a few steps from your bed.", image: media.tishaMasterRoom },
  { title: "Evenings in", text: "DStv, free WiFi and a tranquil night in a comfortable room.", image: media.tishaStandardRoom },
  { title: "Slow starts", text: "Check-out is at 12:00 PM, so there is no need to hurry.", image: media.tishaRoomSide },
];
