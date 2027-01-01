import { PASS_TIERS, bedGenderNoun, describeDays, formatINR, isBedGender, passName, stayName } from '../../lib/fest'
import { Select } from '../Fest/controls'
import { Field } from '../Fest/ui'

export const sortedPasses = (catalog) =>
    [...(catalog?.passes || [])].sort((a, b) => PASS_TIERS.indexOf(a.tier) - PASS_TIERS.indexOf(b.tier))

export const stayOnSale = (catalog) => Boolean(catalog?.accommodation?.on_sale) && (catalog?.accommodation?.variants || []).length > 0

export const bedsLeft = (catalog, variant, gender) =>
    Number(catalog?.accommodation?.variants?.find((entry) => entry.variant === variant)?.available?.[gender] || 0)

export default function PassStayFields({ idPrefix, catalog, gender, passTier, variant, onChange, errors = {}, disabled }) {
    const passes = sortedPasses(catalog)
    const showStay = stayOnSale(catalog)
    const bedGender = isBedGender(gender)
    const stayHint = !bedGender
        ? 'Beds are allotted by gender. Set gender to Male or Female to book a bed.'
        : 'Covers all 3 days. Availability is confirmed at checkout.'

    return (
        <div className="grid gap-4 sm:grid-cols-2">
            <Field id={`${idPrefix}-pass`} label="Fest pass" required error={errors.pass_tier} className={showStay ? '' : 'sm:col-span-2'}>
                <Select
                    id={`${idPrefix}-pass`}
                    value={passTier}
                    onChange={(event) => onChange('pass_tier', event.target.value)}
                    disabled={disabled || passes.length === 0}
                    error={errors.pass_tier}
                >
                    <option value="">{passes.length ? 'Choose a pass' : 'No passes available'}</option>
                    {passes.map((pass) => (
                        <option key={pass.tier} value={pass.tier}>
                            {passName(pass.tier, pass.label)} · {describeDays(pass.valid_days)} · {formatINR(pass.price)}
                        </option>
                    ))}
                </Select>
            </Field>

            {showStay && (
                <Field id={`${idPrefix}-stay`} label="Accommodation" error={errors.accommodation_variant} hint={stayHint}>
                    <Select
                        id={`${idPrefix}-stay`}
                        value={bedGender ? variant : ''}
                        onChange={(event) => onChange('accommodation_variant', event.target.value)}
                        disabled={disabled || !bedGender}
                        error={errors.accommodation_variant}
                        hint={stayHint}
                    >
                        <option value="">No stay</option>
                        {catalog.accommodation.variants.map((entry) => {
                            const left = bedGender ? bedsLeft(catalog, entry.variant, gender) : 0
                            const full = bedGender && left <= 0
                            return (
                                <option key={entry.variant} value={entry.variant} disabled={full && entry.variant !== variant}>
                                    {stayName(entry.variant, entry.label)} · {formatINR(entry.price)}
                                    {bedGender ? ` · ${full ? 'full' : `${left} left for ${bedGenderNoun(gender)}`}` : ''}
                                </option>
                            )
                        })}
                    </Select>
                </Field>
            )}
        </div>
    )
}
