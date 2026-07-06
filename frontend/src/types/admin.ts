export type AdminMetrics = {
  provisionedTenants: number;
  globalIngestedResumes: number;
  activeBullmqQueueRuntimes: number;
};

export type AdminTenant = {
  _id: string;
  name: string;
  slug: string;
  createdAt: string;
  scoringThreshold: number;
  piiScrubbingEnabled: boolean;
  rootHrEmail: string;
  rootHrName: string;
  activeVacancies: number;
};

export type AdminTenantDetail = {
  organizationId: string;
  slug: string;
  totalCandidates: number;
  parsedPdfExtractions: number;
  openRouterRequestsEstimate: number;
  activeVacancies: number;
};

export type AdminLogEntry = {
  _id: string;
  message: string;
  timestamp: string;
  createdAt: string;
};

export type CreateHrUserPayload = {
  organizationId: string;
  name: string;
  email: string;
  password: string;
  role: "hr" | "manager";
};

export type AdminTenantUser = {
  _id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
};
export type ProvisionTenantPayload = {
  organizationName: string;
  slug: string;
  scoringThreshold: number;
  adminName: string;
  adminEmail: string;
  adminPassword: string;
};

export type ProvisionTenantResponse = {
  success: boolean;
  organization: {
    _id: string;
    name: string;
    slug: string;
    scoringThreshold: number;
    piiScrubbingEnabled: boolean;
  };
  user: {
    _id: string;
    name: string;
    email: string;
    role: string;
    organizationId: string;
  };
};
