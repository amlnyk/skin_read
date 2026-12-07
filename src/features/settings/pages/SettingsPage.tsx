import { useBack } from '@/lib/useBack';
import { useNavigate } from 'react-router-dom';
import { disclaimer } from '@/content';
import { t } from '@/i18n';
import { useServices } from '@/lib/services';
import { useAppStore, useAppStoreApi } from '@/store';
import { Card, Header, Icon, ListRow, Tag, Toggle } from '@/ui';
import { DeleteDialog } from '../components/DeleteDialog';
import { useDeleteData } from '../hooks/useDeleteData';
import styles from '../styles/settings.module.css';

// Figma 24 «Налаштування і дані»: the data (export and deleting), privacy (the photo consent),
// the optional diary fields and about the app. Every deletion asks first (24b).
export function SettingsPage() {
  const goBack = useBack('/profile');
  const navigate = useNavigate();
  const { clock } = useServices();
  const store = useAppStoreApi();
  const settings = useAppStore((state) => state.settings);
  const update = store.getState().actions.settings.update;
  const remove = useDeleteData();

  const setPhotoConsent = (granted: boolean) =>
    update({
      consents: {
        photoToAi: granted
          ? { granted: true, at: new Date(clock.now()).toISOString() }
          : { granted: false, at: null },
      },
    });

  return (
    <section className={styles.page}>
      <Header
        back={{ onClick: goBack, label: t('settings.toProfile') }}
        label={t('settings.label')}
      />
      <h1 className="display-l">{t('settings.title')}</h1>

      <Card title={t('settings.dataCard')} tone="ink">
        <div>
          <ListRow
            icon="down"
            label={t('settings.exportRow')}
            onClick={() => navigate('/profile/settings/data')}
          />
          <ListRow
            icon="trash"
            label={t('settings.deleteScansRow')}
            onClick={() => remove.ask('scans')}
          />
          <ListRow
            icon="trash"
            label={t('settings.deleteJournalRow')}
            onClick={() => remove.ask('journal')}
          />
          <ListRow
            icon="trash"
            label={t('settings.deleteAllRow')}
            trailing={<Tag tone="lavender">{t('settings.forever')}</Tag>}
            onClick={() => remove.ask('all')}
          />
        </div>
        {remove.done ? (
          <p className="caps" role="status">
            {t('settings.deleteDone')}
          </p>
        ) : null}
        {remove.done && remove.photoError ? (
          <p role="alert">{t('settings.photosNotDeleted')}</p>
        ) : null}
      </Card>

      <Card title={t('settings.privacyCard')} tone="apricot">
        <div className={styles.toggleRow}>
          <Icon name="cam" />
          <Toggle
            label={t('settings.photoConsent')}
            description={t('settings.photoExplain')}
            checked={settings.consents.photoToAi.granted}
            onChange={setPhotoConsent}
          />
        </div>
      </Card>

      <Card title={t('settings.diaryCard')} tone="lavender">
        <Toggle
          label={t('settings.cycleField')}
          checked={settings.cycleTrackingVisible}
          onChange={(checked) => update({ cycleTrackingVisible: checked })}
        />
        <Toggle
          label={t('settings.shavingField')}
          checked={settings.showShavingField}
          onChange={(checked) => update({ showShavingField: checked })}
        />
      </Card>

      <Card title={t('settings.aboutCard')} tone="eucalyptus">
        <p className={styles.text}>{disclaimer.text}</p>
        <div>
          <ListRow label={t('settings.aboutRow')} onClick={() => navigate('/profile/about')} />
          <ListRow label={t('settings.privacyRow')} onClick={() => navigate('/profile/privacy')} />
          <ListRow
            label={t('settings.disclaimerRow')}
            onClick={() => navigate('/profile/disclaimer')}
          />
        </div>
      </Card>

      <DeleteDialog remove={remove} />
    </section>
  );
}
