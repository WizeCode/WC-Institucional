interface Dot {
    x: number
    y: number
    shiftX: number
    shiftY: number
    radius: number
    alpha: number
    targetAlpha: number
    speedX: number
    speedY: number
    magnetism: number
}

/** The higher, the less the dots move with the mouse. */
const STATICITY = 50
/** Dots fade out over this distance from the border, in pixels. */
const EDGE = 20

/** Draws the background of `particles.astro`, which has the settings. */
export function startParticles(element: HTMLElement) {
    const canvas = element.querySelector("canvas")!
    const context = canvas.getContext("2d")
    if (!context) return

    const { color } = element.dataset
    const quantity = Number(element.dataset.quantity)
    const ease = Number(element.dataset.ease)
    const lessMotion = matchMedia("(prefers-reduced-motion: reduce)")
    const mouse = { x: 0, y: 0 }
    let width = 0
    let height = 0
    let dots: Dot[] = []
    let frame = 0
    let isVisible = false

    const createDot = (): Dot => ({
        x: Math.random() * width,
        y: Math.random() * height,
        shiftX: 0,
        shiftY: 0,
        radius: Math.floor(Math.random() * 2) + 0.4,
        alpha: 0,
        targetAlpha: Math.random() * 0.6 + 0.1,
        speedX: (Math.random() - 0.5) * 0.1,
        speedY: (Math.random() - 0.5) * 0.1,
        magnetism: 0.1 + Math.random() * 4,
    })

    /** Distance to the closest border; negative when outside. */
    const edgeDistance = ({ x, y, shiftX, shiftY, radius }: Dot) =>
        Math.min(
            x + shiftX,
            width - x - shiftX,
            y + shiftY,
            height - y - shiftY
        ) - radius

    function move(dot: Dot) {
        const pull = dot.magnetism / STATICITY
        dot.x += dot.speedX
        dot.y += dot.speedY
        dot.shiftX += (mouse.x * pull - dot.shiftX) / ease
        dot.shiftY += (mouse.y * pull - dot.shiftY) / ease
    }

    function draw(fadeStep: number) {
        context!.clearRect(0, 0, width, height)
        context!.fillStyle = color!
        for (const dot of dots) {
            const nearEdge = Math.max(edgeDistance(dot), 0) / EDGE
            dot.alpha =
                nearEdge > 1
                    ? Math.min(dot.alpha + fadeStep, dot.targetAlpha)
                    : dot.targetAlpha * nearEdge
            context!.globalAlpha = dot.alpha
            context!.beginPath()
            context!.arc(
                dot.x + dot.shiftX,
                dot.y + dot.shiftY,
                dot.radius,
                0,
                2 * Math.PI
            )
            context!.fill()
        }
    }

    function animate() {
        draw(0.02)
        dots.forEach(move)
        dots = dots.map((dot) =>
            dot.x < -dot.radius ||
            dot.x > width + dot.radius ||
            dot.y < -dot.radius ||
            dot.y > height + dot.radius
                ? createDot()
                : dot
        )
        frame = requestAnimationFrame(animate)
    }

    function update() {
        cancelAnimationFrame(frame)
        if (!isVisible) return
        if (lessMotion.matches) draw(1)
        else frame = requestAnimationFrame(animate)
    }

    new ResizeObserver(([{ contentRect }]) => {
        width = contentRect.width
        height = contentRect.height
        canvas.width = width * devicePixelRatio
        canvas.height = height * devicePixelRatio
        context.scale(devicePixelRatio, devicePixelRatio)
        dots = Array.from({ length: quantity }, createDot)
        update()
    }).observe(element)

    new IntersectionObserver(([entry]) => {
        isVisible = entry.isIntersecting
        update()
    }).observe(element)

    lessMotion.addEventListener("change", update)

    addEventListener(
        "mousemove",
        ({ clientX, clientY }) => {
            if (!isVisible) return
            const { left, top } = element.getBoundingClientRect()
            const x = clientX - left - width / 2
            const y = clientY - top - height / 2
            if (Math.abs(x) >= width / 2 || Math.abs(y) >= height / 2) return
            mouse.x = x
            mouse.y = y
        },
        { passive: true }
    )
}
