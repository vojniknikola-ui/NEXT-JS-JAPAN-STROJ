import { requireAdminRole } from '@/lib/auth/adminSession';
import { checkAssistant } from '@/lib/sales/deepseek';

export async function POST(request: Request) {
  const auth = requireAdminRole(request,['admin','editor']);
  if ('response' in auth) return auth.response;
  if (request.headers.get('x-japanstroj-test') !== 'assistant' || request.headers.get('sec-fetch-site') === 'cross-site')
    return Response.json({ok:false,message:'Otvorite provjeru u administraciji.'},{status:403});
  // Run the same pipeline and quota as the shop, with a fixed non-customer sample.
  return Response.json(await checkAssistant(request.signal),{headers:{'Cache-Control':'private, no-store'}});
}
