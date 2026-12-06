export async function getServerSideProps({ query }) {
    const params = new URLSearchParams()
    Object.entries(query || {}).forEach(([key, value]) => {
        ;(Array.isArray(value) ? value : [value]).forEach((item) => {
            if (item !== undefined) params.append(key, item)
        })
    })
    const search = params.toString()
    return {
        redirect: {
            destination: `/anweshapass${search ? `?${search}` : ''}`,
            permanent: false,
        },
    }
}

export default function PassesRedirect() {
    return null
}
