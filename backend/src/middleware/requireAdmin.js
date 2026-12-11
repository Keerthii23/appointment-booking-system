import User from '../models/User.js';

export const requireAdmin = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('role');
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ status: 'error', message: 'Administrator access required.' });
    }
    return next();
  } catch (error) {
    return next(error);
  }
};
