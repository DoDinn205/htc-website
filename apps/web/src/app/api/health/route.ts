// Health check cho Docker (middleware bỏ qua đường dẫn /api).
export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json({ status: 'ok', service: 'htc-web' });
}
