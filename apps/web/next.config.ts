import path from "node:path";
import type { NextConfig } from "next";

const API_URL = process.env.API_URL ?? "http://localhost:4000/api/v1";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  // Bản chạy độc lập cho Docker production (chỉ chứa file thật sự cần). Trong monorepo cần trỏ
  // tracing về thư mục gốc để gói được các dependency của pnpm workspace.
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname, "../../"),
  // Trình duyệt chỉ nói chuyện với cùng origin (/backend/...), nên cookie đăng nhập
  // hoạt động không cần CORS. Lưu ý: rewrites được cố định lúc build ở môi trường production.
  async rewrites() {
    return [{ source: "/backend/:path*", destination: `${API_URL}/:path*` }];
  },
};

export default nextConfig;
