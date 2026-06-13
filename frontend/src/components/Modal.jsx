import { Icon } from './index';

export const Modal = ({ title, onClose, onSave, saving = false, children, wide = false }) => (
  <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
    <div className="modal" style={wide ? { width: 680 } : {}}>
      <div className="modal-header">
        <span className="modal-title">{title}</span>
        <button className="btn btn-icon btn-sm" onClick={onClose}>
          <Icon name="x" size={14} />
        </button>
      </div>
      {children}
      <div className="modal-footer">
        <button className="btn" onClick={onClose} disabled={saving}>Cancel</button>
        <button className="btn btn-primary" onClick={onSave} disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  </div>
);