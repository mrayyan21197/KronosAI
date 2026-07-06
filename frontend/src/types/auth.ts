export type UserRole = "super_admin" | "manager" | "hr";

export type User = {
  _id: string;
  name: string;
  email: string;
  role: UserRole | string;
  organizationId: string;
  createdAt?: string;
  updatedAt?: string;
};

export type Organization = {
  _id: string;
  name: string;
  slug: string;
  scoringThreshold: number;
  piiScrubbingEnabled: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type AuthSessionResponse = {
  success: boolean;
  user: User;
  organization: Organization;
};

export type AuthStoreState = {
  user: User | null;
  organization: Organization | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  hasCheckedSession: boolean;
};

export type AuthStoreActions = {
  setSession: (user: User, organization: Organization) => void;
  setOrganization: (organization: Organization) => void;
  clearSession: () => void;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  checkSession: () => Promise<void>;
};

export type AuthStore = AuthStoreState & AuthStoreActions;
