import { useLayoutEffect } from "react";
import { Route, Routes, useLocation, useNavigationType } from "react-router-dom";
import { Footer } from "./components/Footer";
import { Nav } from "./components/Nav";
import Article from "./pages/Article";
import Book from "./pages/Book";
import Experiences from "./pages/Experiences";
import Gallery from "./pages/Gallery";
import Home from "./pages/Home";
import Journal from "./pages/Journal";
import NotFound from "./pages/NotFound";
import Room from "./pages/Room";
import Rooms from "./pages/Rooms";
import Weddings from "./pages/Weddings";

export function App() {
  const { pathname, key } = useLocation();
  const navigation = useNavigationType();
  // Every clicked link opens at the top, even one to the current page. Back, forward and reload ("POP")
  // are left alone so the browser returns to where the visitor was.
  useLayoutEffect(() => { if (navigation !== "POP") window.scrollTo(0, 0); }, [key, navigation]);
  // Clear the loading classes set in index.html: the intro is on screen now, and entrances take 1.2s.
  useLayoutEffect(() => {
    document.documentElement.classList.remove("intro-first");
    let timer = 0;
    const settle = () => { timer = window.setTimeout(() => document.documentElement.classList.remove("loading"), 1500); };
    if (document.readyState === "complete") settle();
    else window.addEventListener("load", settle, { once: true });
    return () => { window.removeEventListener("load", settle); window.clearTimeout(timer); };
  }, []);
  return (
    <>
      <Nav />
      <main key={pathname}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/rooms" element={<Rooms />} />
          <Route path="/rooms/:slug" element={<Room />} />
          <Route path="/experiences" element={<Experiences />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/journal" element={<Journal />} />
          <Route path="/journal/:slug" element={<Article />} />
          <Route path="/book" element={<Book />} />
          <Route path="/groups" element={<Weddings />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
