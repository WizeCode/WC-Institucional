/**
 * Theme choice of the visitor. `theme-script.astro` applies the saved one
 * before the first paint; this module only changes it. Key and values are the
 * ones the current site already saved in the visitor's browser.
 */
const STORAGE_KEY = "theme"

/** Colours change at once: hundreds of elements fading look like a glitch. */
function withoutTransitions(change: () => void) {
    const style = document.createElement("style")
    style.textContent = "*,*::before,*::after{transition:none!important}"
    document.head.appendChild(style)
    change()
    // Forces the new colours to be computed while transitions are still off.
    void getComputedStyle(document.body).color
    setTimeout(() => style.remove(), 1)
}

function setTheme(theme: "dark" | "light") {
    const root = document.documentElement
    withoutTransitions(() => {
        root.classList.remove("dark", "light")
        root.classList.add(theme)
        root.style.colorScheme = theme
    })
    try {
        localStorage.setItem(STORAGE_KEY, theme)
    } catch {
        // Storage blocked: the choice lasts until the next page.
    }
}

export function toggleTheme() {
    const isDark = document.documentElement.classList.contains("dark")
    const change = () => setTheme(isDark ? "light" : "dark")
    if (document.startViewTransition) document.startViewTransition(change)
    else change()
}

/** Whether a key pressed here is text, not a shortcut. */
export function isTyping(target: EventTarget | null) {
    return (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
            ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) ||
            // The Select of the forms, which jumps to the letter typed.
            target.closest("[role=combobox], [role=listbox]") !== null)
    )
}
