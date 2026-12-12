import Notification from '../models/Notification.js';
import { isValidObjectId } from '../utils/projectAccess.js';

export const getNotifications = async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 15));
    const skip = (page - 1) * limit;

    const filter = { recipient: req.user.id };
    if (req.query.isRead === 'true') {
      filter.isRead = true;
    } else if (req.query.isRead === 'false') {
      filter.isRead = false;
    }

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(filter)
        .populate('sender', 'name email')
        .populate('project', 'name')
        .populate('issue', 'title')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Notification.countDocuments(filter),
      Notification.countDocuments({ recipient: req.user.id, isRead: false }),
    ]);

    return res.status(200).json({
      status: 'success',
      notifications,
      unreadCount,
      pagination: {
        page,
        limit,
        total,
        hasMore: skip + notifications.length < total,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const getUnreadCount = async (req, res, next) => {
  try {
    const unreadCount = await Notification.countDocuments({
      recipient: req.user.id,
      isRead: false,
    });

    return res.status(200).json({
      status: 'success',
      unreadCount,
    });
  } catch (error) {
    return next(error);
  }
};

export const markAsRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ status: 'error', message: 'Invalid notification ID.' });
    }

    const notification = await Notification.findById(id);
    if (!notification) {
      return res.status(404).json({ status: 'error', message: 'Notification not found.' });
    }

    if (notification.recipient.toString() !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'You do not have permission to modify this notification.',
      });
    }

    if (!notification.isRead) {
      notification.isRead = true;
      await notification.save();
    }

    return res.status(200).json({
      status: 'success',
      notification,
    });
  } catch (error) {
    return next(error);
  }
};

export const markAllAsRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { recipient: req.user.id, isRead: false },
      { $set: { isRead: true } }
    );

    return res.status(200).json({
      status: 'success',
      message: 'All notifications marked as read.',
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteNotification = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ status: 'error', message: 'Invalid notification ID.' });
    }

    const notification = await Notification.findById(id);
    if (!notification) {
      return res.status(404).json({ status: 'error', message: 'Notification not found.' });
    }

    if (notification.recipient.toString() !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'You do not have permission to delete this notification.',
      });
    }

    await notification.deleteOne();

    return res.status(200).json({
      status: 'success',
      message: 'Notification deleted.',
    });
  } catch (error) {
    return next(error);
  }
};
