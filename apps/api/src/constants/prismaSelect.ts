export const USER_SELECT = {
  id: true,
  name: true,
  email: true,
  avatar: true,
  whatsapp: true,
  instagram: true,
  contactPreference: true,
  createdAt: true,
  updatedAt: true
} as const;

export const PUBLIC_POST_USER_SELECT = {
  id: true,
  name: true,
  avatar: true,
  whatsapp: true,
  instagram: true,
  contactPreference: true,
  createdAt: true,
  updatedAt: true
} as const;

export const PUBLIC_AUTHOR_SELECT = {
  id: true,
  name: true,
  avatar: true
} as const;
