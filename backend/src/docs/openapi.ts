/** Concise OpenAPI 3 spec served at /api/docs. Core flows documented; the
 *  route files remain the source of truth for the full surface. */
export const openapiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'VEX Marketplace API',
    version: '1.0.0',
    description: 'Multi-vendor e-commerce platform. Authenticate via Bearer access token; refresh tokens rotate in an HttpOnly cookie.',
  },
  servers: [{ url: '/api/v1' }],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
  },
  paths: {
    '/auth/register': { post: { summary: 'Create an account', tags: ['Auth'], requestBody: { content: { 'application/json': { schema: { type: 'object', properties: { name: { type: 'string' }, email: { type: 'string' }, password: { type: 'string' }, role: { type: 'string', enum: ['customer', 'seller'] } } } } } }, responses: { '201': { description: 'Created' } } } },
    '/auth/login': { post: { summary: 'Sign in (sets refresh cookie, returns access token; may require 2FA step)', tags: ['Auth'], responses: { '200': { description: 'OK' } } } },
    '/auth/refresh': { post: { summary: 'Rotate refresh token and get a new access token', tags: ['Auth'], responses: { '200': { description: 'OK' } } } },
    '/auth/oauth/providers': { get: { summary: 'List configured social login providers', tags: ['Auth'], responses: { '200': { description: 'OK' } } } },
    '/auth/oauth/{provider}': { get: { summary: 'Start Google/GitHub OAuth (redirects to the provider consent screen)', tags: ['Auth'], parameters: [{ name: 'provider', in: 'path', required: true, schema: { type: 'string', enum: ['google', 'github'] } }, { name: 'redirect', in: 'query', schema: { type: 'string' } }], responses: { '302': { description: 'Redirect to provider' } } } },
    '/auth/oauth/{provider}/callback': { get: { summary: 'OAuth callback: exchanges the code, sets the refresh cookie, redirects to the SPA', tags: ['Auth'], parameters: [{ name: 'provider', in: 'path', required: true, schema: { type: 'string', enum: ['google', 'github'] } }], responses: { '302': { description: 'Redirect to client' } } } },
    '/products': {
      get: { summary: 'Search products', tags: ['Products'], parameters: [
        { name: 'q', in: 'query', schema: { type: 'string' } },
        { name: 'category', in: 'query', schema: { type: 'string' } },
        { name: 'brand', in: 'query', schema: { type: 'string' } },
        { name: 'minPrice', in: 'query', schema: { type: 'number' } },
        { name: 'maxPrice', in: 'query', schema: { type: 'number' } },
        { name: 'minRating', in: 'query', schema: { type: 'number' } },
        { name: 'inStock', in: 'query', schema: { type: 'boolean' } },
        { name: 'sort', in: 'query', schema: { type: 'string', enum: ['price_asc', 'price_desc', 'newest', 'best_selling', 'rating', 'trending'] } },
        { name: 'page', in: 'query', schema: { type: 'integer' } },
      ], responses: { '200': { description: 'OK' } } },
      post: { summary: 'Create product (seller/admin)', tags: ['Products'], security: [{ bearerAuth: [] }], responses: { '201': { description: 'Created' } } },
    },
    '/cart': { get: { summary: 'Get cart (user via token, guest via x-guest-id header)', tags: ['Cart'], responses: { '200': { description: 'OK' } } } },
    '/orders/checkout': { post: { summary: 'Place order from cart (optimistic stock deduction, coupon, tax, shipping)', tags: ['Orders'], security: [{ bearerAuth: [] }], responses: { '201': { description: 'Created' } } } },
    '/payments/intent': { post: { summary: 'Create idempotent payment intent (mock/stripe)', tags: ['Payments'], security: [{ bearerAuth: [] }], responses: { '201': { description: 'Created' } } } },
    '/payments/mock/confirm': { post: { summary: 'Confirm mock payment (simulated webhook with retries)', tags: ['Payments'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'OK' } } } },
    '/orders/{id}/status': { patch: { summary: 'Advance order status (state machine enforced)', tags: ['Orders'], security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } } },
    '/admin/dashboard': { get: { summary: 'Platform analytics (revenue by day, top products/sellers, growth)', tags: ['Admin'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'OK' } } } },
  },
};
