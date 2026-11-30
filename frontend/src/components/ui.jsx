import { useEffect, useId, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { initials } from '../lib/hotel'

export function Avatar({ name, tone = 'neutral', size = 'md' }) {
  return (
    <span className={`sf-avatar sf-avatar--${size} sf-tone--${tone}`} aria-hidden="true">
      {name ? initials(name) : '?'}
    </span>
  )
}

/** Estado de carregamento, erro ou vazio no lugar do conteúdo. */
export function StatePanel({ kind, title, children, action }) {
  return (
    <div className={`sf-state sf-state--${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      {kind === 'loading' && <span className="sf-spinner" aria-hidden="true" />}
      <p className="sf-state__title">{title}</p>
      {children && <p className="sf-state__text">{children}</p>}
      {action}
    </div>
  )
}

export function Notice({ notice, onDismiss }) {
  return (
    <div className="sf-notice-region" aria-live="polite">
      {notice && (
        <div className={`sf-notice sf-notice--${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'}>
          <span>{notice.text}</span>
          <button type="button" className="sf-icon-btn" onClick={onDismiss} aria-label="Fechar aviso"><X size={16} /></button>
        </div>
      )}
    </div>
  )
}

/** Diálogo modal acessível usando o <dialog> nativo (foco preso, Esc fecha). */
export function Dialog({ open, title, description, onClose, children, size = 'sm' }) {
  const ref = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className={`sf-dialog sf-dialog--${size}`}
      aria-labelledby={titleId}
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onClick={(e) => { if (e.target === ref.current) onClose() }}
    >
      {open && (
        <div className="sf-dialog__body">
          <div className="sf-dialog__head">
            <h2 id={titleId}>{title}</h2>
            <button type="button" className="sf-icon-btn" onClick={onClose} aria-label="Fechar"><X size={18} /></button>
          </div>
          {description && <p className="sf-dialog__desc">{description}</p>}
          {children}
        </div>
      )}
    </dialog>
  )
}

/** Confirmação de ação destrutiva no lugar do window.confirm. */
export function ConfirmDialog({ open, title, description, confirmLabel, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false)

  const confirm = async () => {
    setBusy(true)
    try {
      await onConfirm()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} title={title} description={description} onClose={busy ? () => {} : onClose}>
      <div className="sf-dialog__actions">
        <button type="button" className="sf-btn sf-btn--ghost" onClick={onClose} disabled={busy}>Voltar</button>
        <button type="button" className="sf-btn sf-btn--danger" onClick={confirm} disabled={busy}>
          {busy ? 'Aguarde…' : confirmLabel}
        </button>
      </div>
    </Dialog>
  )
}
