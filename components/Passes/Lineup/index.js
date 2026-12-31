import PreviousArtists from './PreviousArtists'
import Rewind from './Rewind'
import UpcomingArtists from './UpcomingArtists'

/** The lineup part of /anweshapass: what is coming, a short rewind, and who was here before. */
export default function Lineup() {
    return (
        <>
            <UpcomingArtists />
            <Rewind />
            <PreviousArtists />
        </>
    )
}
