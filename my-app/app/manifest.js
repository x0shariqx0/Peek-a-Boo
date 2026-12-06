// Web app manifest (Next.js file convention): the pkb-lift mark on obsidian.
export default function manifest() {
  return {
    name: "Peek-a-Boo",
    short_name: "Peek-a-Boo",
    description: "Static binary lifting tool",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#09090b",
    theme_color: "#09090b",
    icons: [
      { src: "/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
      { src: "/android-chrome-512x512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
