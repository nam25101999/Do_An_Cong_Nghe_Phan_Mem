import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../middleware/validate.js';
import { HttpError } from '../../utils/http-error.js';
import { userId } from '../auth/auth.middleware.js';
import { designSchema } from './designs.schema.js';
import type { DesignsService } from './designs.service.js';

export function designsRoutes(service: DesignsService) {
  const router = Router();
  router.param('id', (_req, _res, next, value) => {
    if (!z.guid().safeParse(value).success) throw new HttpError(404, 'Không tìm thấy thiết kế này');
    next();
  });
  router.get('/', async (req, res) => { res.json({ designs: await service.list(userId(req)) }); });
  router.post('/', validate(designSchema), async (req, res) => { res.status(201).json({ design: await service.create(userId(req), req.body) }); });
  router.get('/:id', async (req, res) => { res.json({ design: await service.get(userId(req), req.params.id) }); });
  router.put('/:id', validate(designSchema), async (req, res) => {
    res.json({ design: await service.update(userId(req), String(req.params.id), req.body) });
  });
  router.delete('/:id', async (req, res) => { await service.remove(userId(req), req.params.id); res.status(204).end(); });
  return router;
}
