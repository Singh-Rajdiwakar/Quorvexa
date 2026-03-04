import Report from '../models/Report.js';
import User from '../models/User.js';

export async function listReports(req, res, next) {
  try {
    const status = req.query.status || 'open';
    const filter = status === 'all' ? {} : { status };
    const reports = await Report.find(filter)
      .populate('reporterId', 'name username email')
      .populate('targetUserId', 'name username email isBanned')
      .sort({ createdAt: -1 })
      .lean();
    res.json(reports);
  } catch (error) {
    next(error);
  }
}

export async function updateReport(req, res, next) {
  try {
    const report = await Report.findByIdAndUpdate(
      req.params.reportId,
      {
        $set: {
          status: req.body.status || 'reviewed',
          notes: req.body.notes || '',
          reviewedBy: req.user.userId
        }
      },
      { new: true }
    ).lean();
    res.json(report);
  } catch (error) {
    next(error);
  }
}

export async function banUser(req, res, next) {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { $set: { isBanned: true, refreshTokens: [] } },
      { new: true }
    )
      .select('name username email isBanned')
      .lean();
    res.json(user);
  } catch (error) {
    next(error);
  }
}

export async function unbanUser(req, res, next) {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { $set: { isBanned: false } },
      { new: true }
    )
      .select('name username email isBanned')
      .lean();
    res.json(user);
  } catch (error) {
    next(error);
  }
}
