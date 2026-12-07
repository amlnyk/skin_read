import { useEffect, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { t, type MessageKey } from '@/i18n';
import { resizeImage } from '@/lib/image';
import { useServices } from '@/lib/services';
import { useAppStore, useAppStoreApi } from '@/store';
import { Button, Header, StateView } from '@/ui';
import { ConsentDialog } from '../components/ConsentDialog';
import { useCamera } from '../hooks/useCamera';
import styles from '../styles/scan.module.css';

/** blob: the small copy that is shown and may be kept; source: the full picture that is read. */
type Photo = { blob: Blob; source: Blob; url: string };
type Status = 'idle' | 'preparing' | 'reading';

const TIPS: readonly MessageKey[] = ['scan.tipClose', 'scan.tipLight', 'scan.tipOnlyList'];

// "Сфотографувати етикетку": a photo from the camera or the gallery, shrunk on the device, shown
// for a look, and (after the consent) sent to be read. The text that comes back goes to the same
// review screen as a pasted one, where it can be corrected. Every failure has a plain message
// and the way to type the composition instead.
export function PhotoPage() {
  const { labelReader, imageDeps, clock, features } = useServices();
  const store = useAppStoreApi();
  const navigate = useNavigate();
  const consent = useAppStore((state) => state.settings.consents.photoToAi);

  const [photo, setPhoto] = useState<Photo | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<MessageKey | null>(null);
  const [asking, setAsking] = useState(false);
  const camera = useCamera(features.photoScan && photo === null && !asking);
  const live = camera.state !== 'off' && photo === null;

  // the address of the shown picture is freed when it changes or the screen goes away
  const previewUrl = photo?.url ?? null;
  useEffect(() => {
    return () => {
      if (previewUrl !== null) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const header = (
    <Header
      back={{ onClick: () => navigate('/scan'), label: t('scan.back') }}
      label={t('scan.photoLabel')}
    />
  );

  if (!features.photoScan) {
    return (
      <section className={styles.page}>
        {header}
        <StateView
          title={t('scan.recognitionTitle')}
          text={t('scan.photoSoon')}
          tone="apricot"
          action={
            <Button fullWidth variant="secondary" onClick={() => navigate('/scan/paste')}>
              {t('scan.pasteCard')}
            </Button>
          }
        />
      </section>
    );
  }

  const take = async (file: Blob) => {
    setError(null);
    setStatus('preparing');
    const resized = await resizeImage(file, imageDeps);
    setStatus('idle');
    if (!resized.ok) {
      setError(`scan.photoError.${resized.error.code}`);
      return;
    }
    setPhoto({ blob: resized.value, source: file, url: URL.createObjectURL(resized.value) });
  };

  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void take(file);
  };

  const shoot = async () => {
    const shot = await camera.capture();
    if (shot) await take(shot);
  };

  const read = async () => {
    if (!photo) return;
    setError(null);
    setStatus('reading');
    const result = await labelReader.analyze(labelReader.onDevice ? photo.source : photo.blob);
    setStatus('idle');
    if (!result.ok) {
      setError(`scan.photoError.${result.error.code}`);
      return;
    }
    const { value } = result;
    navigate('/scan/review', {
      state: {
        text: value.ingredientsText,
        source: 'photo',
        name: value.productName,
        brand: value.brand,
        categoryGuess: value.categoryGuess,
        confidence: value.confidence,
        photo: photo.blob,
      },
    });
  };

  const recognize = () => {
    if (!consent.granted && !labelReader.onDevice) {
      setAsking(true);
      return;
    }
    void read();
  };

  const agree = () => {
    store.getState().actions.settings.update({
      consents: { photoToAi: { granted: true, at: new Date(clock.now()).toISOString() } },
    });
    setAsking(false);
    void read();
  };

  const decline = () => {
    setAsking(false);
    navigate('/scan/paste');
  };

  const busy = status !== 'idle';

  // the hidden file field stays inside its label: a tap anywhere else must not open the gallery
  const gallery = (look: string | undefined) => (
    <label className={`${look} ${styles.fileLabel}`}>
      {t('scan.photoFromGallery')}
      <input
        className={styles.fileInput}
        type="file"
        accept="image/*"
        aria-label={t('scan.photoGallery')}
        disabled={busy}
        onChange={pick}
      />
    </label>
  );

  if (asking) return <ConsentDialog onAgree={agree} onDecline={decline} />;

  return (
    <section className={styles.page}>
      {header}
      <div className={photo ? `${styles.viewfinder} ${styles.still}` : styles.viewfinder}>
        {photo ? (
          <img className={styles.shot} src={photo.url} alt={t('scan.photoPreviewAlt')} />
        ) : (
          <>
            {live ? (
              <video
                ref={camera.video}
                className={styles.video}
                aria-label={t('scan.photoCamera')}
                autoPlay
                playsInline
                muted
              />
            ) : (
              <ul className={styles.tips} aria-label={t('scan.photoTipsTitle')}>
                {TIPS.map((tip) => (
                  <li key={tip}>{t(tip)}</li>
                ))}
              </ul>
            )}
            <span className={`${styles.corner} ${styles.tl}`} aria-hidden="true" />
            <span className={`${styles.corner} ${styles.tr}`} aria-hidden="true" />
            <span className={`${styles.corner} ${styles.bl}`} aria-hidden="true" />
            <span className={`${styles.corner} ${styles.br}`} aria-hidden="true" />
            <span className={`caps ${styles.aim}`}>{t('scan.photoAim')}</span>
          </>
        )}
      </div>

      {status === 'preparing' ? (
        <p className="caps" role="status">
          {t('scan.photoPreparing')}
        </p>
      ) : null}
      {status === 'reading' ? (
        <p className="caps" role="status">
          {t('scan.photoReading')}
        </p>
      ) : null}

      {error ? (
        <StateView
          role="alert"
          title={t('scan.recognitionTitle')}
          text={t(error)}
          tone="apricot"
          action={
            <Button fullWidth variant="secondary" onClick={() => navigate('/scan/paste')}>
              {t('scan.photoManual')}
            </Button>
          }
        />
      ) : null}

      {photo ? (
        <>
          <Button fullWidth disabled={busy} onClick={recognize}>
            {error ? t('scan.photoRetry') : t('scan.photoRecognize')}
          </Button>
          <div className={styles.pair}>
            <button
              type="button"
              className={styles.choice}
              disabled={busy}
              onClick={() => {
                setError(null);
                setPhoto(null);
              }}
            >
              {t('scan.photoAgain')}
            </button>
            {gallery(styles.choice)}
          </div>
        </>
      ) : (
        <div className={styles.shutterRow}>
          <button type="button" className={styles.textLink} onClick={() => navigate('/scan/paste')}>
            {t('scan.photoText')}
          </button>
          {/* with the live camera the shutter takes the frame; without it the phone's camera opens */}
          {live ? (
            <button
              type="button"
              className={styles.shutter}
              disabled={busy || camera.state !== 'live'}
              onClick={() => void shoot()}
            >
              <span className="visually-hidden">{t('scan.photoShoot')}</span>
            </button>
          ) : (
            <label className={styles.shutter}>
              <span className="visually-hidden">{t('scan.photoCamera')}</span>
              <input
                className={styles.fileInput}
                type="file"
                accept="image/*"
                capture="environment"
                disabled={busy}
                onChange={pick}
              />
            </label>
          )}
          {gallery(styles.textLink)}
        </div>
      )}
    </section>
  );
}
