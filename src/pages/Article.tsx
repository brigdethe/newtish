import { Link, useParams } from "react-router-dom";
import { BookingCta } from "../components/BookingCta";
import { LocationText } from "../components/LocationText";
import { articles, type Article as JournalArticle, type Block } from "../content/journal";
import { photo } from "../lib/photo";
import { usePageMeta } from "../lib/usePageMeta";
import NotFound from "./NotFound";
import "./Article.css";

/** How wide the photo is shown at each screen size. */
const photoSizes =
  "(min-width: 1200px) min(100vw - 128px, 1320px), (min-width: 810px) and (max-width: 1199.98px) min(100vw - 80px, 1320px), (max-width: 809.98px) min(100vw - 48px, 1320px)";

export default function Article() {
  const { slug } = useParams();
  const article = articles.find((entry) => entry.slug === slug);
  return article ? <ArticleView article={article} /> : <NotFound />;
}

function ArticleView({ article }: { article: JournalArticle }) {
  const { title, topic, summary, cover, body } = article;
  usePageMeta(`${title} | Tisha Hotel`, summary);

  return (
    <article>
      <header className="article-header">
        <p className="article-date t-small">{topic}</p>
        <h1 className="article-title t-h1">{title}</h1>
      </header>
      <div className="article-cover">
        <img className="article-photo" {...photo(cover, photoSizes)} alt={`${title}, from the Tisha Hotel guide`} decoding="async" />
      </div>
      <div className="article-body">
        <div className="article-rich">
          {body.map((block, index) => <BodyBlock key={index} block={block} />)}
        </div>
      </div>
      <BookingCta />
    </article>
  );
}

function BodyBlock({ block }: { block: Block }) {
  switch (block.type) {
    case "h2":
      return <h2 className="t-h3">{block.text}</h2>;
    case "link-p":
      return <p className="t-body">{block.text}<Link to={block.to}>{block.linkText}</Link>{block.after}</p>;
    case "p":
      return <p className="t-body"><LocationText>{block.text}</LocationText></p>;
  }
}
