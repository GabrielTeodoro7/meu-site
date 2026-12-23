const CHANNEL = 'souoth';
const TOKEN_URL = 'https://id.kick.com/oauth/token';
const CHANNEL_URL = 'https://api.kick.com/public/v1/channels?slug=souoth';
const unknown = () => ({ status: 'unknown', checkedAt: null });

export async function readKickStatus({
  env = process.env,
  fetcher = globalThis.fetch,
  clock = () => new Date()
} = {}) {
  const client_id = env.KICK_CLIENT_ID;
  const client_secret = env.KICK_CLIENT_SECRET;
  if (!client_id?.trim() || !client_secret?.trim()) return unknown();

  try {
    // Bound the entire lookup, including the time spent reading both bodies.
    const signal = AbortSignal.timeout(6000);
    const auth = await fetcher(TOKEN_URL, {
      method: 'POST',
      body: new URLSearchParams({ grant_type: 'client_credentials', client_id, client_secret }),
      redirect: 'error',
      signal
    });
    if (!auth.ok) return unknown();
    const { access_token, token_type } = await auth.json();
    if (typeof access_token !== 'string' || !access_token.trim() ||
        typeof token_type !== 'string' || token_type.toLowerCase() !== 'bearer') {
      return unknown();
    }

    const response = await fetcher(CHANNEL_URL, {
      headers: { Authorization: 'Bearer ' + access_token },
      redirect: 'error',
      signal
    });
    if (!response.ok) return unknown();
    const { data } = await response.json();
    if (!Array.isArray(data) || data.length !== 1 || data[0]?.slug !== CHANNEL) {
      return unknown();
    }
    const isLive = data[0].stream?.is_live;
    if (typeof isLive !== 'boolean') return unknown();
    return { status: isLive ? 'live' : 'offline', checkedAt: clock().toISOString() };
  } catch {
    // No response bodies, tokens or exception details cross this boundary.
    return unknown();
  }
}
