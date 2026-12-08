import { Check, MapPin, Video } from 'lucide-react'
import { feeFor, feeLabel, modeLabel, offeredModes } from '../../lib/workshops'
import { cx } from '../Fest/ui'

const MODE_ICONS = { ONLINE: Video, OFFLINE: MapPin }

export default function ModePicker({ name, workshop, value, onChange, disabled, compact = false, invalid = false, legend = 'Mode', legendHidden = false }) {
    const modes = offeredModes(workshop)
    const title = workshop?.title || 'this workshop'

    return (
        <fieldset className="min-w-0">
            <legend className={cx('mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#a998b5]', legendHidden && 'sr-only')}>
                {legend}
                <span className="sr-only"> for {title}</span>
            </legend>
            <div className={cx('grid gap-2', modes.length > 1 ? 'grid-cols-2' : 'grid-cols-1')}>
                {modes.map((mode) => {
                    const Icon = MODE_ICONS[mode] || Video
                    const id = `${name}-${mode}`
                    const checked = value === mode
                    return (
                        <label
                            key={mode}
                            htmlFor={id}
                            className={cx(
                                'relative flex min-w-0 items-center justify-between gap-2 rounded-xl border transition focus-within:ring-2 focus-within:ring-[#e7c165] focus-within:ring-offset-2 focus-within:ring-offset-[#120a17]',
                                compact ? 'px-3 py-2' : 'px-3 py-2.5',
                                checked
                                    ? 'border-[#e7c165] bg-[rgba(212,175,78,0.16)] text-[#f7f0fa] shadow-[0_0_0_1px_#e7c165]'
                                    : invalid
                                      ? 'border-amber-400/70 bg-[#241530] text-[#e9ddf0]'
                                      : 'border-[rgba(212,175,78,0.25)] bg-[#241530] text-[#e9ddf0]',
                                disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-[rgba(212,175,78,0.6)]'
                            )}
                        >
                            <input
                                id={id}
                                type="radio"
                                name={name}
                                value={mode}
                                checked={checked}
                                disabled={disabled}
                                onChange={() => onChange(mode)}
                                className="sr-only"
                            />
                            <span className="flex min-w-0 items-center gap-1.5 text-sm font-semibold">
                                {checked ? (
                                    <Check size={15} strokeWidth={3} className="shrink-0 text-[#F2E279]" aria-hidden="true" />
                                ) : (
                                    <Icon size={15} className="shrink-0 text-[#e7c165]" aria-hidden="true" />
                                )}
                                <span className="truncate">{modeLabel(mode)}</span>
                            </span>
                            <span className={cx('shrink-0 font-bold tabular-nums text-[#F2E279]', compact ? 'text-xs' : 'text-sm')}>{feeLabel(feeFor(workshop, mode))}</span>
                        </label>
                    )
                })}
            </div>
        </fieldset>
    )
}
