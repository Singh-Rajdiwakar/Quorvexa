import User from '../models/User.js';
import Chat from '../models/Chat.js';
import Message from '../models/Message.js';
import Report from '../models/Report.js';

export async function getMe(req, res, next) {
  try {
    const user = await User.findById(req.user.userId).lean();
    res.json(user);
  } catch (error) {
    next(error);
  }
}

export async function searchUsers(req, res, next) {
  try {
    const q = req.query.q || '';
    const users = await User.find({
      $or: [{ name: { $regex: q, $options: 'i' } }, { username: { $regex: q, $options: 'i' } }]
    })
      .select('name username avatarUrl lastSeenAt')
      .limit(30)
      .lean();
    res.json(users);
  } catch (error) {
    next(error);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const allowed = (({ name, bio, avatarUrl, customStatus }) => ({ name, bio, avatarUrl, customStatus }))(req.body);
    const user = await User.findByIdAndUpdate(req.user.userId, allowed, { new: true }).lean();
    res.json(user);
  } catch (error) {
    next(error);
  }
}

export async function blockUser(req, res, next) {
  try {
    await User.findByIdAndUpdate(req.user.userId, { $addToSet: { blockedUsers: req.params.userId } });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function unblockUser(req, res, next) {
  try {
    await User.findByIdAndUpdate(req.user.userId, { $pull: { blockedUsers: req.params.userId } });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function updatePrivacy(req, res, next) {
  try {
    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { $set: { privacy: req.body } },
      { new: true }
    ).lean();
    res.json(user?.privacy || {});
  } catch (error) {
    next(error);
  }
}

export async function updateNotifications(req, res, next) {
  try {
    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { $set: { notificationPrefs: req.body } },
      { new: true }
    ).lean();
    res.json(user?.notificationPrefs || {});
  } catch (error) {
    next(error);
  }
}

export async function reportUser(req, res, next) {
  try {
    const report = await Report.create({
      reporterId: req.user.userId,
      targetUserId: req.params.userId,
      reason: req.body.reason || 'Inappropriate behavior',
      chatId: req.body.chatId || null
    });
    res.status(201).json(report);
  } catch (error) {
    next(error);
  }
}

export async function exportMyData(req, res, next) {
  try {
    const user = await User.findById(req.user.userId).lean();
    const chats = await Chat.find({ 'members.userId': req.user.userId }).lean();
    const messages = await Message.find({ senderId: req.user.userId }).lean();
    res.json({ user, chats, messages });
  } catch (error) {
    next(error);
  }
}

export async function deleteMyAccount(req, res, next) {
  try {
    const hard = req.query.hard === 'true';
    if (hard) {
      await User.findByIdAndDelete(req.user.userId);
      await Message.deleteMany({ senderId: req.user.userId });
      await Chat.updateMany({}, { $pull: { members: { userId: req.user.userId } } });
    } else {
      await User.findByIdAndUpdate(req.user.userId, {
        $set: {
          deletedAt: new Date(),
          isBanned: true,
          refreshTokens: [],
          customStatus: 'Deleted account'
        }
      });
    }
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
