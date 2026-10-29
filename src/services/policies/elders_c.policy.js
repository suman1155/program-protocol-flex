const isPrimary = (u) => u.profile === 'Primary_c';

export const select = (record, user) => {
  if (!user) return false;
  return true;
};

export const insert = (record, user) => {
  if (!user) return false;
  return isPrimary(user);
};

export const update = (record, user) => {
  if (!user) return false;
  return isPrimary(user);
};

export const remove = (record, user) => {
  if (!user) return false;
  return isPrimary(user);
};
