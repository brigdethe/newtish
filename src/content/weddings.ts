import { media } from "./media";

export interface WeddingMoment { title: string; note: string; image: string }
export interface WeddingFact { label: string; value: string }

export const weddings = {
  meta: {
    title: "Families and teams | Tisha Hotel",
    description: "Rooms for families, larger families and teams at Tisha Hotel in Asuaba, next to Adeiso. Tell us who is coming and we will help you choose.",
  },
  intro: {
    title: "Rooms for everyone you bring",
    text: "One room or several, for a couple, a family or a whole team.",
  },
  moments: {
    title: "Tell us who is coming",
    text: "We will help you work out which rooms you need.",
    cards: [
      { title: "Single or couple", note: "A Standard Room, or a Master Room for more space", image: media.tishaStandardRoomFront },
      { title: "Family", note: "A Junior Suite, for two adults and a child", image: media.tishaJuniorRoom },
      { title: "Larger family or team", note: "Several rooms, booked together", image: media.tishaHotelDayNative },
    ] satisfies WeddingMoment[],
  },
  longTable: {
    title: "Together",
    text: "One call, and we will help you plan rooms for the whole group.",
    image: media.tishaReception,
  },
  weekend: {
    title: "Good to know",
    text: "The basics for any booking. The rest we can talk through.",
    facts: [
      { label: "Rooms from", value: "GH₵350 a night" },
      { label: "Check-in", value: "From 2:00 PM" },
      { label: "Check-out", value: "By 12:00 PM" },
      { label: "Reception", value: "Day and night" },
    ] satisfies WeddingFact[],
  },
  callToAction: { title: "Shall we keep your rooms for you?", button: "Request your rooms" },
};
