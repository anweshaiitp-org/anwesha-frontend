import { Info } from 'lucide-react'
import { SectionIntro, Skeleton } from '../Fest/festive'
import { EmptyState, cx } from '../Fest/ui'
import WorkshopCard from './WorkshopCard'

function CatalogSkeleton() {
    return (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
            {[0, 1, 2].map((key) => (
                <li key={key} className="overflow-hidden rounded-2xl border border-[rgba(231,193,101,0.15)] bg-[#1c1023]">
                    <Skeleton className="aspect-[4/5] w-full rounded-none" />
                    <div className="space-y-3 p-5">
                        <Skeleton className="h-7 w-3/4" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-2/3" />
                        <Skeleton className="h-11 w-full" />
                    </div>
                </li>
            ))}
        </ul>
    )
}

function SelectionMeter({ count, limit }) {
    const full = count >= limit
    return (
        <div
            role="status"
            aria-live="polite"
            className={cx(
                'mb-6 flex flex-col gap-2 rounded-xl border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between',
                full ? 'border-amber-400/40 bg-amber-500/10 text-amber-100' : 'border-[rgba(212,175,78,0.25)] bg-[rgba(212,175,78,0.06)] text-[#e9ddf0]'
            )}
        >
            <p className="flex items-center gap-2 font-semibold">
                <span className="flex gap-1" aria-hidden="true">
                    {Array.from({ length: limit }, (_, index) => (
                        <span key={index} className={cx('h-2.5 w-6 rounded-full transition-colors', index < count ? 'bg-[#e7c165]' : 'bg-white/15')} />
                    ))}
                </span>
                {count} of {limit} selected
            </p>
            <p className="flex items-center gap-1.5 text-xs opacity-90">
                <Info size={14} aria-hidden="true" />
                {full
                    ? `That's the maximum of ${limit} per person. Remove one to swap it for another.`
                    : `You can register for up to ${limit} workshop${limit === 1 ? '' : 's'} at a time.`}
            </p>
        </div>
    )
}

export default function WorkshopCatalog({ catalog, registration }) {
    const { selections, selectionLimit, submitting, registeredModes, stateOf, selectionFor, pick, toggle } = registration
    const selectable = catalog.workshops.some((workshop) => stateOf(workshop) !== 'closed' && stateOf(workshop) !== 'registered')

    return (
        <section id="workshops" aria-labelledby="workshops-title" className="scroll-mt-28">
            <SectionIntro
                id="workshops-title"
                eyebrow="Step 1"
                title="Choose your workshops"
                description="Each workshop runs over two days. Pick online or offline for every workshop you add. Fees depend on the mode you choose."
            />
            {catalog.loading ? (
                <CatalogSkeleton />
            ) : catalog.workshops.length === 0 ? (
                <EmptyState title="Workshops are coming soon" description="We are lining up this year's workshops. Check back shortly to see the full list and register." />
            ) : (
                <>
                    {selectable && <SelectionMeter count={selections.length} limit={selectionLimit} />}
                    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {catalog.workshops.map((workshop, index) => (
                            <WorkshopCard
                                key={workshop.workshop_id}
                                index={index}
                                workshop={workshop}
                                selection={selectionFor(workshop.workshop_id)}
                                registeredMode={registeredModes.get(workshop.workshop_id) || ''}
                                state={stateOf(workshop)}
                                limit={selectionLimit}
                                disabled={submitting}
                                onPick={pick}
                                onToggle={toggle}
                            />
                        ))}
                    </ul>
                </>
            )}
        </section>
    )
}
