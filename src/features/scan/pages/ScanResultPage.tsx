import { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useBack } from '@/lib/useBack';
import { disclaimer } from '@/content';
import { t } from '@/i18n';
import { getScanTarget, setScanTarget } from '@/lib/scanTarget';
import { usePhoto, useServices } from '@/lib/services';
import { ingredientName } from '@/logic/analyze';
import { attachProduct, canAttach, setStepProduct } from '@/logic/routine';
import { frequencySchema } from '@/schemas';
import { useAppStore, useAppStoreApi } from '@/store';
import type { Frequency, ParsedIngredient, Product, ScanResult, Slot } from '@/types';
import {
  Button,
  Card,
  EmptyState,
  Header,
  Icon,
  IngredientSheet,
  MedicalDisclaimer,
  PhotoPreview,
  Pill,
  Segmented,
  Sheet,
  StatusStamp,
  Tag,
  type Tone,
} from '@/ui';
import { ObservationList } from '../components/ObservationList';
import type { DescribeContext } from '../utils/describe';
import { useChecks } from '../hooks/useChecks';
import { shortDay } from '../utils/dates';
import { goalLabel, namesOf } from '../utils/labels';
import styles from '../styles/scan.module.css';

const WHY_TONE: Record<ScanResult['status'], Tone> = {
  may_fit: 'eucalyptus',
  caution: 'apricot',
  personal_warnings: 'ink',
  insufficient_info: 'lavender',
};

// Back from a result: a fresh check goes to the scanner (the paste/review steps are done), an
// old one opened from the history or a product returns to where the person came from.
function useResultBack(): () => void {
  const navigate = useNavigate();
  const location = useLocation();
  const fresh = (location.state as { fresh?: boolean } | null)?.fresh === true;
  const back = useBack('/scan');
  return fresh ? () => navigate('/scan', { replace: true }) : back;
}

export function ScanResultPage() {
  const { id } = useParams();
  const goBack = useResultBack();
  const scan = useAppStore((state) => state.scans.find((entry) => entry.id === id));
  if (!scan) {
    return (
      <section className={styles.page}>
        <Header back={{ onClick: goBack, label: t('scan.back') }} label={t('scan.resultLabel')} />
        <EmptyState title={t('scan.notFound')} />
      </section>
    );
  }
  return <ResultView scan={scan} />;
}

// The result of one check: the status in words and with an icon, what was found and why,
// what is missing, and what to do next. The screen only shows what the logic returned.
function ResultView({ scan }: { scan: ScanResult }) {
  const { content } = useServices();
  const bundle = content.bundle;
  const navigate = useNavigate();
  const goBack = useResultBack();
  const profile = useAppStore((state) => state.profile);
  const products = useAppStore((state) => state.products);
  const { check } = useChecks();
  const [routineOpen, setRoutineOpen] = useState(false);
  const [openIngredient, setOpenIngredient] = useState<string | null>(null);

  const context: DescribeContext = { content: bundle, profile, products };
  const of = (...kinds: string[]) =>
    scan.warnings.filter((warning) => kinds.includes(warning.kind));

  const old = profile !== null && scan.profileRevision !== profile.revision;
  const product = scan.productSnapshot;
  const photo = usePhoto(product.id);

  const recheck = () => {
    const result = check(product);
    if (result) navigate(`/scan/result/${result.id}`);
  };

  // The whole recognised composition, in label order, each component once.
  const keyComponents = [
    ...new Map(
      scan.matched
        .filter((item) => item.confirmed && item.ingredientId !== null)
        .map((item) => [item.ingredientId as string, item] as const),
    ).values(),
  ];
  // Components named in the personal warnings are marked in the list.
  const personalIds = new Set(
    of('personal_restriction', 'doctor_note', 'ingredient_caution', 'preference_mismatch').flatMap(
      (warning) => warning.ingredientIds,
    ),
  );
  const openCard = bundle.ingredients.find((entry) => entry.id === openIngredient) ?? null;
  const possible = scan.matched.filter((item) => !item.confirmed);

  const observations = [
    ...of('personal_restriction', 'doctor_note', 'ingredient_caution'),
    ...of('conflict'),
    ...of('duplicate_active'),
    ...of('preference_mismatch'),
  ];
  // An exact name or a known synonym needs no mark; only a guessed one is called out.
  const matchOf = (id: string) => {
    const item = product.ingredients.find((entry) => entry.ingredientId === id);
    return item?.matchType === 'fuzzy'
      ? t(`scan.match.${howKey(item.matchType, item.confirmed)}`)
      : null;
  };

  return (
    <section className={styles.page}>
      <Header back={{ onClick: goBack, label: t('scan.back') }} label={t('scan.resultLabel')} />
      <span className="caps">
        {`${t(`category.${product.category}`)} · ${shortDay(scan.checkedAt)}`}
      </span>
      <h1 className="display-l">{product.name}</h1>
      <div className={styles.stamp}>
        <StatusStamp status={scan.status} label={t(`scan.stamp.${scan.status}`)} />
      </div>
      {/* The "why" card explains the status itself, so the sentence is only for results without it. */}
      {observations.length === 0 ? (
        <p className={styles.text}>{t(`scan.status.${scan.status}.text`)}</p>
      ) : null}

      {photo.url ? (
        <PhotoPreview
          src={photo.url}
          alt={t('photo.alt')}
          removeLabel={t('photo.remove')}
          onRemove={() => void photo.remove()}
        />
      ) : null}

      {old ? (
        <Card title={t('scan.oldBannerTitle')} tone="lavender" variant="dashed">
          <p className={styles.text}>{t('scan.oldBannerText')}</p>
          <Button variant="secondary" onClick={recheck}>
            {t('scan.recheck')}
          </Button>
        </Card>
      ) : null}

      {observations.length > 0 ? (
        <Card title={t('scan.whyTitle')} tone={WHY_TONE[scan.status]}>
          <ObservationList
            title={t('scan.personalTitle')}
            observations={of('personal_restriction', 'doctor_note', 'ingredient_caution')}
            context={context}
          />
          <ObservationList
            title={t('scan.conflictsTitle')}
            observations={of('conflict')}
            context={context}
          />
          <ObservationList
            title={t('scan.duplicatesTitle')}
            observations={of('duplicate_active')}
            context={context}
          />
          <ObservationList
            title={t('scan.wishTitle')}
            observations={of('preference_mismatch')}
            context={context}
          />
        </Card>
      ) : null}

      {scan.benefits.length > 0 ? (
        <Card title={t('scan.benefitsTitle')} tone="eucalyptus">
          <p className={styles.small}>{t('scan.benefitsHint')}</p>
          <ul className={styles.bullets}>
            {scan.benefits.map((benefit) => (
              <li key={`${benefit.ingredientId}-${benefit.goal}`}>
                {t('scan.benefitLine', {
                  name: ingredientName(benefit.ingredientId, bundle.ingredients),
                  goal: goalLabel(bundle, benefit.goal),
                })}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card title={t('scan.compositionCard')} tone="ink">
        {keyComponents.length === 0 ? (
          <p className={styles.text}>{t('scan.keyEmpty')}</p>
        ) : (
          <p className={styles.small}>{t('scan.keyHint')}</p>
        )}
        <ul className={styles.components}>
          {keyComponents.map((item) => {
            const id = item.ingredientId as string;
            const personal = personalIds.has(id);
            return (
              <li key={id}>
                <button
                  type="button"
                  className={styles.component}
                  onClick={() => setOpenIngredient(id)}
                >
                  <span className={styles.componentName}>
                    {ingredientName(id, bundle.ingredients)}
                    {personal ? (
                      <span className={styles.personalLine}>
                        <Icon name="alert" size={14} />
                        {t('scan.personalTag')}
                      </span>
                    ) : null}
                  </span>
                  {matchOf(id) ? <Tag>{matchOf(id)}</Tag> : null}
                  <Icon name="next" size={20} />
                </button>
              </li>
            );
          })}
        </ul>
        {product.ingredients.length > 0 ? (
          <details className={styles.details}>
            <summary className="caps">
              {t('scan.compositionAll', { count: product.ingredients.length })}
            </summary>
            <ol>
              {product.ingredients.map((item) => (
                <li key={item.position}>
                  {t('scan.fullLine', {
                    position: item.position,
                    raw: item.raw,
                    how: t(`scan.how.${howKey(item.matchType, item.confirmed)}`),
                  })}
                </li>
              ))}
            </ol>
          </details>
        ) : null}
      </Card>

      {possible.length + scan.unknown.length + scan.insufficientInfo.length > 0 ? (
        <Card title={t('scan.unknownCard')} tone="ink" variant="dashed">
          {possible.length > 0 ? (
            <ul className={styles.bullets} aria-label={t('scan.possibleTitle')}>
              {possible.map((item) => (
                <li key={item.position}>
                  {t('scan.possibleLine', {
                    raw: item.raw,
                    name: item.ingredientId ? namesOf([item.ingredientId], bundle) : item.raw,
                  })}
                </li>
              ))}
            </ul>
          ) : null}
          {scan.unknown.length > 0 ? (
            <p className={styles.small}>
              {`${t('scan.unknownCount', { count: scan.unknown.length })} ${scan.unknown.join(', ')}`}
            </p>
          ) : null}
          <ul className={styles.bullets} aria-label={t('scan.missingTitle')}>
            {scan.insufficientInfo
              // The lists above already say what is unrecognised or only a possible match.
              .filter(
                (entry) => entry.key !== 'unrecognized_items' && entry.key !== 'possible_matches',
              )
              .map((entry) => (
                <li key={entry.id}>{limitText(entry.key)}</li>
              ))}
          </ul>
        </Card>
      ) : null}

      <MedicalDisclaimer text={disclaimer.text} />

      <section className={styles.footer} aria-label={t('scan.actionsTitle')}>
        <p className={styles.small}>{t('scan.actionsHint')}</p>
        <Button
          fullWidth
          onClick={() => setRoutineOpen(true)}
          disabled={product.ingredients.length === 0}
        >
          {t('scan.addToRoutine')}
        </Button>
        <SaveButton product={product} />
        <Button fullWidth variant="secondary" onClick={() => navigate('/scan/paste')}>
          {t('scan.checkAnother')}
        </Button>
        <Button fullWidth variant="text" onClick={() => navigate('/scan')}>
          {t('scan.decline')}
        </Button>
      </section>

      {routineOpen ? (
        <RoutineSheet
          product={product}
          risky={scan.status === 'personal_warnings'}
          onClose={() => setRoutineOpen(false)}
        />
      ) : null}
      {openIngredient ? (
        <IngredientSheet
          ingredient={openCard}
          fallbackName={ingredientName(openIngredient, bundle.ingredients)}
          matchLabel={matchOf(openIngredient)}
          personal={personalIds.has(openIngredient)}
          onClose={() => setOpenIngredient(null)}
        />
      ) : null}
    </section>
  );
}

function howKey(matchType: ParsedIngredient['matchType'], confirmed: boolean) {
  if (matchType === 'fuzzy') return confirmed ? 'fuzzyConfirmed' : 'fuzzy';
  return matchType;
}

function limitText(key: string | null): string {
  switch (key) {
    case 'no_composition':
      return t('scan.limit.no_composition');
    case 'low_coverage':
      return t('scan.limit.low_coverage');
    case 'concentrations_unknown':
      return t('scan.limit.concentrations_unknown');
    case 'concentrations_declared':
      return t('scan.limit.concentrations_declared');
    default:
      return t('scan.limit.no_guarantee');
  }
}

/** Puts the product into the collection (if it is not there yet). */
function useSaveProduct() {
  const store = useAppStoreApi();
  return (product: Product, patch: Partial<Product> = {}) => {
    const { actions, products } = store.getState();
    if (products.some((entry) => entry.id === product.id)) {
      if (Object.keys(patch).length > 0) actions.products.update(product.id, patch);
    } else {
      actions.products.add({ ...product, ...patch });
    }
  };
}

// One button, two states: filled while the product is not in "my products", outlined once it is
// (then it opens the product card).
function SaveButton({ product }: { product: Product }) {
  const save = useSaveProduct();
  const navigate = useNavigate();
  const saved = useAppStore((state) => state.products.some((entry) => entry.id === product.id));
  return saved ? (
    <Button fullWidth variant="secondary" onClick={() => navigate(`/care/products/${product.id}`)}>
      {t('scan.savedButton')}
    </Button>
  ) : (
    <Button fullWidth onClick={() => save(product)}>
      {t('scan.saveForLater')}
    </Button>
  );
}

// Figma 21 «Додати в рутину»: morning or evening and how often. The logic decides which step
// the product fills; nothing else in the routine changes.
function RoutineSheet({
  product,
  risky,
  onClose,
}: {
  product: Product;
  /** The check found personal warnings: ask once more before adding. */
  risky: boolean;
  onClose: () => void;
}) {
  const { ids } = useServices();
  const store = useAppStoreApi();
  const save = useSaveProduct();
  const navigate = useNavigate();
  // Opened from a routine step: its time of day is preselected and "Done" returns to the diary.
  const [target] = useState(getScanTarget);
  const [slot, setSlot] = useState<Slot>(target?.slot ?? 'am');
  const [frequency, setFrequency] = useState<Frequency>('daily');
  const [message, setMessage] = useState<'done' | 'cannot' | 'none' | null>(null);
  const [confirming, setConfirming] = useState(false);

  const add = () => {
    if (risky && !confirming) {
      setConfirming(true);
      return;
    }
    const { routine, actions } = store.getState();
    const stepId = getScanTarget()?.stepId;
    const target = routine.find((entry) => entry.slot === slot);
    if (!target) {
      setMessage('none');
      return;
    }
    const replaced = target.steps.some((step) => step.id === stepId) ? stepId : undefined;
    if (!canAttach(target, product)) {
      setMessage('cannot');
      return;
    }
    save(product, { slot, frequency });
    actions.routine.update(target.id, {
      steps: replaced
        ? setStepProduct(target, replaced, product.id).steps
        : attachProduct(target, product, `user-${ids.next()}`, frequency).steps,
    });
    setScanTarget(null);
    setMessage('done');
  };

  return (
    <Sheet
      title={t('scan.whereAdd')}
      titleStyle="accent"
      onClose={onClose}
      closeLabel={t('scan.cancel')}
      footer={
        <>
          {message === 'done' ? (
            <Button fullWidth onClick={() => (target ? navigate('/') : onClose())}>
              {t('scan.routineDone')}
            </Button>
          ) : (
            <>
              <Button fullWidth onClick={add}>
                {confirming ? t('scan.routineAddAnyway') : t('scan.routineAdd')}
              </Button>
              <Button fullWidth variant="text" onClick={onClose}>
                {confirming ? t('scan.routineDontAdd') : t('products.cancel')}
              </Button>
            </>
          )}
        </>
      }
    >
      <Segmented
        label={t('scan.routineSlot')}
        name="add-slot"
        value={slot}
        onChange={setSlot}
        options={[
          { value: 'am', label: t('products.slotAm') },
          { value: 'pm', label: t('products.slotPm') },
        ]}
      />
      <span className="caps" id="add-frequency">
        {t('scan.routineFrequency')}
      </span>
      <div className={styles.pills} role="radiogroup" aria-labelledby="add-frequency">
        {frequencySchema.options.map((value) => (
          <Pill
            key={value}
            kind="radio"
            name="add-frequency"
            value={value}
            label={t(`frequency.${value}`)}
            selected={frequency === value}
            onChange={() => setFrequency(value)}
          />
        ))}
      </div>
      {confirming && message === null ? (
        <div role="alert">
          <strong>{t('scan.routineWarnTitle')}</strong>
          <p>{t('scan.routineWarnText')}</p>
        </div>
      ) : null}
      {message === 'done' ? (
        <p className="caps" role="status">
          {t('scan.routineAdded')}
        </p>
      ) : null}
      {message === 'cannot' ? <p role="status">{t('scan.routineCannot')}</p> : null}
      {message === 'none' ? <p role="status">{t('scan.routineNoProfile')}</p> : null}
    </Sheet>
  );
}
