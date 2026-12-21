import { feeFor, feeLabel, modeLabel, offeredModes } from '../../lib/workshops'
import { cx } from '../Fest/ui'

// A plain segmented control: gold outline, the chosen mode filled in gold.
export default function ModePicker({ name, workshop, value, onChange, disabled, compact = false, invalid = false, legend = 'Mode', legendHidden = false }) {
    const modes = offeredModes(workshop)
    const title = workshop?.title || 'this workshop'

    return (
        <fieldset className="min-w-0">
            <legend className={cx('mb-2 text-sm text-[#c9c2d0]', legendHidden && 'sr-only')}>
                {legend}
                <span className="sr-only"> for {title}</span>
            </legend>
            <div
                className={cx(
                    'grid gap-1 rounded-md border p-1',
                    modes.length > 1 ? 'grid-cols-2' : 'grid-cols-1',
                    invalid ? 'border-[#F2E279]' : 'border-[rgba(242,226,121,0.35)]',
                    disabled && 'opacity-60'
                )}
            >
                {modes.map((mode) => {
                    const id = `${name}-${mode}`
                    const checked = value === mode
                    return (
                        <label
                            key={mode}
                            htmlFor={id}
                            className={cx(
                                'flex min-w-0 items-baseline justify-between gap-2 rounded transition focus-within:ring-2 focus-within:ring-[#F2E279]',
                                compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-sm',
                                checked ? 'bg-[#F2E279] text-[#1a1020]' : 'text-[#e6e2d8]',
                                disabled ? 'cursor-not-allowed' : !checked && 'cursor-pointer hover:bg-white/[0.06]'
                            )}
                        >
                            <input id={id} type="radio" name={name} value={mode} checked={checked} disabled={disabled} onChange={() => onChange(mode)} className="sr-only" />
                            <span className="truncate font-semibold">{modeLabel(mode)}</span>
                            <span className="shrink-0 tabular-nums">{feeLabel(feeFor(workshop, mode))}</span>
                        </label>
                    )
                })}
            </div>
        </fieldset>
    )
}
