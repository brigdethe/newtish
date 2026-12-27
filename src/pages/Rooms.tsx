import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { BookingCta } from "../components/BookingCta";
import { PageIntro } from "../components/PageIntro";
import { Reveal } from "../components/Reveal";
import { rooms, type Room } from "../content/rooms";
import { photo } from "../lib/photo";
import { usePageMeta } from "../lib/usePageMeta";
import "./Rooms.css";

const cardSizes = "(min-width: 1200px) calc((min(100vw - 128px, 1320px) - 40px) / 2), (min-width: 810px) calc((min(100vw - 80px, 1320px) - 24px) / 2), calc(100vw - 48px)";

export default function Rooms() {
  usePageMeta(
    "Rooms | Tisha Hotel",
    "Rooms at Tisha Hotel in Asuaba, next to Adeiso: Junior Suite, Standard Room and Master Room from GH₵350 a night, with air conditioning, free WiFi and a private bathroom.",
  );
  return (
    <>
      <PageIntro
        title="Three rooms, one warm welcome"
        intro="Every room has air conditioning, free WiFi and a private bathroom."
      />
      <section className="rooms">
        <div className="rooms-grid">
          {rooms.map((room) => (
            <Reveal key={room.slug} className="rooms-cell" amount={0.2}>
              <RoomCard room={room} />
            </Reveal>
          ))}
        </div>
      </section>
      <BookingCta />
    </>
  );
}

function RoomCard({ room }: { room: Room }) {
  return (
    <Link className="rooms-card" to={`/rooms/${room.slug}`}>
      <div className="rooms-card-frame">
        {/* Zooms in slowly; leaves on Motion's quicker default spring, as in the original. */}
        <motion.div
          className="rooms-card-photo"
          whileHover={{ scale: 1.05, transition: { type: "spring", bounce: 0, duration: 1 } }}
        >
          <img {...photo(room.cover, cardSizes)} alt={`${room.name} at Tisha Hotel in Asuaba`} decoding="async" />
        </motion.div>
      </div>
      <div className="rooms-card-row">
        <h3 className="t-h4">{room.name}</h3>
        <p className="t-body rooms-card-price">{room.price}</p>
      </div>
      <p className="t-small">{room.summary}</p>
    </Link>
  );
}
