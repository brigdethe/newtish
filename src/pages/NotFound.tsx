import { Button } from "../components/Button";
import { usePageMeta } from "../lib/usePageMeta";
import "./NotFound.css";

export default function NotFound() {
  usePageMeta(
    "Wrong floor | Tisha Hotel",
    "This floor does not exist. Step back into the lift and return to the lobby of Tisha Hotel in Asuaba, next to Adeiso.",
  );

  return (
    <section className="notfound">
      <meta name="robots" content="noindex" />
      <h1 className="notfound-title t-mega">Wrong floor</h1>
      <p className="notfound-text t-body">This floor does not exist. Step back in, the lift will take you down.</p>
      <Button to="/">Back to the lobby</Button>
    </section>
  );
}
