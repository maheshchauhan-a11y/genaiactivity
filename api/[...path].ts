import express from 'express';
import { createApiApp } from '../src/server/api';

// One function for every /api route. While this copy of the function stays warm,
// all routes share the same API key in memory.
const app = createApiApp();

export default function handler(req: express.Request, res: express.Response) {
  return app(req, res);
}
