import { Skeleton } from '../Fest/festive'
import { EmptyState, cx } from '../Fest/ui'
import WorkshopCard from './WorkshopCard'
import { BODY_FONT, SectionTitle } from './theme'

const GRID = 'grid gap-8 sm:grid-cols-2 lg:grid-cols-3'

function CatalogSkeleton() {
    return (
        <ul className={GRID} aria-hidden="true">
            {[0, 1, 2].map((key) => (
                <li key={key} className="overflow-hidden rounded-lg border border-white/10 bg-black/60">
                    <Skeleton className="aspect-[4/5] w-full rounded-none" />
                    <div className="space-y-3 p-5">
                        <Skeleton className="h-4 w-2/3" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-11 w-full" />
                    </div>
                </li>
            ))}
        </ul>
    )
}

function SelectionCount({ count, limit }) {
    const full = count >= limit
    return (
        <p role="status" aria-live="polite" className={cx(BODY_FONT, '-mt-4 mb-10 text-center text-base text-[#e6e2d8]')}>
            <span className="font-semibold text-[#F2E279]">
                Selected {count} of {limit}
            </span>
            {full && <span> · That&apos;s the maximum per person. Remove one to swap it for another.</span>}
        </p>
    )
}

export default function WorkshopCatalog({ catalog, registration }) {
    const { selections, selectionLimit, submitting, registeredModes, stateOf, selectionFor, pick, toggle } = registration
    const selectable = catalog.workshops.some((workshop) => stateOf(workshop) !== 'closed' && stateOf(workshop) !== 'registered')
    const subtitle = selectionLimit === 1 ? 'Pick one, then choose online or offline' : `Pick up to ${selectionLimit}, then choose online or offline`

    return (
        <section id="workshops" aria-labelledby="workshops-title" className="scroll-mt-28">
            <SectionTitle id="workshops-title" title="Choose your workshops" subtitle={catalog.loading ? 'Each workshop runs over two days' : subtitle} />
            {catalog.loading ? (
                <CatalogSkeleton />
            ) : catalog.workshops.length === 0 ? (
                <EmptyState title="Workshops are coming soon" description="We are lining up this year's workshops. Check back shortly to see the full list and register." />
            ) : (
                <>
                    {selectable && <SelectionCount count={selections.length} limit={selectionLimit} />}
                    <ul className={GRID}>
                        {catalog.workshops.map((workshop) => (
                            <WorkshopCard
                                key={workshop.workshop_id}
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
