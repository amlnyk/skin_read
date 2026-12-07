/** The part of a video frame that is visible in a box filled with object-fit: cover. */
export function coverCrop(
  video: { width: number; height: number },
  box: { width: number; height: number },
): { x: number; y: number; width: number; height: number } {
  const scale = Math.max(box.width / video.width, box.height / video.height);
  const width = Math.min(video.width, box.width / scale);
  const height = Math.min(video.height, box.height / scale);
  return { x: (video.width - width) / 2, y: (video.height - height) / 2, width, height };
}
