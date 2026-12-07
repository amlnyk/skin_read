import { useRef, useState, type ChangeEvent } from 'react';
import { t } from '@/i18n';
import { resizeImage } from '@/lib/image';
import { usePhoto, useServices } from '@/lib/services';
import { useAppStore, useAppStoreApi } from '@/store';
import { Button, Header, IconButton, Modal } from '@/ui';
import styles from '../styles/products.module.css';

// The top line of the product card (back, and the photo as round icon buttons) and the photo.
// The user's own photo of a product. It is shrunk on the device (which also drops the EXIF
// data) and stays there. A web app cannot read the gallery: the system picker hands over only
// the chosen picture, so the question below is our own, asked once.
export function ProductPhoto({ productId, onBack }: { productId: string; onBack: () => void }) {
  const { imageDeps } = useServices();
  const store = useAppStoreApi();
  const allowed = useAppStore((state) => state.settings.galleryAllowed === true);
  const photo = usePhoto(productId);
  const input = useRef<HTMLInputElement>(null);
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);

  const pick = () => (allowed ? input.current?.click() : setAsking(true));

  const allow = () => {
    store.getState().actions.settings.update({ galleryAllowed: true });
    setAsking(false);
    // still inside the tap, so the browser lets the picker open
    input.current?.click();
  };

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setFailed(false);
    const resized = await resizeImage(file, imageDeps);
    if (!resized.ok || !(await photo.save(resized.value))) setFailed(true);
  };

  return (
    <>
      <Header
        back={{ onClick: onBack, label: t('common.back') }}
        actions={
          <>
            <IconButton
              icon="cam"
              label={photo.url ? t('photo.change') : t('photo.add')}
              onClick={pick}
            />
            {photo.url ? (
              <IconButton
                icon="trash"
                label={t('photo.remove')}
                onClick={() => void photo.remove()}
              />
            ) : null}
          </>
        }
      />
      <input ref={input} type="file" accept="image/*" hidden onChange={onFile} />
      {photo.url ? (
        <img className={styles.hero} src={photo.url} alt={t('photo.productAlt')} />
      ) : null}
      {failed ? <p role="alert">{t('photo.failed')}</p> : null}
      {asking ? (
        <Modal
          title={t('photo.allowTitle')}
          onClose={() => setAsking(false)}
          actions={
            <>
              <Button fullWidth onClick={allow}>
                {t('photo.allow')}
              </Button>
              <Button fullWidth variant="text" onClick={() => setAsking(false)}>
                {t('products.cancel')}
              </Button>
            </>
          }
        >
          <p>{t('photo.allowText')}</p>
        </Modal>
      ) : null}
    </>
  );
}
