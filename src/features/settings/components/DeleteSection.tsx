import { t } from '@/i18n';
import { Button, Card } from '@/ui';
import { useDeleteData } from '../hooks/useDeleteData';
import { DATA_CATEGORIES } from '../utils/dataCategories';
import { DeleteDialog } from './DeleteDialog';
import styles from '../styles/settings.module.css';

// Deleting one kind of data, or everything. Every deletion asks first and cannot be undone.
export function DeleteSection() {
  const remove = useDeleteData();
  return (
    <Card title={t('settings.deletePartTitle')} tone="lavender">
      <div className={styles.actions}>
        {DATA_CATEGORIES.map((category) => (
          <Button
            key={category}
            variant="secondary"
            fullWidth
            icon="trash"
            onClick={() => remove.ask(category)}
          >
            {t('settings.categoryButton', { name: t(`settings.category.${category}`) })}
          </Button>
        ))}
      </div>
      <p className={styles.text}>{t('settings.deleteAllText')}</p>
      <Button variant="accent" fullWidth icon="trash" onClick={() => remove.ask('all')}>
        {t('settings.deleteAllButton')}
      </Button>
      {remove.done ? (
        <p className="caps" role="status">
          {t('settings.deleteDone')}
        </p>
      ) : null}
      {remove.done && remove.photoError ? (
        <p role="alert">{t('settings.photosNotDeleted')}</p>
      ) : null}
      <DeleteDialog remove={remove} />
    </Card>
  );
}
