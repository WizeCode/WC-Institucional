import satori from "satori"
import sharp from "sharp"
import { sharingImage } from "../data/sharing-image.data"
import { siteMetadata } from "../data/site.data"

const PURPLE = "#7849cb"

type Style = Record<string, string | number>

const box = (style: Style, children?: unknown, type = "div") => ({
    type,
    props: { style: { display: "flex", ...style }, children },
})

const glow = (opacity: number, style: Style) =>
    box({
        position: "absolute",
        borderRadius: "50%",
        background: `radial-gradient(circle closest-side, rgba(120,73,203,${opacity}) 0%, transparent 70%)`,
        ...style,
    })

/** Static TTF from Google Fonts: the renderer does not read the WOFF2 of the pages. */
async function loadGeom(weight: 400 | 700) {
    const get = async (url: string) => {
        const response = await fetch(url, {
            signal: AbortSignal.timeout(30_000),
        })
        if (!response.ok) throw new Error(`${url}: ${response.status}`)
        return response
    }
    const css = await get(
        `https://fonts.googleapis.com/css2?family=Geom:wght@${weight}`
    ).then((response) => response.text())
    const url = css.match(/src: url\(([^)]+)\)/)?.[1]
    if (!url) throw new Error("Google Fonts não devolveu a fonte Geom.")
    return {
        name: "Geom",
        weight,
        style: "normal" as const,
        data: await get(url).then((response) => response.arrayBuffer()),
    }
}

/** The PNG shown when a link is shared, drawn as the Next site drew it. */
export async function renderSharingImage() {
    const { width, height } = siteMetadata.sharing.image
    const { wordmark, tagline, highlight, domain } = sharingImage
    const letters = { fontSize: 72, fontWeight: 700, letterSpacing: "-3px" }

    const tree = box(
        {
            width: "100%",
            height: "100%",
            flexDirection: "column",
            justifyContent: "center",
            padding: "80px",
            boxSizing: "border-box",
            background: "linear-gradient(135deg, #0f101f 0%, #1a0a2e 100%)",
            fontFamily: "Geom",
            position: "relative",
            overflow: "hidden",
        },
        [
            glow(0.35, { top: -120, right: -120, width: 480, height: 480 }),
            glow(0.18, { bottom: -80, left: 200, width: 320, height: 320 }),
            box({ alignItems: "baseline", marginBottom: "28px" }, [
                box({ ...letters, color: "#ffffff" }, wordmark[0], "span"),
                box({ ...letters, color: PURPLE }, wordmark[1], "span"),
            ]),
            box(
                {
                    flexDirection: "column",
                    fontSize: 36,
                    fontWeight: 400,
                    color: "#e2e2e2",
                    maxWidth: 820,
                    lineHeight: 1.35,
                },
                [tagline, " ", box({ color: "#a78bfa" }, highlight, "span")]
            ),
            box(
                {
                    position: "absolute",
                    bottom: 72,
                    left: 80,
                    alignItems: "center",
                    gap: 10,
                },
                [
                    box({
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        background: PURPLE,
                    }),
                    box(
                        {
                            fontSize: 22,
                            color: "rgba(255,255,255,0.45)",
                            fontWeight: 400,
                            letterSpacing: "0.5px",
                        },
                        domain,
                        "span"
                    ),
                ]
            ),
        ]
    )

    const svg = await satori(tree as Parameters<typeof satori>[0], {
        width,
        height,
        fonts: await Promise.all([loadGeom(400), loadGeom(700)]),
    })
    return sharp(Buffer.from(svg)).png().toBuffer()
}
