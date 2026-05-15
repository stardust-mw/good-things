import Link from "next/link";
import styles from "./page.module.css";
import { getGoodThings } from "@/lib/notionGoodThings";
import { GoodThingsBrowser } from "@/components/ui";

export const dynamic = "force-dynamic";

function buildCategories(items: Awaited<ReturnType<typeof getGoodThings>>) {
  const labels = Array.from(new Set(items.map((item) => item.category).filter(Boolean)));

  return [
    { code: "00", label: "ALL" },
    ...labels.map((label, index) => ({
      code: String(index + 1).padStart(2, "0"),
      label,
    })),
  ];
}

export default async function Home() {
  const items = await getGoodThings();
  const categories = buildCategories(items);

  return (
    <main className={styles.page}>
      <GoodThingsBrowser
        bodyClassName={styles.body}
        categories={categories}
        categoriesClassName={styles.categories}
        categoryCodeClassName={styles.categoryCode}
        categoryLinkClassName={styles.categoryLink}
        categoryListClassName={styles.categoryList}
        categoryNameClassName={styles.categoryName}
        gridClassName={styles.grid}
        headerClassName={styles.header}
        items={items}
        logo={(
          <Link className={styles.logo} href="/" aria-label="Good Things home">
            <span>GO</span>
            <span className={styles.logoBlink}>:</span>
            <span>OD</span>
          </Link>
        )}
      />
    </main>
  );
}
