import { randomBytes, createHmac } from 'crypto';

// ============================================================================
// OAuth State (CSRF Protection)
// ============================================================================
const SECRET = process.env.OAUTH_STATE_SECRET ?? 'dev-oauth-state-secret-change-in-production';

/**
 * Generate a signed state parameter for OAuth CSRF protection.
 * Format: random_hex.signature_hex
 */
export function generateOAuthState(): string {
  const state = randomBytes(16).toString('hex');
  const signature = createHmac('sha256', SECRET).update(state).digest('hex');
  return `${state}.${signature}`;
}

/**
 * Validate an OAuth state parameter.
 * Returns true if the state is valid and hasn't been tampered with.
 */
export function validateOAuthState(state: string): boolean {
  if (!state) return false;
  
  const parts = state.split('.');
  if (parts.length !== 2) return false;
  
  const [originalState, signature] = parts as [string, string];
  
  if (!originalState || !signature) return false;
  
  const expectedSignature = createHmac('sha256', SECRET)
    .update(originalState)
    .digest('hex');
  
  // Use timing-safe comparison
  if (signature.length !== expectedSignature.length) return false;
  
  const sigBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSignature);
  
  let mismatch = 0;
  for (let i = 0; i < sigBuffer.length; i++) {
    mismatch |= sigBuffer[i]! ^ expectedBuffer[i]!;
  }
  
  return mismatch === 0;
}
