import { Router } from 'express';
import { updateOrganizationSettings } from '../controllers/organization.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { requireRole } from '../../middleware/role.middleware';
import { requireTenant } from '../../middleware/tenant.middleware';

const organizationRouter = Router();

organizationRouter.use(authenticate, requireTenant);

organizationRouter.patch(
  '/settings',
  requireRole('super_admin', 'manager'),
  updateOrganizationSettings,
);

export default organizationRouter;
