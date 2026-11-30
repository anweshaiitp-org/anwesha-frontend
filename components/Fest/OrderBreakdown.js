import { formatINR } from '../../lib/fest'
import { cx } from './ui'

export default function OrderBreakdown({ items = [], grossAmount, discountAmount, totalAmount, couponCode, maxItems }) {
    const visible = maxItems ? items.slice(0, maxItems) : items
    const hidden = items.length - visible.length
    const discount = Number(discountAmount || 0)

    return (
        <div className="text-sm">
            {visible.length > 0 && (
                <ul className="divide-y divide-white/5">
                    {visible.map((item, index) => (
                        <li key={`${item.kind}-${item.member_id || ''}-${index}`} className="flex items-start justify-between gap-4 py-2">
                            <span className="min-w-0 text-[#e9ddf0]">{item.label}</span>
                            <span className="shrink-0 font-semibold tabular-nums text-[#f3ecf7]">{formatINR(item.amount)}</span>
                        </li>
                    ))}
                    {hidden > 0 && (
                        <li className="py-2 text-xs text-[#9c8aa8]">and {hidden} more item{hidden === 1 ? '' : 's'}</li>
                    )}
                </ul>
            )}
            <dl className={cx('space-y-1.5 pt-3', visible.length > 0 && 'mt-1 border-t border-[rgba(212,175,78,0.2)]')}>
                {discount > 0 && (
                    <>
                        <div className="flex justify-between text-[#c3b5cd]">
                            <dt>Subtotal</dt>
                            <dd className="tabular-nums">{formatINR(grossAmount)}</dd>
                        </div>
                        <div className="flex justify-between text-emerald-300">
                            <dt>Discount{couponCode ? ` (${couponCode})` : ''}</dt>
                            <dd className="tabular-nums">−{formatINR(discount)}</dd>
                        </div>
                    </>
                )}
                <div className="flex justify-between text-base font-bold">
                    <dt>Total</dt>
                    <dd className="tabular-nums text-[#e7c165]">{formatINR(totalAmount)}</dd>
                </div>
            </dl>
        </div>
    )
}
