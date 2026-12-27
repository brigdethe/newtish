import { BookingSection } from "../components/BookingSection";
import { LocationText } from "../components/LocationText";
import { Reveal } from "../components/Reveal";
import { faq } from "../content/faq";
import { usePageMeta } from "../lib/usePageMeta";
import "./Book.css";

export default function Book() {
  usePageMeta(
    "Book a room | Tisha Hotel",
    "Request your room at Tisha Hotel in Asuaba, next to Adeiso. Tell us your dates, or call +233 24 170 3838 at any time.",
  );
  return (
    <>
      <BookingSection narrowForm />
      <section className="book-faq">
        <h2 className="t-h2 book-faq-title">Before you pack</h2>
        <div className="book-faq-list">
          {faq.map(({ question, answer }) => (
            <Reveal className="book-faq-item" amount={0.2} key={question}>
              <h3 className="t-h4">{question}</h3>
              <p className="t-body book-faq-answer"><LocationText>{answer}</LocationText></p>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
