import { Menu, XIcon } from "lucide-react"
import { useEffect, useState, type MouseEvent, type ReactNode } from "react"
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import {
    Sheet,
    SheetClose,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet"

interface MobileMenuProps {
    /** An entry without `href` opens the submenu passed as `children`. */
    items: { label: string; href?: string }[]
    openLabel: string
    closeLabel: string
    /** Slots, optional because Astro does not see them when checking types. */
    logo?: ReactNode
    contact?: ReactNode
    children: ReactNode
}

/**
 * Button and side panel with the menu on small screens. Logo, contact link and
 * submenu come ready from Astro through slots.
 */
export function MobileMenu({
    items,
    openLabel,
    closeLabel,
    logo,
    contact,
    children,
}: MobileMenuProps) {
    const [isOpen, setIsOpen] = useState(false)

    useEffect(() => {
        // Same width as Tailwind's `lg`, where the desktop menu takes over.
        const desktop = window.matchMedia("(min-width: 64rem)")
        const close = () => setIsOpen(false)
        desktop.addEventListener("change", close)
        return () => desktop.removeEventListener("change", close)
    }, [])

    // Going back must not show the page with the menu still open.
    const closeOnNavigate = (event: MouseEvent) => {
        if ((event.target as Element).closest("a")) setIsOpen(false)
    }

    return (
        <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger
                aria-label={openLabel}
                // `after` enlarges the touch area without changing the look.
                className="relative rounded-sm outline-none after:absolute after:-inset-3 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
                <Menu size={20} />
            </SheetTrigger>

            <SheetContent
                className="overflow-y-auto outline-none"
                showCloseButton={false}
                aria-describedby={undefined}
                onClick={closeOnNavigate}
                // Focus goes to the panel, not to its first link: Tab works
                // from there and no link opens highlighted.
                onOpenAutoFocus={(event) => {
                    event.preventDefault()
                    ;(event.currentTarget as HTMLElement).focus()
                }}
            >
                <SheetHeader>
                    <SheetTitle>{logo}</SheetTitle>
                </SheetHeader>

                <div className="flex flex-col gap-8 p-4 pt-0">
                    <Accordion
                        className="flex w-full flex-col gap-4"
                        type="single"
                        collapsible
                    >
                        {items.map(({ label, href }) =>
                            href ? (
                                <a
                                    key={label}
                                    href={href}
                                    className="text-[14px] font-semibold"
                                >
                                    {label}
                                </a>
                            ) : (
                                <AccordionItem
                                    key={label}
                                    className="border-none"
                                    value={label}
                                >
                                    <AccordionTrigger className="py-0 text-[14px] font-semibold hover:no-underline focus-visible:ring-0 focus-visible:ring-offset-0">
                                        {label}
                                    </AccordionTrigger>
                                    <AccordionContent className="mt-4">
                                        {children}
                                    </AccordionContent>
                                </AccordionItem>
                            )
                        )}
                    </Accordion>

                    <div className="flex flex-col gap-2">{contact}</div>
                </div>

                <SheetClose asChild>
                    <Button
                        variant="ghost"
                        className="absolute top-3 right-3"
                        size="icon-sm"
                        aria-label={closeLabel}
                    >
                        <XIcon />
                    </Button>
                </SheetClose>
            </SheetContent>
        </Sheet>
    )
}
