import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { t, type MessageKey } from '@/i18n';
import type { LabelReaderErrorCode } from '@/lib/ports';
import { err } from '@/lib/result';
import { APP_NOW, renderApp } from '@/test/helpers/appHarness';
import {
  createFakeImageDeps,
  createFakeLabelReader,
  createMemoryPhotoStore,
  readingOk,
  type FakeLabelReader,
} from '@/test/helpers/fakes';
import { PERSONAS } from '@/test/data/personas';

afterEach(cleanup);

const picture = (type = 'image/jpeg') => new File([new Uint8Array(20)], 'label.jpg', { type });

type OpenOptions = {
  reader?: FakeLabelReader;
  photoScan?: boolean;
  granted?: boolean;
  imageDeps?: ReturnType<typeof createFakeImageDeps>;
};

function open(path = '/scan/photo', options: OpenOptions = {}) {
  const reader = options.reader ?? createFakeLabelReader(readingOk());
  const photos = createMemoryPhotoStore();
  const view = renderApp(path, {
    persona: PERSONAS.T2,
    now: APP_NOW,
    ...(options.granted
      ? { settings: { consents: { photoToAi: { granted: true, at: '2026-01-01T10:00:00.000Z' } } } }
      : {}),
    services: {
      labelReader: reader,
      photos,
      features: { photoScan: options.photoScan ?? true },
      ...(options.imageDeps ? { imageDeps: options.imageDeps } : {}),
    },
  });
  return { ...view, reader, photos };
}

async function take(label: MessageKey = 'scan.photoCamera', file = picture()) {
  const input = await screen.findByLabelText(t(label));
  fireEvent.change(input, { target: { files: [file] } });
}

const button = (key: MessageKey) => screen.getByRole('button', { name: t(key) });
const card = (key: MessageKey) => new RegExp(`^${t(key)}`);

describe('the entrance of the scanner', () => {
  it('with the photo switched on: the photo card leads to the photo screen', async () => {
    const { router } = open('/scan');
    expect(await screen.findByRole('button', { name: card('scan.pasteCard') })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: card('scan.photoLink') }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/scan/photo'));
  });

  it('with the photo switched off nothing leads to the photo screen', async () => {
    open('/scan', { photoScan: false });
    expect(await screen.findByRole('button', { name: card('scan.pasteCard') })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: card('scan.photoLink') })).not.toBeInTheDocument();
    expect(screen.getByText(new RegExp(t('scan.photoSoon')))).toBeInTheDocument();
  });
});

describe('the photo screen', () => {
  it('switched off: says it comes later and offers pasting', async () => {
    open('/scan/photo', { photoScan: false });
    expect(await screen.findByText(t('scan.photoSoon'))).toBeInTheDocument();
    expect(button('scan.pasteCard')).toBeInTheDocument();
    expect(screen.queryByLabelText(t('scan.photoCamera'))).not.toBeInTheDocument();
  });

  it('gives the tips and two ways to take a photo: the camera and the gallery', async () => {
    open();
    expect(await screen.findByLabelText(t('scan.photoCamera'))).toHaveAttribute(
      'capture',
      'environment',
    );
    for (const tip of ['scan.tipClose', 'scan.tipLight', 'scan.tipOnlyList'] as const) {
      expect(screen.getByText(t(tip))).toBeInTheDocument();
    }
    const gallery = screen.getByLabelText(t('scan.photoGallery'));
    expect(gallery).not.toHaveAttribute('capture');
    expect(gallery).toHaveAttribute('accept', 'image/*');
  });

  for (const label of ['scan.photoCamera', 'scan.photoGallery'] as const) {
    it(`${label}: the photo is read at once and the "Склад" field is filled in`, async () => {
      const reader = createFakeLabelReader(readingOk({ ingredientsText: 'Aqua, Urea' }));
      const { router } = open('/scan/photo', { reader, granted: true });
      await take(label);
      await waitFor(() => expect(router.state.location.pathname).toBe('/scan/paste'));
      expect(await screen.findByLabelText(t('scan.pasteLabel'))).toHaveValue('Aqua, Urea');
      expect(screen.getByText(t('scan.reviewFromPhoto'))).toBeInTheDocument();
      expect(reader.calls).toHaveLength(1);
    });
  }

  it('the picture is shrunk before it can be sent', async () => {
    const deps = createFakeImageDeps({ width: 4000, height: 3000 });
    const { reader } = open('/scan/photo', { imageDeps: deps, granted: true });
    await take();
    await waitFor(() => expect(reader.calls).toHaveLength(1));
    expect(deps.encoded[0]).toMatchObject({ width: 1600, height: 1200 });
    expect(reader.calls[0]?.type).toBe('image/jpeg');
  });
});

describe('the consent comes before the first photo is sent', () => {
  it('asks first and sends nothing while the question is open', async () => {
    const { reader, store } = open();
    await take();
    expect(
      await screen.findByRole('heading', { name: t('scan.consentHeading') }),
    ).toBeInTheDocument();
    expect(reader.calls).toHaveLength(0);
    expect(store.getState().settings.consents.photoToAi.granted).toBe(false);
  });

  it('"No, type it by hand": nothing is sent, nothing is saved, the paste screen opens', async () => {
    const { reader, store, router } = open();
    await take();
    fireEvent.click(await screen.findByRole('button', { name: t('scan.consentPaste') }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/scan/paste'));
    expect(reader.calls).toHaveLength(0);
    expect(store.getState().settings.consents.photoToAi.granted).toBe(false);
  });

  it('"I agree": the consent is saved with the date and the photo is read', async () => {
    const { reader, store, router } = open();
    await take();
    fireEvent.click(await screen.findByRole('button', { name: t('scan.consentAgree') }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/scan/paste'));
    expect(reader.calls).toHaveLength(1);
    expect(store.getState().settings.consents.photoToAi).toEqual({
      granted: true,
      at: new Date(APP_NOW).toISOString(),
    });
  });

  it('with the consent already given the question is not asked again', async () => {
    const { reader, router } = open('/scan/photo', { granted: true });
    await take();
    await waitFor(() => expect(router.state.location.pathname).toBe('/scan/paste'));
    expect(screen.queryByText(t('scan.consentHeading'))).not.toBeInTheDocument();
    expect(reader.calls).toHaveLength(1);
  });

  it('after the consent is taken back the question comes again', async () => {
    const { store } = open('/scan/photo', { granted: true });
    store
      .getState()
      .actions.settings.update({ consents: { photoToAi: { granted: false, at: null } } });
    await take();
    expect(
      await screen.findByRole('heading', { name: t('scan.consentHeading') }),
    ).toBeInTheDocument();
  });
});

describe('when the photo cannot be read', () => {
  const codes: LabelReaderErrorCode[] = [
    'NETWORK',
    'TIMEOUT',
    'RATE_LIMITED',
    'NO_INGREDIENTS_FOUND',
    'IMAGE_TOO_LARGE',
    'UNSUPPORTED_FORMAT',
    'BAD_REQUEST',
    'BAD_RESPONSE',
    'UNAVAILABLE',
  ];

  for (const code of codes) {
    it(`${code}: a clear message, the way to type by hand, and the photo stays for another try`, async () => {
      const reader = createFakeLabelReader(err({ code }));
      const { router } = open('/scan/photo', { reader, granted: true });
      await take();
      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent(t(`scan.photoError.${code}`));
      expect(within(alert).getByRole('button', { name: t('scan.photoManual') })).toBeEnabled();
      expect(screen.getByRole('img', { name: t('scan.photoPreviewAlt') })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: t('scan.photoRetry') })).toBeEnabled();
      expect(router.state.location.pathname).toBe('/scan/photo');
    });
  }

  it('a file that is not a picture is refused on the device and never reaches the reader', async () => {
    const { reader } = open('/scan/photo', { granted: true });
    await take('scan.photoGallery', picture('text/plain'));
    expect(await screen.findByRole('alert')).toHaveTextContent(t('scan.photoError.NOT_AN_IMAGE'));
    expect(screen.queryByRole('img', { name: t('scan.photoPreviewAlt') })).not.toBeInTheDocument();
    expect(reader.calls).toHaveLength(0);
  });

  it('a picture the browser cannot open is explained', async () => {
    open('/scan/photo', { granted: true, imageDeps: createFakeImageDeps({ unreadable: true }) });
    await take();
    expect(await screen.findByRole('alert')).toHaveTextContent(t('scan.photoError.UNREADABLE'));
  });

  it('a picture that stays too big after shrinking is explained', async () => {
    open('/scan/photo', { granted: true, imageDeps: createFakeImageDeps({ sizes: [2_000_000] }) });
    await take();
    expect(await screen.findByRole('alert')).toHaveTextContent(t('scan.photoError.TOO_BIG'));
  });
});

describe('from the reading to the check', () => {
  async function readPhoto(reading = readingOk(), opts: OpenOptions = {}) {
    const view = open('/scan/photo', {
      reader: createFakeLabelReader(reading),
      granted: true,
      ...opts,
    });
    await take();
    await screen.findByLabelText(t('scan.pasteLabel'));
    fireEvent.click(button('scan.check'));
    await screen.findByRole('heading', { name: t('scan.reviewHeading') });
    return view;
  }

  it('the review screen is filled in from the reading and says where it came from', async () => {
    await readPhoto();
    expect(screen.getByLabelText(t('scan.reviewNameLabel'))).toHaveValue('Calm cream');
    expect(screen.getByLabelText(t('scan.reviewBrandLabel'))).toHaveValue('Test brand');
    expect(screen.getByLabelText(t('scan.reviewCategoryLabel'))).toHaveValue('moisturizer');
    expect(screen.getByText(t('scan.reviewFromPhoto'))).toBeInTheDocument();
    expect(screen.queryByText(t('scan.reviewLowConfidence'))).not.toBeInTheDocument();
  });

  it('an unknown category falls back to "other"; a missing name stays empty', async () => {
    await readPhoto(readingOk({ categoryGuess: 'moon cream', productName: null, brand: null }));
    expect(screen.getByLabelText(t('scan.reviewCategoryLabel'))).toHaveValue('other');
    expect(screen.getByLabelText(t('scan.reviewNameLabel'))).toHaveValue('');
    expect(screen.getByLabelText(t('scan.reviewBrandLabel'))).toHaveValue('');
  });

  it('a doubtful reading is marked as such', async () => {
    await readPhoto(readingOk({ confidence: 0.3 }));
    expect(screen.getByText(t('scan.reviewLowConfidence'))).toBeInTheDocument();
  });

  it('a correction made in the "Склад" field is what gets checked, also after going back', async () => {
    const { store } = await readPhoto();
    fireEvent.click(button('scan.back'));
    fireEvent.change(await screen.findByLabelText(t('scan.pasteLabel')), {
      target: { value: 'Aqua, Panthenol' },
    });
    fireEvent.click(button('scan.check'));
    await screen.findByRole('heading', { name: t('scan.reviewHeading') });
    fireEvent.click(button('scan.reviewDone'));
    await waitFor(() => expect(store.getState().scans).toHaveLength(1));
    expect(store.getState().scans[0]?.productSnapshot).toMatchObject({
      inciRaw: 'Aqua, Panthenol',
      compositionSource: 'photo',
    });
  });

  it('the check saves the product as "from a photo" with the brand', async () => {
    const { store } = await readPhoto();
    fireEvent.click(screen.getByRole('button', { name: t('scan.reviewDone') }));
    await waitFor(() => expect(store.getState().scans).toHaveLength(1));
    const snapshot = store.getState().scans[0]?.productSnapshot;
    expect(snapshot?.compositionSource).toBe('photo');
    expect(snapshot?.brand).toBe('Test brand');
    expect(snapshot?.name).toBe('Calm cream');
  });

  it('the photo is not kept by default', async () => {
    const { photos, router } = await readPhoto();
    const keep = screen.getByRole('checkbox', { name: new RegExp(t('scan.reviewKeepPhoto')) });
    expect(keep).not.toBeChecked();
    fireEvent.click(screen.getByRole('button', { name: t('scan.reviewDone') }));
    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/scan\/result\//));
    expect(await photos.keys()).toEqual({ ok: true, value: [] });
    expect(screen.queryByRole('button', { name: t('photo.remove') })).not.toBeInTheDocument();
  });

  it('with the tick the photo is kept on the device, shown on the result, and can be deleted', async () => {
    const { photos, router, store } = await readPhoto();
    fireEvent.click(screen.getByRole('checkbox', { name: new RegExp(t('scan.reviewKeepPhoto')) }));
    fireEvent.click(screen.getByRole('button', { name: t('scan.reviewDone') }));
    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/scan\/result\//));

    const id = store.getState().scans[0]?.productSnapshot.id ?? '';
    expect(await photos.keys()).toEqual({ ok: true, value: [id] });
    expect(await screen.findByRole('img', { name: t('photo.alt') })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: t('photo.remove') }));
    await waitFor(() =>
      expect(screen.queryByRole('img', { name: t('photo.alt') })).not.toBeInTheDocument(),
    );
    expect(await photos.keys()).toEqual({ ok: true, value: [] });
  });

  it('a pasted text has no brand field, no notice about a photo and no tick', async () => {
    open('/scan/paste');
    fireEvent.change(await screen.findByLabelText(t('scan.pasteLabel')), {
      target: { value: 'Aqua, Glycerin' },
    });
    fireEvent.click(screen.getByRole('button', { name: t('scan.check') }));
    await screen.findByRole('heading', { name: t('scan.reviewHeading') });
    expect(screen.queryByLabelText(t('scan.reviewBrandLabel'))).not.toBeInTheDocument();
    expect(screen.queryByText(t('scan.reviewFromPhoto'))).not.toBeInTheDocument();
    expect(
      screen.queryByRole('checkbox', { name: new RegExp(t('scan.reviewKeepPhoto')) }),
    ).not.toBeInTheDocument();
  });
});
