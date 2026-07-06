import { Router } from 'express';
import {
  createHrUser,
  getAdminLogs,
  getAdminMetrics,
  getAdminTenantDetail,
  getAdminTenants,
  getTenantUsers,
  provisionTenant,
  reprocessStuckResumes,
} from '../controllers/admin.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { requireRole } from '../../middleware/role.middleware';

const adminRouter = Router();

adminRouter.use(authenticate, requireRole('super_admin'));

adminRouter.get('/metrics', getAdminMetrics);
adminRouter.get('/tenants', getAdminTenants);
adminRouter.get('/tenants/:id', getAdminTenantDetail);
adminRouter.get('/tenants/:id/users', getTenantUsers);
adminRouter.get('/logs', getAdminLogs);
adminRouter.post('/provisions/tenant', provisionTenant);
adminRouter.post('/users', createHrUser);
adminRouter.post('/reprocess-stuck-resumes', reprocessStuckResumes);

export default adminRouter;
