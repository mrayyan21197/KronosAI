import { z } from 'zod';
import { Organization } from '../../models/Organization.model';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';

const updateOrganizationSettingsSchema = z.object({
  scoringThreshold: z
    .number()
    .min(0, { error: 'scoringThreshold must be at least 0' })
    .max(100, { error: 'scoringThreshold must be at most 100' })
    .optional(),
  piiScrubbingEnabled: z.boolean().optional(),
});

export const updateOrganizationSettings = asyncHandler(async (req, res) => {
  const organizationId = req.organizationId;

  if (organizationId === undefined) {
    throw new ApiError(401, 'Unauthorized');
  }

  const parsed = updateOrganizationSettingsSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new ApiError(
      400,
      parsed.error.issues[0]?.message ?? 'Invalid request body',
    );
  }

  if (Object.keys(parsed.data).length === 0) {
    throw new ApiError(400, 'At least one setting must be provided');
  }

  const organization = await Organization.findOneAndUpdate(
    { _id: organizationId },
    parsed.data,
    { new: true },
  );

  if (organization === null) {
    throw new ApiError(404, 'Organization not found');
  }

  res.status(200).json({
    success: true,
    organization: organization.toObject(),
  });
});
