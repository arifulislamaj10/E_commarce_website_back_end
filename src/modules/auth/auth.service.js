import ApiError from '../../utils/ApiError.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../../utils/token.js';
import { User } from '../users/user.model.js';

const issueTokens = (user) => {
  const payload = { id: user._id.toString(), role: user.role };
  return {
    accessToken: signAccessToken(payload),
    refreshToken: signRefreshToken(payload),
  };
};

export const authService = {
  async register({ name, email, phone, password }) {
    const exists = await User.findOne({ email });
    if (exists) throw ApiError.conflict('An account with this email already exists');

    const user = new User({ name, email, phone });
    await user.setPassword(password);
    await user.save();

    return { user: user.toSafeJSON(), tokens: issueTokens(user) };
  },

  async login({ email, password }) {
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !user.isActive) throw ApiError.unauthorized('Invalid credentials');

    const matches = await user.comparePassword(password);
    if (!matches) throw ApiError.unauthorized('Invalid credentials');

    return { user: user.toSafeJSON(), tokens: issueTokens(user) };
  },

  async refresh(refreshToken) {
    if (!refreshToken) throw ApiError.unauthorized('Refresh token required');
    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch {
      throw ApiError.unauthorized('Invalid or expired refresh token');
    }
    const user = await User.findById(decoded.id);
    if (!user || !user.isActive) throw ApiError.unauthorized('Account unavailable');
    return { tokens: issueTokens(user) };
  },

  async me(userId) {
    const user = await User.findById(userId);
    if (!user) throw ApiError.notFound('User not found');
    return user.toSafeJSON();
  },
};
