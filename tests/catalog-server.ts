import type { APIRequestContext } from '@playwright/test';

// Pages arrive with real parts when the server has a database. Tests that replace the API with
// invented parts need a server without one, and tests that open real parts need a server with one.
export async function serverHasCatalog(request: APIRequestContext) {
  return (await (await request.get('/sitemap.xml')).text()).includes('/product/');
}
