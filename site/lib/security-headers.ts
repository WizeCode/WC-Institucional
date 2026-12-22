/**
 * Headers of every response. `edge-rules.ts` puts them on static files; what the
 * Worker answers with code sets them itself.
 */
export const securityHeaders = ({ isPreview }: { isPreview: boolean }) => ({
    "X-Frame-Options": "DENY",
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
    "Cross-Origin-Opener-Policy": "same-origin",
    // Only production may be indexed.
    ...(isPreview ? { "X-Robots-Tag": "noindex, nofollow" } : {}),
})
