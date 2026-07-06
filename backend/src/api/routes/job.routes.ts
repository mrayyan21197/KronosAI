import { Router } from 'express';
import {
  createJob,
  getJobById,
  getJobs,
  toggleJobStatus,
} from '../controllers/job.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { requireTenant } from '../../middleware/tenant.middleware';

const jobRouter = Router();

jobRouter.use(authenticate, requireTenant);

jobRouter.post('/', createJob);
jobRouter.get('/', getJobs);
jobRouter.get('/:id', getJobById);
jobRouter.patch('/:id/status', toggleJobStatus);

export default jobRouter;
