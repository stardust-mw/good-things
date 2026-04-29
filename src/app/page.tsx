import Link from "next/link";
import styles from "./page.module.css";
import { Input } from "@/components/ui";

const items = [
  { letter: "A", title: "Good Thing Alpha" },
  { letter: "B", title: "Good Thing Beta" },
  { letter: "C", title: "Good Thing Cipher" },
  { letter: "D", title: "Good Thing Delta" },
  { letter: "B", title: "Good Thing Beacon" },
  { letter: "D", title: "Good Thing Drift" },
  { letter: "A", title: "Good Thing Atlas" },
  { letter: "C", title: "Good Thing Circuit" },
  { letter: "D", title: "Good Thing Dawn" },
  { letter: "A", title: "Good Thing Alloy" },
  { letter: "C", title: "Good Thing Current" },
  { letter: "B", title: "Good Thing Bloom" },
];

const categories = [
  { code: "00", label: "ALL", count: 48 },
  { code: "01", label: "OBJECTS", count: 12 },
  { code: "02", label: "ARCHIVE", count: 9 },
  { code: "03", label: "SIGNALS", count: 7 },
  { code: "04", label: "NOTES", count: 6 },
  { code: "05", label: "TOOLS", count: 5 },
  { code: "06", label: "PLACES", count: 4 },
  { code: "07", label: "STUDIES", count: 5 },
];

export default function Home() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.logo} href="/" aria-label="Good Things home">
          <span>GO</span>
          <span className={styles.logoBlink}>:</span>
          <span>OD</span>
        </Link>
        <form className={styles.search} role="search">
          <Input
            autoComplete="off"
            id="site-search"
            isBlink={false}
            label="SEARCH"
            name="q"
            placeholder="A B C D"
            type="search"
          />
        </form>
      </header>

      <div className={styles.body}>
        <aside className={styles.categories} aria-label="Categories">
          <nav className={styles.categoryList}>
            {categories.map((category, index) => (
              <a
                aria-current={index === 0 ? "page" : undefined}
                className={styles.categoryLink}
                href="#"
                key={category.label}
              >
                <span className={styles.categoryName}>
                  <span className={styles.categoryCode}>{category.code}</span>
                  <span>{category.label}</span>
                </span>
                <span className={styles.categoryCount}>[{category.count}]</span>
              </a>
            ))}
          </nav>
        </aside>

        <section className={styles.grid} aria-label="Good things grid">
          {items.map((item) => (
            <article className={styles.card} key={item.title}>
              <div className={styles.visual} aria-hidden="true">
                {item.letter}
              </div>
              <footer className={styles.meta}>
                <div>
                  <h2 className={styles.title}>{item.title}</h2>
                </div>
                <span className={styles.arrow} aria-hidden="true">
                  →
                </span>
              </footer>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
