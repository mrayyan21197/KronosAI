import { Router } from 'express';
import {
  createScheduleInvite,
  generateAssessmentForCandidate,
  getCandidateById,
  getCandidateMetrics,
  getCandidates,
  getDashboardStats,
  updateCandidateStatus,
} from '../controllers/candidate.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { requireRole } from '../../middleware/role.middleware';
import { requireTenant } from '../../middleware/tenant.middleware';

const candidateRouter = Router();

candidateRouter.use(authenticate, requireTenant);

candidateRouter.get('/dashboard', getDashboardStats);
candidateRouter.get('/metrics', getCandidateMetrics);
candidateRouter.get('/', getCandidates);
candidateRouter.get('/:id', getCandidateById);
candidateRouter.patch(
  '/:id/status',
  requireRole('super_admin', 'manager', 'hr'),
  updateCandidateStatus,
);
candidateRouter.post(
  '/:id/generate-assessment',
  requireRole('super_admin', 'manager', 'hr'),
  generateAssessmentForCandidate,
);
candidateRouter.post(
  '/:id/schedule-invite',
  requireRole('super_admin', 'manager', 'hr'),
  createScheduleInvite,
);

export default candidateRouter;
