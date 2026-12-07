import { useBack } from '@/lib/useBack';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { t } from '@/i18n';
import { useServices } from '@/lib/services';
import { compositionText, ingredientName, markReaction, needsComposition } from '@/logic/analyze';
import { detachProduct } from '@/logic/routine';
import { useAppStore, useAppStoreApi } from '@/store';
import type { DeclaredConcentration, ParsedIngredient, Product } from '@/types';
import {
  Header,
  Button,
  Card as Block,
  Chip,
  Modal,
  StatusStamp,
  Tag,
  Icon,
  IngredientSheet,
} from '@/ui';
import { AddToRoutine } from '../components/AddToRoutine';
import { ProductPhoto } from '../components/ProductPhoto';
import { CompositionBuilder } from '../components/CompositionBuilder';
import styles from '../styles/products.module.css';

export function ProductPage() {
  const goBack = useBack('/care/products');
  const { id } = useParams();
  const product = useAppStore((state) => state.products.find((entry) => entry.id === id));
  if (!product) {
    return (
      <section className={styles.page}>
        <Header back={{ onClick: goBack, label: t('common.back') }} />
        <p role="status">{t('products.notFound')}</p>
      </section>
    );
  }
  return <Card product={product} />;
}

// A label often writes names in capitals; short codes (PEG-7, EDTA) stay as they are.
const readable = (raw: string) =>
  raw === raw.toUpperCase()
    ? raw.replace(/[^\s/()-]{4,}/g, (word) =>
        word === 'EDTA' ? word : word.charAt(0) + word.slice(1).toLowerCase(),
      )
    : raw;

const dateOf = (iso: string) => new Date(iso).toLocaleDateString('uk-UA');

// The card of a product: what is known about it (and what is not), the reaction button, and
// the way to check it. Nothing is invented: with no composition the card says so.
function Card({ product }: { product: Product }) {
  const goBack = useBack('/care/products');
  const { content, clock } = useServices();
  const store = useAppStoreApi();
  const profile = useAppStore((state) => state.profile);
  const bundle = content.bundle;
  const [marking, setMarking] = useState(false);
  const [chosen, setChosen] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const [draft, setDraft] = useState<ParsedIngredient[]>([]);
  const [declared, setDeclared] = useState<DeclaredConcentration[]>([]);
  const [adding, setAdding] = useState(false);
  const [opened, setOpened] = useState<{ id: string | null; title: string } | null>(null);
  const scans = useAppStore((state) => state.scans);
  const inRoutine = useAppStore((state) =>
    state.routine.some((entry) => entry.steps.some((step) => step.productId === product.id)),
  );

  const removeFromRoutine = () => {
    const { routine, actions } = store.getState();
    for (const entry of routine) {
      const next = detachProduct(entry, product.id);
      if (next !== entry) actions.routine.update(entry.id, { steps: next.steps });
    }
    // the card no longer says when the product is used
    actions.products.update(product.id, { slot: undefined, frequency: undefined });
  };
  const lastScan = scans
    .filter((scan) => scan.productSnapshot.id === product.id)
    .sort((a, b) => b.checkedAt.localeCompare(a.checkedAt))[0];

  const name = (id: string) => ingredientName(id, bundle.ingredients);
  const missing = needsComposition(product);

  const suspects = [
    ...new Set(
      product.ingredients
        .filter(
          (item) => item.ingredientId !== null && item.confirmed && item.matchType !== 'unknown',
        )
        .map((item) => item.ingredientId as string),
    ),
  ];

  const saveReaction = () => {
    if (!profile) return;
    const { actions, careSetup } = store.getState();
    const result = markReaction(profile, product, chosen, new Date(clock.now()).toISOString());
    actions.profile.set(result.profile);
    actions.products.update(product.id, { userReactions: result.product.userReactions });
    // the routine was built for the old profile: marking an ingredient does not make it stale
    if (
      careSetup.builtForRevision === profile.revision &&
      result.profile.revision !== profile.revision
    ) {
      actions.careSetup.update({ builtForRevision: result.profile.revision });
    }
    setMarking(false);
    setChosen([]);
    setDone(true);
  };

  const saveComposition = () => {
    if (draft.length === 0) return;
    store.getState().actions.products.update(product.id, {
      inciRaw: compositionText(draft),
      ingredients: draft,
      compositionSource: 'pasted',
      ...(declared.length > 0 ? { declaredConcentrations: declared } : {}),
    });
  };

  return (
    <section className={styles.page}>
      <ProductPhoto productId={product.id} onBack={goBack} />
      {product.brand ? <span className="caps">{product.brand}</span> : null}
      <span className="caps">{t(`category.${product.category}`)}</span>
      <h1 className="display-l">{product.name}</h1>
      {missing ? <p className={styles.tag}>{t('products.needsComposition')}</p> : null}
      {lastScan ? (
        <Link to={`/scan/result/${lastScan.id}`} className={styles.verdict}>
          <StatusStamp status={lastScan.status} label={t(`scan.stamp.${lastScan.status}`)} />
        </Link>
      ) : null}

      <Block>
        <dl className={styles.facts}>
          <div className={styles.fact}>
            <dt>{t('products.sourceLabel')}</dt>
            <dd>{t(`products.source.${product.compositionSource}`)}</dd>
          </div>
          <div className={styles.fact}>
            <dt>{t('products.addedLabel')}</dt>
            <dd>{dateOf(product.addedAt)}</dd>
          </div>
          {product.slot ? (
            <div className={styles.fact}>
              <dt>{t('products.slotLabel')}</dt>
              <dd>{product.slot === 'am' ? t('products.slotAm') : t('products.slotPm')}</dd>
            </div>
          ) : null}
          {product.frequency ? (
            <div className={styles.fact}>
              <dt>{t('products.frequencyLabel')}</dt>
              <dd>{t(`frequency.${product.frequency}`)}</dd>
            </div>
          ) : null}
        </dl>
      </Block>

      <Block title={t('products.compositionTitle')} tone="ink">
        {missing ? (
          <>
            <p>{t('products.compositionUnknown')}</p>
            <h3>{t('products.addComposition')}</h3>
            <CompositionBuilder
              mode="paste"
              content={bundle}
              items={draft}
              onChange={(next, concentrations) => {
                setDraft(next);
                if (concentrations) setDeclared(concentrations);
              }}
            />
            <Button variant="secondary" disabled={draft.length === 0} onClick={saveComposition}>
              {t('products.save')}
            </Button>
          </>
        ) : (
          <>
            <ol className={styles.composition}>
              {product.ingredients.map((item) => {
                const title = item.ingredientId ? name(item.ingredientId) : readable(item.raw);
                // every row looks the same: it opens the explanation, a mark sits under it
                return (
                  <li key={item.position}>
                    <button
                      type="button"
                      className={styles.component}
                      onClick={() => setOpened({ id: item.ingredientId, title })}
                    >
                      <span>{title}</span>
                      <Icon name="next" size={20} />
                    </button>
                    {item.matchType === 'unknown' ? <Tag>{t('scan.how.unknown')}</Tag> : null}
                    {item.matchType === 'fuzzy' && !item.confirmed ? (
                      <Tag>{t('scan.how.fuzzy')}</Tag>
                    ) : null}
                  </li>
                );
              })}
            </ol>
            <p className={styles.hint}>
              {(product.declaredConcentrations ?? []).length > 0
                ? t('products.concentrationsDeclared', {
                    list: (product.declaredConcentrations ?? [])
                      .map((entry) => entry.raw)
                      .join(', '),
                  })
                : t('products.concentrationsUnknown')}
            </p>
          </>
        )}
      </Block>

      {product.userReactions.length > 0 ? (
        <section className={styles.section} aria-label={t('products.reactionsTitle')}>
          <h2>{t('products.reactionsTitle')}</h2>
          <ul>
            {product.userReactions.map((reaction, index) => (
              <li key={`${index}-${reaction.at}`}>
                {t('products.reactionEntry', {
                  date: dateOf(reaction.at),
                  names: reaction.note
                    .split(', ')
                    .filter((part) => part !== '')
                    .map(name)
                    .join(', '),
                })}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {done ? <p role="status">{t('products.reactionDone')}</p> : null}

      <div className={styles.actions}>
        {/* one button in one place, with two states */}
        {inRoutine ? (
          <Button variant="secondary" onClick={removeFromRoutine}>
            {t('products.removeFromRoutine')}
          </Button>
        ) : !missing ? (
          <Button onClick={() => setAdding(true)}>{t('scan.addToRoutine')}</Button>
        ) : null}
        {!missing ? (
          <Link to={`/scan/check/${product.id}`} className={styles.outline}>
            {t('products.check')}
          </Link>
        ) : null}
        <Button variant="secondary" disabled={!profile || missing} onClick={() => setMarking(true)}>
          {t('products.reactionButton')}
        </Button>
      </div>

      {adding ? (
        <AddToRoutine
          product={product}
          risky={lastScan?.status === 'personal_warnings'}
          onClose={() => setAdding(false)}
        />
      ) : null}

      {opened ? (
        <IngredientSheet
          ingredient={bundle.ingredients.find((entry) => entry.id === opened.id) ?? null}
          fallbackName={opened.title}
          matchLabel={null}
          // "for you" is said only when the product was checked for this profile
          personal={
            lastScan
              ? lastScan.warnings.some(
                  (warning) =>
                    [
                      'personal_restriction',
                      'doctor_note',
                      'ingredient_caution',
                      'preference_mismatch',
                    ].includes(warning.kind) &&
                    opened.id !== null &&
                    warning.ingredientIds.includes(opened.id),
                )
              : null
          }
          onClose={() => setOpened(null)}
        />
      ) : null}

      {marking ? (
        <Modal
          title={t('products.reactionTitle')}
          onClose={() => setMarking(false)}
          actions={
            <>
              <Button disabled={chosen.length === 0} onClick={saveReaction}>
                {t('products.reactionSave')}
              </Button>
              <Button variant="text" onClick={() => setMarking(false)}>
                {t('products.cancel')}
              </Button>
            </>
          }
        >
          <p className={styles.hint}>{t('products.reactionHint')}</p>
          {suspects.length === 0 ? <p>{t('products.reactionNone')}</p> : null}
          {suspects.map((id) => (
            <Chip
              key={id}
              kind="checkbox"
              name="suspect"
              value={id}
              label={name(id)}
              selected={chosen.includes(id)}
              onChange={() =>
                setChosen((current) =>
                  current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id],
                )
              }
            />
          ))}
        </Modal>
      ) : null}
    </section>
  );
}
