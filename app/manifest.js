export default function manifest() {
  return {
    name: "BINZZ DEPLOY",
    short_name: "BINZZ",
    description: "Deploy Website ke Vercel dengan Mudah",
    start_url: "/",
    display: "standalone",
    background_color: "#040616",
    theme_color: "#040616",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
