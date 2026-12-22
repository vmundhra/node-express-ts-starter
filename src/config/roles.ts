const allRoles = {
  user: [] as const,
  admin: ['getUsers', 'manageUsers'] as const,
};

type Role = keyof typeof allRoles;
type RoleRights = (typeof allRoles)[Role];

const roles = Object.keys(allRoles) as [Role, ...Role[]];

// Generics moved to the Map constructor
const roleRights = new Map<Role, RoleRights>(Object.entries(allRoles) as [Role, RoleRights][]);

export { roles, roleRights, type Role, type RoleRights };
