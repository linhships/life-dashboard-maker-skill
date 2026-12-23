import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // `npm run dev` only accepts its own scripts from localhost. Opened over
  // Tailscale the page would show but nothing would react to a tap, so the
  // tailnet's addresses are allowed. `npm run serve` has no such limit.
  allowedDevOrigins: ["*.ts.net"],
};

export default nextConfig;
