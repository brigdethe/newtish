import { useParams } from "react-router-dom";
import { Button } from "../components/Button";
import { Fact } from "../components/Fact";
import { roomStory, rooms, type Room as RoomContent } from "../content/rooms";
import { photo } from "../lib/photo";
import { usePageMeta } from "../lib/usePageMeta";
import NotFound from "./NotFound";
import "./Room.css";

const gallerySizes = "(min-width: 1200px) calc((min(100vw - 128px, 1320px) - 40px) / 3), (min-width: 810px) calc((min(100vw - 80px, 1320px) - 20px) / 2), calc(100vw - 48px)";

export default function Room() {
  const { slug } = useParams();
  const room = rooms.find((candidate) => candidate.slug === slug);
  return room ? <RoomPage room={room} /> : <NotFound />;
}

function RoomPage({ room }: { room: RoomContent }) {
  usePageMeta(`${room.name} | Tisha Hotel`, room.summary);
  return (
    <>
      <header className="room-cover">
        <img className="room-cover-photo" {...photo(room.cover, "100vw")} alt={`${room.name} at Tisha Hotel in Asuaba`} decoding="async" />
        <div className="room-cover-shade" />
        <h1 className="t-h1 room-cover-title">{room.name}</h1>
        <p className="t-body room-cover-summary">{room.summary}</p>
        <Button to="/book" variant="book" className="room-cover-book">Book this room</Button>
      </header>

      <section className="room-facts">
        <div className="room-facts-row">
          <Fact label="Per night" value={room.price} />
          <Fact label="Bed" value={room.bed} />
          <Fact label="Television" value={room.television} />
          <Fact label="Bathroom" value={room.bathroom} />
        </div>
      </section>

      <section className="room-story">
        <div className="room-story-text">
          <p className="t-body">{`${room.summary} ${roomStory.first}`}</p>
          <p className="t-body">{roomStory.second}</p>
        </div>
      </section>

      {room.gallery.length > 0 && <section className="room-gallery">
        <div className="room-gallery-grid">
          {room.gallery.map((src) => (
            <div key={src} className="room-gallery-photo">
              <img {...photo(src, gallerySizes)} alt={`Another view of the ${room.name} at Tisha Hotel`} loading="lazy" decoding="async" />
            </div>
          ))}
        </div>
      </section>}

      <section className="room-cta">
        <h2 className="t-h2 room-cta-title">Shall we keep it for you?</h2>
        <Button to="/book" variant="book">Request this room</Button>
      </section>
    </>
  );
}
