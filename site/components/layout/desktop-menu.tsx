import type { ReactNode } from "react"
import {
    NavigationMenu,
    NavigationMenuContent,
    NavigationMenuItem,
    NavigationMenuLink,
    NavigationMenuList,
    NavigationMenuTrigger,
} from "@/components/ui/navigation-menu"

interface DesktopMenuProps {
    /** An entry without `href` opens the submenu passed as `children`. */
    items: { label: string; href?: string }[]
    children: ReactNode
}

/**
 * Menu links with the Serviços submenu. The submenu comes ready from Astro, so
 * its icons and texts add nothing to the JavaScript.
 */
export function DesktopMenu({ items, children }: DesktopMenuProps) {
    return (
        <NavigationMenu>
            <NavigationMenuList>
                {items.map(({ label, href }) => (
                    <NavigationMenuItem key={label}>
                        {href ? (
                            <NavigationMenuLink
                                className="group inline-flex items-center justify-center rounded-md bg-background px-4 py-2 text-[14px] font-medium transition-colors hover:bg-muted"
                                href={href}
                            >
                                {label}
                            </NavigationMenuLink>
                        ) : (
                            <>
                                <NavigationMenuTrigger className="px-4 py-2 text-[14px] font-medium">
                                    {label}
                                </NavigationMenuTrigger>
                                <NavigationMenuContent>
                                    {children}
                                </NavigationMenuContent>
                            </>
                        )}
                    </NavigationMenuItem>
                ))}
            </NavigationMenuList>
        </NavigationMenu>
    )
}
