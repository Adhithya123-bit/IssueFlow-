import mongoose from 'mongoose';

export const ACTIVITY_ACTIONS = [
  'issue_created',
  'issue_assigned',
  'issue_unassigned',
  'status_changed',
  'priority_changed',
  'issue_updated',
  'due_date_changed',
  'comment_added',
  'issue_deleted',
];

const activitySchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project reference is required'],
      index: true,
    },
    issue: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Issue',
      default: null,
      index: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Actor reference is required'],
    },
    action: {
      type: String,
      enum: {
        values: ACTIVITY_ACTIONS,
        message: 'Invalid activity action type',
      },
      required: true,
    },
    description: {
      type: String,
      required: [true, 'Activity description is required'],
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

activitySchema.index({ issue: 1, createdAt: -1 });
activitySchema.index({ project: 1, createdAt: -1 });

const Activity = mongoose.model('Activity', activitySchema);

export default Activity;
