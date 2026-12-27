import { media } from "./media";

export type Block =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  /** Paragraph that ends in a link: `text` + linked `linkText` + `after`. */
  | { type: "link-p"; text: string; linkText: string; to: string; after: string };

export interface Article { slug: string; title: string; topic: string; summary: string; cover: string; body: Block[] }

export const articles: Article[] = [
  { slug: "planning-your-stay", title: "Planning your stay", topic: "Start here", cover: media.tishaMasterRoom,
    summary: "Choosing a room, when to arrive and what is waiting for you.",
    body: [
      { type: "p", text: "Tisha Hotel is in Asuaba, next to Adeiso. This page covers the things guests ask us most, so you can plan your stay in a few minutes." },
      { type: "h2", text: "Choose your room" },
      { type: "p", text: "There are three to choose from. The Junior Suite is GH₵350 a night and suits two adults and a child. The Standard Room is GH₵380 a night. The Master Room is GH₵450 a night, with a king-size bed and a seating area." },
      { type: "h2", text: "Know your times" },
      { type: "p", text: "Check-in is from 2:00 PM and check-out is by 12:00 PM. Reception is open day and night, so call us if you expect to arrive late." },
      { type: "h2", text: "Pack a little lighter" },
      { type: "p", text: "Your room has air conditioning, free WiFi, a television, a minibar and a private bathroom. The power supply is uninterrupted, so you can leave the spare batteries at home." },
      { type: "h2", text: "Talk to us" },
      { type: "p", text: "Call +233 24 170 3838 or +233 24 749 1908, or send a message on WhatsApp for a quick answer." },
      { type: "link-p", text: "When you know your dates, ", linkText: "request your room here", to: "/book", after: "." },
    ] },
  { slug: "finding-tisha-hotel", title: "Finding Tisha Hotel", topic: "Getting here", cover: media.tishaHotelDayNative,
    summary: "We are in Asuaba, next to Adeiso. Here is how to reach the door.",
    body: [
      { type: "p", text: "We are in Asuaba, next to Adeiso." },
      { type: "p", text: "The easiest way to find us is by our Ghana Post address, GW-2338-8629. You can also search for Tisha Hotel Asuaba on Google Maps, or use the map link at the bottom of any page." },
      { type: "p", text: "If you get lost on the way, call +233 24 170 3838. Reception is open day and night, and someone will guide you in." },
    ] },
  { slug: "checking-in-and-out", title: "Checking in and out", topic: "On the day", cover: media.tishaReception,
    summary: "From 2:00 PM on the day you arrive, by 12:00 PM on the day you leave.",
    body: [
      { type: "p", text: "Check-in starts at 2:00 PM and check-out is by 12:00 PM." },
      { type: "p", text: "Reception is open 24 hours a day, seven days a week, so there is always someone to welcome you and hand you your key." },
      { type: "p", text: "Need a different time? Call us before you travel and ask what is possible on the day." },
    ] },
  { slug: "our-three-rooms", title: "Our three rooms, compared", topic: "Rooms", cover: media.tishaStandardRoomFront,
    summary: "Junior Suite, Standard Room or Master Room: which one is yours?",
    body: [
      { type: "p", text: "The Junior Suite, at GH₵350 a night, has a double bed, DStv, a private bathroom and a minibar. It is suitable for two adults and one child." },
      { type: "p", text: "The Standard Room, at GH₵380 a night, has a double bed, a flat-screen TV and a private bathroom, with all the essentials for a pleasant stay." },
      { type: "p", text: "The Master Room, at GH₵450 a night, gives you the most space: a king-size bed, a 50-inch Smart TV, a deluxe bathroom, a seating area and a minibar." },
    ] },
  { slug: "safe-and-sound", title: "Safe and sound", topic: "Security", cover: media.tishaHotelSideNight,
    summary: "24-hour security and CCTV, so you can switch off.",
    body: [
      { type: "p", text: "A good night starts with feeling safe." },
      { type: "p", text: "Tisha Hotel has security and CCTV surveillance 24 hours a day, every day of the year, and the front desk is never left empty." },
      { type: "p", text: "If anything worries you during your stay, at any hour, speak to reception or call +233 24 170 3838." },
    ] },
  { slug: "power-wifi-and-dstv", title: "Power, WiFi and DStv", topic: "In your room", cover: media.tishaStandardRoom,
    summary: "Three things we make sure you never have to think about.",
    body: [
      { type: "p", text: "The hotel has a 24-hour power supply, so the lights, the air conditioning and your phone charger keep going." },
      { type: "p", text: "WiFi is free for every guest, whether you are working, calling home or catching up on a series." },
      { type: "p", text: "When you would rather do nothing at all, there is DStv." },
    ] },
  { slug: "families-and-teams", title: "Coming with family or a team", topic: "Groups", cover: media.tishaJuniorRoom,
    summary: "One room or several, tell us who is coming and we will help you choose.",
    body: [
      { type: "p", text: "The Junior Suite is our choice for small families: it suits two adults and one child." },
      { type: "p", text: "For a larger family or a team, you can book several rooms together. Tell us how many people are coming and we will help you work out which rooms you need." },
      { type: "p", text: "It is quickest to arrange by phone or WhatsApp, on +233 24 170 3838." },
    ] },
];
