import { useRef, useState, type ChangeEvent } from 'react';
import { t, type MessageKey } from '@/i18n';
import { loadAvatar, saveAvatar, toAvatarPhoto, type Avatar } from '@/lib/avatar';
import { useServices } from '@/lib/services';
import { Button, Icon, Modal } from '@/ui';
import styles from './ProfileHead.module.css';

type Props = { name: string | null; email: string | undefined };

// The person at the top of the profile: the photo (or the first letter), the name and the e-mail.
// The first time a photo is picked we say where it stays and ask.
export function ProfileHead({ name, email }: Props) {
  const { storage } = useServices();
  const [avatar, setAvatar] = useState(() => loadAvatar(storage));
  const [dialog, setDialog] = useState<'consent' | 'change' | null>(null);
  const [error, setError] = useState<MessageKey | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const title = (email && (name || email)) || t('profile.guestName');
  const subtitle = !email ? t('profile.localOnly') : name ? email : t('profile.localOnly');
  const initial = email ? title.charAt(0).toUpperCase() : null;

  const keep = (next: Avatar) => {
    if (saveAvatar(storage, next)) setAvatar(next);
    else setError('avatar.unavailable');
  };
  const pick = () => input.current?.click();
  const open = () => {
    setError(null);
    if (!avatar.allowed) setDialog('consent');
    else if (avatar.photo) setDialog('change');
    else pick();
  };
  const allow = () => {
    setDialog(null);
    keep({ ...avatar, allowed: true });
    pick();
  };
  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // so that the same file can be picked again
    event.target.value = '';
    if (!file) return;
    const photo = await toAvatarPhoto(file).catch(() => null);
    if (photo) keep({ allowed: true, photo });
    else setError('avatar.unreadable');
  };

  return (
    <div className={styles.head}>
      <button
        type="button"
        className={styles.avatar}
        onClick={open}
        aria-label={t('avatar.button')}
      >
        <span className={styles.circle}>
          {avatar.photo ? (
            <img className={styles.photo} src={avatar.photo} alt={t('avatar.title')} />
          ) : initial ? (
            <span className={styles.initial} aria-hidden="true">
              {initial}
            </span>
          ) : (
            <Icon name="profile" size={34} />
          )}
        </span>
        <span className={styles.badge} aria-hidden="true">
          <Icon name="edit" size={14} />
        </span>
      </button>
      <input ref={input} type="file" accept="image/*" hidden onChange={onFile} />
      <div className={styles.who}>
        <p className={styles.name}>{title}</p>
        <p className={styles.subtitle}>{subtitle}</p>
        {error ? (
          <p className={styles.subtitle} role="alert">
            {t(error)}
          </p>
        ) : null}
      </div>

      {dialog === 'consent' ? (
        <Modal
          title={t('avatar.title')}
          onClose={() => setDialog(null)}
          actions={
            <>
              <Button fullWidth onClick={allow}>
                {t('avatar.allow')}
              </Button>
              <Button fullWidth variant="secondary" onClick={() => setDialog(null)}>
                {t('avatar.notNow')}
              </Button>
            </>
          }
        >
          <p>{t('avatar.consent')}</p>
        </Modal>
      ) : null}
      {dialog === 'change' ? (
        <Modal
          title={t('avatar.title')}
          onClose={() => setDialog(null)}
          actions={
            <>
              <Button
                fullWidth
                onClick={() => {
                  setDialog(null);
                  pick();
                }}
              >
                {t('avatar.change')}
              </Button>
              <Button
                fullWidth
                variant="secondary"
                onClick={() => {
                  setDialog(null);
                  keep({ allowed: true, photo: null });
                }}
              >
                {t('avatar.remove')}
              </Button>
            </>
          }
        >
          <p>{t('avatar.stays')}</p>
        </Modal>
      ) : null}
    </div>
  );
}
