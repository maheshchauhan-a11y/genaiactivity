import type { Config } from '@netlify/functions';
import { handleApiRequest } from '../../backend/api.ts';

// All /api/* requests (game AI calls and the Admin API key panel) run here.
export default async (req: Request) => handleApiRequest(req);

export const config: Config = {
  path: '/api/*',
};
