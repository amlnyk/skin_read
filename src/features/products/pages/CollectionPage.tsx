import { Header, Icon } from '@/ui';
import { useBack } from '@/lib/useBack';
import { Link } from 'react-router-dom';
import { t } from '@/i18n';
import { needsComposition } from '@/logic/analyze';
import { useAppStore } from '@/store';
import type { Product } from '@/types';
import { ProductThumb } from '../components/ProductThumb';
import styles from '../styles/products.module.css';

const dayOf = (iso: string) =>
  new Date(iso).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' });

/** Newest day first; inside a day the saved order stays. */
function byDay(products: readonly Product[]): [string, Product[]][] {
  const days = new Map<string, Product[]>();
  for (const product of [...products].sort((a, b) =>
    b.addedAt.slice(0, 10).localeCompare(a.addedAt.slice(0, 10)),
  )) {
    const day = dayOf(product.addedAt);
    days.set(day, [...(days.get(day) ?? []), product]);
  }
  return [...days];
}

// "Мої засоби": the collection, grouped by the day of adding. A product with only a name has the status "Потрібен склад".
export function CollectionPage() {
  const goBack = useBack('/scan');
  const products = useAppStore((state) => state.products);

  return (
    <section className={styles.page}>
      <Header back={{ onClick: goBack, label: t('common.back') }} />
      <h1 className="display-l">{t('products.title')}</h1>
      <Link to="/care/products/new" className={styles.linkButton}>
        {t('products.add')}
      </Link>
      {products.length === 0 ? <p>{t('products.empty')}</p> : null}
      {byDay(products).map(([day, items]) => (
        <section key={day} className={styles.section} aria-label={day}>
          <h2 className="caps">{day}</h2>
          <ul className={styles.list}>
            {items.map((product) => (
              <li key={product.id}>
                <div className={styles.row}>
                  <ProductThumb productId={product.id} />
                  <div className={styles.rowText}>
                    {/* the link covers the whole card; the brand stays plain text */}
                    <Link to={`/care/products/${product.id}`} className={styles.rowName}>
                      {product.name}
                    </Link>
                    {product.brand ? <span>{product.brand}</span> : null}
                    <span>{t(`category.${product.category}`)}</span>
                    {needsComposition(product) ? (
                      <span className={styles.tag}>{t('products.needsComposition')}</span>
                    ) : null}
                  </div>
                  <Icon name="next" size={20} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </section>
  );
}
