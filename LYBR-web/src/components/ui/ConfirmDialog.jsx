import { useTranslation } from 'react-i18next';
import { Modal } from './Modal';
import { Button } from './Button';
import { AlertTriangle } from '../icons';

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel,
  cancelLabel,
  isProcessing = false,
}) {
  const { t } = useTranslation();

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="max-w-sm! text-center">
      <div className="pt-2 pb-1 space-y-4">
        <div className="w-14 h-14 mx-auto rounded-full bg-coral/10 flex items-center justify-center">
          <AlertTriangle className="w-7 h-7 text-coral" />
        </div>

        <h3 className="text-lg font-semibold text-dark">
          {title || t('common.areYouSure')}
        </h3>

        {message && (
          <p className="text-sm text-muted">{message}</p>
        )}

        <div className="flex gap-3 pt-2">
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={isProcessing}
            className="flex-1 rounded-lg! normal-case! tracking-normal!"
          >
            {cancelLabel || t('common.cancel')}
          </Button>
          <Button
            variant="danger"
            onClick={onConfirm}
            disabled={isProcessing}
            className="flex-1 rounded-lg! normal-case! tracking-normal!"
          >
            {confirmLabel || t('common.confirm')}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
