import Joi from 'joi';
import * as authService from '../services/authService.js';

const signupSchema = Joi.object({
  name: Joi.string().min(2).max(60).required(),
  username: Joi.string().alphanum().min(3).max(20).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required()
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string().min(8).required()
});

const isProd = process.env.NODE_ENV === 'production';

const refreshCookieOptions = {
  httpOnly: true,
  sameSite: isProd ? 'none' : 'lax',
  secure: isProd,
  path: '/api/auth'
};

export async function signup(req, res, next) {
  try {
    const payload = await signupSchema.validateAsync(req.body);
    const result = await authService.signup(payload);
    res.cookie('refreshToken', result.refreshToken, refreshCookieOptions);
    res.status(201).json({ user: result.user, accessToken: result.accessToken });
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const payload = await loginSchema.validateAsync(req.body);
    const result = await authService.login(payload);
    res.cookie('refreshToken', result.refreshToken, refreshCookieOptions);
    res.json({ user: result.user, accessToken: result.accessToken });
  } catch (error) {
    next(error);
  }
}

export async function refresh(req, res, next) {
  try {
    const token = req.cookies.refreshToken;
    const result = await authService.refreshToken(token);
    res.cookie('refreshToken', result.refreshToken, refreshCookieOptions);
    res.json({ accessToken: result.accessToken });
  } catch (error) {
    next(error);
  }
}

export async function logout(req, res, next) {
  try {
    const token = req.cookies.refreshToken;
    await authService.logout(req.user.userId, token);
    res.clearCookie('refreshToken', { path: '/api/auth' });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function logoutAll(req, res, next) {
  try {
    await authService.logoutAllDevices(req.user.userId);
    res.clearCookie('refreshToken', { path: '/api/auth' });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function changePassword(req, res, next) {
  try {
    const payload = await changePasswordSchema.validateAsync(req.body);
    await authService.changePassword(req.user.userId, payload.currentPassword, payload.newPassword);
    res.clearCookie('refreshToken', { path: '/api/auth' });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
