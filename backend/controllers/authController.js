// backend/controllers/authController.js
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { supabase } from '../config/supabase.js';

const signToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const sanitizeUser = (u) => ({
  id: u.id,
  _id: u.id,
  name: u.name,
  email: u.email,
  role: u.role,
  is_active: u.is_active,
  bio: u.bio || '',
  city: u.city || '',
  avatar: u.avatar || '',
  created_at: u.created_at,
});

// 1. POST /api/auth/register
export const registerUser = async (req, res) => {
  try {
    const { name, email, password, city } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }

    const cleanEmail = email.trim().toLowerCase();

    const { data: existing } = await supabase
      .from('users')
      .select('id')
      .eq('email', cleanEmail)
      .maybeSingle();

    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const { data: newUser, error } = await supabase
      .from('users')
      .insert({
        name: name.trim(),
        email: cleanEmail,
        password: hashedPassword,
        role: 'User',
        is_active: true,
        city: city ? city.trim() : null,
      })
      .select('id, name, email, role, is_active, bio, city, avatar, created_at')
      .single();

    if (error) {
      return res.status(400).json({ success: false, message: error.message });
    }

    const token = signToken(newUser);
    const clean = sanitizeUser(newUser);

    return res.status(201).json({
      success: true,
      message: 'Registration successful.',
      token,
      user: clean,
      data: { ...clean, token },
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ success: false, message: 'Server error during registration.' });
  }
};

// 2. POST /api/auth/login
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const { data: user, error } = await supabase
      .from('users')
      .select('id, name, email, password, role, is_active, bio, city, avatar, created_at')
      .eq('email', email.trim().toLowerCase())
      .maybeSingle();

    if (error || !user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    if (user.is_active === false) {
      return res.status(403).json({ success: false, message: 'Your account has been deactivated.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const token = signToken(user);
    const clean = sanitizeUser(user);

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: clean,
      data: { ...clean, token },
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ success: false, message: 'Server error during login.' });
  }
};

// 3. GET /api/auth/me
export const getMe = async (req, res) => {
  const clean = sanitizeUser(req.user);
  return res.status(200).json({
    success: true,
    user: clean,
    data: clean,
  });
};

// 4. PUT /api/auth/me
export const updateMe = async (req, res) => {
  try {
    const { name, bio, city, avatar } = req.body;
    const updates = {};
    if (name !== undefined && name.trim()) updates.name = name.trim();
    if (bio !== undefined) updates.bio = bio;
    if (city !== undefined) updates.city = city;
    if (avatar !== undefined) updates.avatar = avatar;

    const { data: updatedUser, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', req.user.id)
      .select('id, name, email, role, is_active, bio, city, avatar, created_at')
      .single();

    if (error) {
      return res.status(400).json({ success: false, message: error.message });
    }

    const clean = sanitizeUser(updatedUser);
    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: clean,
      data: clean,
    });
  } catch (err) {
    console.error('UpdateMe error:', err);
    return res.status(500).json({ success: false, message: 'Failed to update profile.' });
  }
};

// 5. PUT /api/auth/password (Logged-in SuperAdmin, Admin, or User)
export const changePassword = async (req, res) => {
  try {
    const currentPassword = req.body.currentPassword || req.body.current_password;
    const newPassword = req.body.newPassword || req.body.new_password;

    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Current password and a new password (minimum 6 characters) are required.',
      });
    }

    const { data: user, error } = await supabase
      .from('users')
      .select('id, password')
      .eq('id', req.user.id)
      .single();

    if (error || !user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect.' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    const { error: updateError } = await supabase
      .from('users')
      .update({ password: hashedPassword })
      .eq('id', req.user.id);

    if (updateError) {
      return res.status(400).json({ success: false, message: updateError.message });
    }

    return res.status(200).json({ success: true, message: 'Password updated successfully.' });
  } catch (err) {
    console.error('Change password error:', err);
    return res.status(500).json({ success: false, message: 'Failed to change password.' });
  }
};

// 6. POST /api/auth/forgot-password
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || !email.includes('@')) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const { data: user } = await supabase
      .from('users')
      .select('id, email, password, is_active')
      .eq('email', cleanEmail)
      .maybeSingle();

    if (!user || user.is_active === false) {
      return res.status(200).json({
        success: true,
        message: 'If an account exists with that email, a password reset link has been sent.',
      });
    }

    const resetSecret = `${process.env.JWT_SECRET}:${user.password}`;
    const resetToken = jwt.sign(
      { id: user.id, purpose: 'password_reset' },
      resetSecret,
      { expiresIn: '15m' }
    );

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const resetLink = `${frontendUrl}/reset-password?uid=${encodeURIComponent(user.id)}&token=${encodeURIComponent(resetToken)}`;

    if (process.env.NODE_ENV !== 'production') {
      console.log(`[Password Reset Link for ${cleanEmail}]: ${resetLink}`);
    }

    return res.status(200).json({
      success: true,
      message: 'If an account exists with that email, a password reset link has been sent.',
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    return res.status(500).json({ success: false, message: 'Server error while processing reset request.' });
  }
};

// 7. POST /api/auth/reset-password
export const resetPassword = async (req, res) => {
  try {
    const { uid, token, newPassword, new_password } = req.body;
    const passwordToSet = newPassword || new_password;

    if (!uid || !token || !passwordToSet || passwordToSet.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Valid reset link and a new password (minimum 6 characters) are required.',
      });
    }

    const { data: user, error } = await supabase
      .from('users')
      .select('id, password, is_active')
      .eq('id', uid)
      .maybeSingle();

    if (error || !user || user.is_active === false) {
      return res.status(400).json({ success: false, message: 'Invalid or expired reset link.' });
    }

    const resetSecret = `${process.env.JWT_SECRET}:${user.password}`;
    const decoded = jwt.verify(token, resetSecret);

    if (decoded.purpose !== 'password_reset' || decoded.id !== user.id) {
      return res.status(401).json({ success: false, message: 'Invalid reset token.' });
    }

    const hashedPassword = await bcrypt.hash(passwordToSet, 10);
    const { error: updateError } = await supabase
      .from('users')
      .update({ password: hashedPassword })
      .eq('id', user.id);

    if (updateError) {
      return res.status(400).json({ success: false, message: updateError.message });
    }

    return res.status(200).json({
      success: true,
      message: 'Password reset successful. Please sign in with your new password.',
    });
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Reset link has expired or has already been used.',
    });
  }
};