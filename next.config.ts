import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  devIndicators: false, // no developer badge over the product while showing it to a client
};

export default nextConfig;
