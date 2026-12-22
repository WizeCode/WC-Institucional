// Astro only types lowercase extensions; the camera saves photos as `.JPG`.
declare module "*.JPG" {
    const metadata: import("astro").ImageMetadata
    export default metadata
}
