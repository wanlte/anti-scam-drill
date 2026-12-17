import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // 允许内置预览面板以 127.0.0.1 访问 dev 资源，避免 HMR/字体被跨源拦截
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  // 批次 4：路由收敛。旧入口一律重定向到新的结构（/cases 已恢复独立页）。
  async redirects() {
    return [
      { source: '/scenarios', destination: '/', permanent: true },
      { source: '/report', destination: '/scorecard', permanent: false },
      { source: '/personas', destination: '/train?setup=persona', permanent: true },
    ];
  },
  // L3 兜底：静态导出（部署时若用 L3，取消下面注释；正常 L1/L2 动态部署请保持注释）
  // output: 'export',
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
