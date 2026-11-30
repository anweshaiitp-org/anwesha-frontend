import Modal from './Modal'
import { Button } from './ui'

export default function ConfirmDialog({ open, title, children, confirmLabel = 'Confirm', tone = 'danger', busy, onConfirm, onCancel }) {
    return (
        <Modal
            open={open}
            onClose={busy ? undefined : onCancel}
            dismissible={!busy}
            title={title}
            size="sm"
            footer={
                <>
                    <Button variant="ghost" onClick={onCancel} disabled={busy} data-autofocus>
                        Cancel
                    </Button>
                    <Button variant={tone === 'danger' ? 'danger' : 'primary'} onClick={onConfirm} loading={busy} loadingLabel="Working…">
                        {confirmLabel}
                    </Button>
                </>
            }
        >
            <div className="text-sm leading-relaxed text-[#c3b5cd]">{children}</div>
        </Modal>
    )
}
