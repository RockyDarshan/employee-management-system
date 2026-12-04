import { Request, Response } from "express";
import Employee from "../models/Employee";
import {
  signToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
} from "../utils/jwt";
import { AuthRequest } from "../middleware/auth";

const cookieOptions = () => {
  const days = Number(process.env.JWT_COOKIE_EXPIRES_DAYS || 1);
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/api",
    expires: new Date(Date.now() + days * 24 * 60 * 60 * 1000),
  };
};

const refreshCookieOptions = () => {
  const days = Number(process.env.REFRESH_COOKIE_DAYS || 7);
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/api/auth", // sent only to the auth endpoints
    expires: new Date(Date.now() + days * 24 * 60 * 60 * 1000),
  };
};

const issueTokens = async (res: Response, user: { _id: any; role: string }) => {
  const id = user._id.toString();
  const accessToken = signToken({ id, role: user.role });
  const refreshToken = signRefreshToken({ id });
  await Employee.updateOne(
    { _id: user._id },
    { refreshTokenHash: hashToken(refreshToken) },
  );
  res.cookie("token", accessToken, cookieOptions());
  res.cookie("refreshToken", refreshToken, refreshCookieOptions());
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ success: false, message: "Email and password are required." });
    }

    const user = await Employee.findOne({ email: email.toLowerCase() }).select(
      "+password",
    );
    if (!user) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials." });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials." });
    }

    if (user.status === "inactive") {
      return res.status(403).json({
        success: false,
        message: "Account is inactive. Contact admin.",
      });
    }

    await issueTokens(res, user);

    const userSafe = user.toObject();
    delete (userSafe as any).password;

    return res.status(200).json({ success: true, user: userSafe });
  } catch (err) {
    return res
      .status(500)
      .json({ success: false, message: "Server error during login." });
  }
};

export const logout = async (req: Request, res: Response) => {
  try {
    const rt = req.cookies?.refreshToken;
    if (rt) {
      const { id } = verifyRefreshToken(rt);
      await Employee.updateOne(
        { _id: id },
        { $unset: { refreshTokenHash: 1 } },
      );
    }
  } catch {
    // token invalid or expired: nothing to revoke
  }
  res.cookie("token", "", { ...cookieOptions(), expires: new Date(0) });
  res.cookie("refreshToken", "", {
    ...refreshCookieOptions(),
    expires: new Date(0),
  });
  return res
    .status(200)
    .json({ success: true, message: "Logged out successfully." });
};

export const refresh = async (req: Request, res: Response) => {
  const expired = {
    success: false,
    message: "Session expired. Please log in again.",
  };
  try {
    const token = req.cookies?.refreshToken;
    if (!token) return res.status(401).json(expired);

    const decoded = verifyRefreshToken(token);
    const user = await Employee.findById(decoded.id).select(
      "+refreshTokenHash",
    );
    if (!user || user.status === "inactive")
      return res.status(401).json(expired);

    if (!user.refreshTokenHash || user.refreshTokenHash !== hashToken(token)) {
      // An old or stolen token was replayed: end every session for this user
      await Employee.updateOne(
        { _id: user._id },
        { $unset: { refreshTokenHash: 1 } },
      );
      return res.status(401).json(expired);
    }

    await issueTokens(res, user); // rotation: a new pair every time
    return res.status(200).json({ success: true });
  } catch {
    return res.status(401).json(expired);
  }
};

export const changePassword = async (req: AuthRequest, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message:
          "Enter your current password and a new one of at least 8 characters.",
      });
    }
    const user = await Employee.findById(req.user!._id).select("+password");
    if (!user || !(await user.comparePassword(currentPassword))) {
      return res
        .status(401)
        .json({ success: false, message: "Current password is incorrect." });
    }
    user.password = newPassword; // the model's pre-save hook hashes it
    await user.save();
    // End every other session, keep this one logged in with fresh tokens
    await Employee.updateOne(
      { _id: user._id },
      { $unset: { refreshTokenHash: 1 } },
    );
    await issueTokens(res, user);
    return res
      .status(200)
      .json({ success: true, message: "Password updated." });
  } catch (err) {
    return res
      .status(500)
      .json({ success: false, message: "Failed to update password." });
  }
};

export const getMe = async (req: AuthRequest, res: Response) => {
  return res.status(200).json({ success: true, user: req.user });
};
