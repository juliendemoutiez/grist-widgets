import './write-error-notice.scss';
import { Icon } from '../../ui/Icon';

/** Tells the user a change did not reach Grist. Rendered by GristProvider for every widget. */
export function WriteErrorNotice({ onClose }: { onClose: () => void }) {
  return (
    <div className="write-error-notice" role="alert">
      <span>La modification n'a pas pu être enregistrée. Vérifiez vos droits, puis réessayez.</span>
      <button type="button" onClick={onClose} aria-label="Fermer">
        <Icon name="close" />
      </button>
    </div>
  );
}
