import { t } from '@/i18n';
import { Button, Modal } from '@/ui';
import type { useDeleteData } from '../hooks/useDeleteData';

// Figma 24b «Видалити все?»: the question before any deletion, lavender bar, the strong
// button first.
export function DeleteDialog({ remove }: { remove: ReturnType<typeof useDeleteData> }) {
  if (remove.pending === null) return null;
  return (
    <Modal
      title={remove.title}
      onClose={remove.cancel}
      actions={
        <>
          <Button fullWidth variant="accent" icon="trash" onClick={remove.confirm}>
            {remove.pending === 'all'
              ? t('settings.deleteAllConfirm')
              : t('settings.deleteConfirm')}
          </Button>
          <Button fullWidth variant="secondary" onClick={remove.cancel}>
            {t('settings.deleteCancel')}
          </Button>
        </>
      }
    >
      <p>{remove.text}</p>
    </Modal>
  );
}
