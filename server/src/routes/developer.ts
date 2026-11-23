import { Router } from 'express';
import { analyzeDeveloper } from '../services/developerService';
import { assertUsername } from '../middleware/validateRepo';

const router = Router();

/**
 * GET /api/developer/:username
 * Full profile analysis for a GitHub user, inferred from public activity.
 */
router.get('/developer/:username', async (req, res, next) => {
  try {
    const username = assertUsername(req.params.username);
    const profile = await analyzeDeveloper(username);
    res.json(profile);
  } catch (err) {
    next(err);
  }
});

export default router;
