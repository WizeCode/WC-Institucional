import useEmblaCarousel from "embla-carousel-react"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { useEffect, useState, type KeyboardEvent, type ReactNode } from "react"
import { Button } from "@/components/ui/button"

interface CarouselProps {
    previousLabel: string
    nextLabel: string
    /** Elements marked with `data-slide`. */
    children?: ReactNode
}

const BUTTON_CLASS =
    "pointer-events-auto h-10 w-10 touch-manipulation rounded-full border-gray-200 bg-white/90 shadow-lg hover:bg-white"

/**
 * Drag, buttons and arrow keys for slides that come ready from Astro, so their
 * content adds nothing to the JavaScript. Without JavaScript, the slides scroll.
 */
export function Carousel({
    previousLabel,
    nextLabel,
    children,
}: CarouselProps) {
    const [viewportRef, api] = useEmblaCarousel({
        align: "start",
        slides: "[data-slide]",
    })
    const [canScroll, setCanScroll] = useState({ previous: false, next: false })

    useEffect(() => {
        if (!api) return
        const update = () =>
            setCanScroll({
                previous: api.canScrollPrev(),
                next: api.canScrollNext(),
            })
        update()
        api.on("reInit", update).on("select", update)
        return () => {
            api.off("reInit", update).off("select", update)
        }
    }, [api])

    const scroll = (direction: "previous" | "next") => {
        const jump = matchMedia("(prefers-reduced-motion: reduce)").matches
        if (direction === "previous") api?.scrollPrev(jump)
        else api?.scrollNext(jump)
    }

    const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return
        event.preventDefault()
        scroll(event.key === "ArrowLeft" ? "previous" : "next")
    }

    return (
        <div
            role="region"
            aria-roledescription="carousel"
            className="relative w-full"
            onKeyDownCapture={handleKeyDown}
        >
            <div
                ref={viewportRef}
                className="overflow-hidden noscript:overflow-x-auto"
            >
                <div className="-ml-4 flex items-stretch pr-8">{children}</div>
            </div>
            <div className="pointer-events-none absolute inset-0 -top-20 z-10 flex items-center justify-between px-8 sm:top-20 noscript:hidden">
                <Button
                    variant="outline"
                    className={BUTTON_CLASS}
                    disabled={!canScroll.previous}
                    onClick={() => scroll("previous")}
                >
                    <ChevronLeftIcon />
                    <span className="sr-only">{previousLabel}</span>
                </Button>
                <Button
                    variant="outline"
                    className={BUTTON_CLASS}
                    disabled={!canScroll.next}
                    onClick={() => scroll("next")}
                >
                    <ChevronRightIcon />
                    <span className="sr-only">{nextLabel}</span>
                </Button>
            </div>
        </div>
    )
}
