import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import User from '../models/User.js';
import env from '../config/env.js';
import { badRequest, unauthorized } from '../utils/errors.js';

function signAccessToken(user) {
  return jwt.sign({ userId: user._id, username: user.username }, env.jwtAccessSecret, {
    expiresIn: env.accessTokenTtl
  });
}

function signRefreshToken(user) {
  return jwt.sign({ userId: user._id, jti: randomUUID() }, env.jwtRefreshSecret, {
    expiresIn: env.refreshTokenTtl
  });
}

export async function signup(payload) {
  const exists = await User.findOne({ $or: [{ email: payload.email }, { username: payload.username }] });
  if (exists) throw badRequest('User already exists');

  const passwordHash = await bcrypt.hash(payload.password, 12);
  const user = await User.create({ ...payload, passwordHash });

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  user.refreshTokens.push({ token: refreshToken });
  await user.save();

  return { user, accessToken, refreshToken };
}

export async function login(payload) {
  const user = await User.findOne({ email: payload.email });
  if (!user) throw unauthorized('Invalid credentials');

  const valid = await bcrypt.compare(payload.password, user.passwordHash);
  if (!valid) throw unauthorized('Invalid credentials');

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  user.refreshTokens.push({ token: refreshToken });
  await user.save();

  return { user, accessToken, refreshToken };
}

export async function refreshToken(token) {
  if (!token) throw unauthorized('Missing refresh token');

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtRefreshSecret);
  } catch {
    throw unauthorized('Invalid refresh token');
  }

  const user = await User.findById(decoded.userId);
  if (!user) throw unauthorized('Invalid refresh token');

  const tokenExists = user.refreshTokens.some((t) => t.token === token);
  if (!tokenExists) {
    await logoutAllDevices(user._id);
    throw unauthorized('Refresh token reuse detected. Logged out from all devices.');
  }

  const accessToken = signAccessToken(user);
  const nextRefreshToken = signRefreshToken(user);

  user.refreshTokens = user.refreshTokens.filter((t) => t.token !== token);
  user.refreshTokens.push({ token: nextRefreshToken });
  await user.save();

  return { accessToken, refreshToken: nextRefreshToken };
}

export async function logout(userId, token) {
  await User.findByIdAndUpdate(userId, {
    $pull: { refreshTokens: { token } }
  });
}

export async function logoutAllDevices(userId) {
  await User.findByIdAndUpdate(userId, { $set: { refreshTokens: [] } });
}

export async function changePassword(userId, currentPassword, newPassword) {
  const user = await User.findById(userId);
  if (!user) throw unauthorized('Invalid user');

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) throw unauthorized('Current password is incorrect');

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.refreshTokens = [];
  await user.save();
}
