import { useCallback, useEffect, useRef, useState } from 'react';
import { coverCrop } from '../utils/coverCrop';

export type CameraState = 'starting' | 'live' | 'off';

const hasCamera = () => typeof navigator.mediaDevices?.getUserMedia === 'function';

// The live back camera. It runs only while `active`, and every track is stopped on leaving.
// No camera or no permission gives 'off': the screen then offers the phone's own camera.
export function useCamera(active: boolean) {
  const video = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<CameraState>(() => (hasCamera() ? 'starting' : 'off'));

  useEffect(() => {
    if (!active || !hasCamera()) return;
    let stream: MediaStream | null = null;
    let left = false;
    navigator.mediaDevices
      .getUserMedia({
        audio: false,
        video: { facingMode: 'environment', width: { ideal: 2560 }, height: { ideal: 1440 } },
      })
      .then((opened) => {
        if (left) {
          opened.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = opened;
        const element = video.current;
        if (element) {
          element.muted = true;
          element.setAttribute('playsinline', '');
          element.srcObject = opened;
          // refused autoplay leaves a black frame; the phone's own camera is offered then
          void element.play()?.catch(() => setState('off'));
        }
        setState('live');
      })
      .catch(() => setState('off'));
    return () => {
      left = true;
      stream?.getTracks().forEach((track) => track.stop());
      setState((current) => (current === 'live' ? 'starting' : current));
    };
  }, [active]);

  /** The picture that is inside the frame right now. */
  const capture = useCallback((): Promise<Blob | null> => {
    const source = video.current;
    if (!source || !source.videoWidth) return Promise.resolve(null);
    const part = coverCrop(
      { width: source.videoWidth, height: source.videoHeight },
      { width: source.clientWidth, height: source.clientHeight },
    );
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(part.width);
    canvas.height = Math.round(part.height);
    const context = canvas.getContext('2d');
    if (!context) return Promise.resolve(null);
    context.drawImage(
      source,
      part.x,
      part.y,
      part.width,
      part.height,
      0,
      0,
      canvas.width,
      canvas.height,
    );
    return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.95));
  }, []);

  return { video, state, capture };
}
