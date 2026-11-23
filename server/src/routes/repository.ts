import { Router } from 'express';
import { analyzeRepository, compareRepositories } from '../services/repositoryService';
import { assertRepoParams } from '../middleware/validateRepo';
import { generatePdfReport } from '../services/pdfService';
import { getRepoHistory } from '../services/historyService';

const router = Router();

/**
 * GET /api/repository/:owner/:repo
 * Full aggregated health analysis for a single repository.
 */
router.get('/repository/:owner/:repo', async (req, res, next) => {
  try {
    const { owner, repo } = assertRepoParams(req.params.owner, req.params.repo);
    const analysis = await analyzeRepository(owner, repo);
    res.json(analysis);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/repository/:owner/:repo/history
 * Saved health snapshots for a repository (oldest first). Read-only: it never
 * triggers a new analysis, so it costs no GitHub API calls.
 */
router.get('/repository/:owner/:repo/history', (req, res, next) => {
  try {
    const { owner, repo } = assertRepoParams(req.params.owner, req.params.repo);
    res.setHeader('Cache-Control', 'no-store');
    res.json(getRepoHistory(owner, repo));
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/repository/:owner/:repo/compare/:owner2/:repo2
 * Two repositories' analyses side-by-side.
 */
router.get('/repository/:owner/:repo/compare/:owner2/:repo2', async (req, res, next) => {
  try {
    const a = assertRepoParams(req.params.owner, req.params.repo);
    const b = assertRepoParams(req.params.owner2, req.params.repo2);
    const comparison = await compareRepositories(a.owner, a.repo, b.owner, b.repo);
    res.json(comparison);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/repository/:owner/:repo/export
 * Returns a generated PDF report of the dashboard as a download.
 */
router.get('/repository/:owner/:repo/export', async (req, res, next) => {
  try {
    const { owner, repo } = assertRepoParams(req.params.owner, req.params.repo);
    const analysis = await analyzeRepository(owner, repo);
    const history = getRepoHistory(owner, repo);
    const pdf = await generatePdfReport(analysis, history.available ? history.points : []);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Length', pdf.length);
    res.setHeader('Content-Disposition', `attachment; filename="devpulse-${owner}-${repo}.pdf"`);
    res.setHeader('Cache-Control', 'no-store');
    res.send(pdf);
  } catch (err) {
    next(err);
  }
});

export default router;
