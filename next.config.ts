import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  // Lets the dev server serve HMR/dev assets when you open it from a phone
  // on the same network (via the "Network: http://<lan-ip>:3000" URL next
  // dev prints) instead of localhost. Dev-only — production builds don't
  // have this origin check at all.
  allowedDevOrigins: ["192.168.50.49"],
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Nothing here should ever be framed by another site — that would
          // allow clickjacking, e.g. tricking the admin into "Remove party".
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Invite codes live in the URL; never send full URLs to other sites.
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
