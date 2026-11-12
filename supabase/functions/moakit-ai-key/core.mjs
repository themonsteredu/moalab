// Only reviewed production integrations may read the shared key. Adding a
// project also requires authentication and usage limits in that app's API.
const OWNER = 'team_XboDIrxx45loHnmZwo54PKam';
const PROJECTS = new Map([
  ['prj_2CkId4Qskd3OTpBi4Pz3rnGXiS3B', '3class'],
]);

export function allowedCaller(claims) {
  const project = PROJECTS.get(claims.project_id);
  return Boolean(project && claims.owner_id === OWNER &&
    claims.owner === 'themonsteredu' && claims.project === project &&
    claims.environment === 'production' &&
    claims.sub === `owner:themonsteredu:project:${project}:environment:production`);
}

const json = (status, body) => new Response(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
});

export function createHandler({ verifyToken, readKey }) {
  return async (req) => {
    if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });
    const token = req.headers.get('x-moakit-oidc');
    if (!token || token.length > 12000) return json(401, { error: 'unauthorized' });
    try {
      const claims = await verifyToken(token);
      if (!allowedCaller(claims)) return json(403, { error: 'forbidden' });
    } catch { return json(401, { error: 'unauthorized' }); }
    let action;
    try {
      const text = await req.text();
      if (text.length > 200) return json(400, { error: 'invalid_request' });
      action = JSON.parse(text).action;
      if (!['status', 'key'].includes(action)) return json(400, { error: 'invalid_action' });
    } catch { return json(400, { error: 'invalid_request' }); }
    try {
      const key = await readKey();
      const configured = typeof key === 'string' && key.startsWith('sk-ant-');
      if (action === 'status') return json(200, { configured });
      // This response is only available to the verified app SERVER. The app
      // must never relay it to a browser. No browser CORS headers are provided.
      return json(200, { key: configured ? key : null });
    } catch { return json(503, { error: 'settings_unavailable' }); }
  };
}
