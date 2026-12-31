import { useEffect, useRef } from 'react'

/**
 * Soft light in the colours of a picture. The image is averaged down to a few pixels on a
 * canvas and stretched by the GPU, so it looks like a huge blur but costs no filter at all.
 * The canvas is never read back, so posters from other domains are fine.
 */
export default function Glow({ src, className }) {
    const canvasRef = useRef(null)

    useEffect(() => {
        const canvas = canvasRef.current
        const ctx = canvas.getContext('2d')
        let current = true
        const image = new Image()
        image.decoding = 'async'
        image.onload = () => {
            if (!current) return
            const tiny = document.createElement('canvas')
            tiny.width = 7
            tiny.height = 5
            const small = tiny.getContext('2d')
            small.imageSmoothingQuality = 'high'
            small.drawImage(image, 0, 0, 7, 5)
            ctx.imageSmoothingQuality = 'high'
            // Crop half a pixel all round so the stretched edges do not smear.
            ctx.drawImage(tiny, 0.5, 0.5, 6, 4, 0, 0, canvas.width, canvas.height)
            canvas.style.opacity = 1
        }
        image.src = src
        return () => {
            current = false
            image.onload = null
        }
    }, [src])

    return <canvas ref={canvasRef} width={96} height={64} className={className} style={{ opacity: 0 }} aria-hidden="true" />
}
