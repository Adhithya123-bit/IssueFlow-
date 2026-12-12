import mongoose from 'mongoose';

export const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

export const getIdString = (ref) => {
  if (!ref) return '';
  return ref._id ? ref._id.toString() : ref.toString();
};

export const isProjectOwner = (project, userId) => getIdString(project.owner) === userId;

export const isProjectAccessible = (project, userId) =>
  isProjectOwner(project, userId) ||
  project.members.some((member) => getIdString(member) === userId);

export const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const parseOptionalDate = (value, fieldLabel) => {
  if (value === undefined) return { provided: false, value: undefined };
  if (value === null || value === '') return { provided: true, value: null };

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return { error: `Invalid ${fieldLabel} format.` };
  }
  return { provided: true, value: parsed };
};
