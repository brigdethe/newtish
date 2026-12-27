import { media } from "./media";

export interface Room {
  slug: string; name: string; price: string; bed: string; television: string; bathroom: string;
  summary: string; cover: string; gallery: string[];
}

export const roomStory = {
  first: "Air conditioning and free WiFi are included, the power supply is uninterrupted, and security and CCTV run 24 hours a day.",
  second: "Check-in is from 2:00 PM and check-out is by 12:00 PM. Reception is open day and night, so someone is always there when you need them.",
};

/** The three room types guests can book. */
export const roomTypes = ["Junior Suite", "Standard Room", "Master Room"];

/** Six pages: one for each room type, and one for each kind of guest it suits. Keep names under 14 letters so they fit on phones. */
export const rooms: Room[] = [
  { slug: "junior-suite", name: "Junior Suite", price: "GH₵350", bed: "Double bed", television: "DStv", bathroom: "Private",
    summary: "Cozy and convenient, with space for two adults and a child.",
    cover: media.tishaJuniorRoom, gallery: [] },
  { slug: "standard-room", name: "Standard Room", price: "GH₵380", bed: "Double bed", television: "Flat-screen TV", bathroom: "Private",
    summary: "A comfortable room with all the essentials for a pleasant stay.",
    cover: media.tishaStandardRoomFront, gallery: [media.tishaStandardRoom, media.tishaRoomSide] },
  { slug: "master-room", name: "Master Room", price: "GH₵450", bed: "King-size bed", television: "50-inch Smart TV", bathroom: "Deluxe",
    summary: "Extra space and comfort, with a king-size bed and a seating area.",
    cover: media.tishaMasterRoom, gallery: [media.tishaMasterRoomAlternate] },
  { slug: "for-families", name: "For families", price: "GH₵350", bed: "Double bed", television: "DStv", bathroom: "Private",
    summary: "The Junior Suite suits two adults and a child, with a double bed, DStv and a minibar.",
    cover: media.tishaJuniorRoom, gallery: [] },
  { slug: "for-couples", name: "For couples", price: "GH₵380", bed: "Double bed", television: "Flat-screen TV", bathroom: "Private",
    summary: "The Standard Room has a double bed, a flat-screen TV and a private bathroom.",
    cover: media.tishaStandardRoomFront, gallery: [media.tishaStandardRoom, media.tishaRoomSide] },
  { slug: "extra-space", name: "Extra space", price: "GH₵450", bed: "King-size bed", television: "50-inch Smart TV", bathroom: "Deluxe",
    summary: "The Master Room has a king-size bed, a seating area and a 50-inch Smart TV.",
    cover: media.tishaMasterRoom, gallery: [media.tishaMasterRoomAlternate] },
];
