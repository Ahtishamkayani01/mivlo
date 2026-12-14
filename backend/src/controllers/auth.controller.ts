import bcrypt from "bcrypt";
import { Request, Response } from "express";
import { prisma } from "../config/db";
import { signToken } from "../utils/token";
import { validatePassword } from "../utils/validators";
import { MESSAGES, USERNAME_REGEX } from "../constants/message";

export async function signup(req: Request, res: Response) {
  try {
    const { password, name, dateOfBirth } = req.body;
    const username = String(req.body.username ?? "")
      .trim()
      .toLowerCase();
    const email = String(req.body.email ?? "")
      .trim()
      .toLowerCase();

    if (!username || !email || !password || !dateOfBirth) {
      return res.status(400).json({
        message: MESSAGES.AUTH.SIGNUP_REQUIRED,
      });
    }

    // same username rule as PATCH /api/users/me
    if (!USERNAME_REGEX.test(username)) {
      return res.status(400).json({ message: MESSAGES.PROFILE.USERNAME_INVALID });
    }

    const passwordErrors = validatePassword(password);
    if (passwordErrors.length > 0) {
      return res.status(400).json({
        message: MESSAGES.PASSWORD.WEAK,
        errors: passwordErrors,
      });
    }

    const dob = new Date(`${dateOfBirth}T00:00:00.000Z`);

    if (
      Number.isNaN(dob.getTime()) ||
      dob.toISOString().slice(0, 10) !== dateOfBirth
    ) {
      return res.status(400).json({
        message: MESSAGES.USER.INVALID_DOB,
      });
    }

    if (dob >= new Date()) {
      return res.status(400).json({
        message: MESSAGES.USER.DOB_IN_PAST,
      });
    }

    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ username }, { email }],
      },
    });

    if (existingUser) {
      const message =
        existingUser.username === username
          ? MESSAGES.AUTH.USERNAME_TAKEN
          : MESSAGES.AUTH.EMAIL_TAKEN;
      return res.status(409).json({ message });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email,
        username,
        password: hashedPassword,
        name,
        dateOfBirth: dob,
      },
    });

    const token = signToken(user.id);

    const { password: _, ...rest } = user;

    return res.status(201).json({
      message: MESSAGES.AUTH.SIGNUP_SUCCESS,
      token,
      user: rest,
    });
  } catch (err) {
    console.error("Signup error:", err);

    return res.status(500).json({
      message: MESSAGES.COMMON.SERVER_ERROR,
    });
  }
}

export async function login(req: Request, res: Response) {
  try {
    const { password } = req.body;
    const email = String(req.body.email ?? "")
      .trim()
      .toLowerCase();

    if (!email || !password) {
      return res.status(400).json({ message: MESSAGES.AUTH.LOGIN_REQUIRED });
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return res
        .status(401)
        .json({ message: MESSAGES.AUTH.INVALID_CREDENTIALS });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res
        .status(401)
        .json({ message: MESSAGES.AUTH.INVALID_CREDENTIALS });
    }

    const token = signToken(user.id);
    const { password: _, ...rest } = user;

    return res
      .status(200)
      .json({ message: MESSAGES.AUTH.LOGIN_SUCCESS, token, user: rest });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}

export async function checkUsername(req: Request, res: Response) {
  try {
    const raw = req.query.username;
    if (typeof raw !== "string" || !raw.trim()) {
      return res.status(400).json({ message: MESSAGES.AUTH.USERNAME_REQUIRED });
    }
    const username = raw.trim().toLowerCase();
    // don't say "available" for a name signup would reject
    if (!USERNAME_REGEX.test(username)) {
      return res.status(400).json({ message: MESSAGES.PROFILE.USERNAME_INVALID });
    }
    const user = await prisma.user.findUnique({
      where: { username },
      select: { id: true },
    });
    if (user) {
      return res.status(200).json({
        username,
        available: false,
        message: MESSAGES.AUTH.USERNAME_TAKEN,
      });
    }
    return res.status(200).json({
      username,
      available: true,
      message: MESSAGES.AUTH.USERNAME_AVAILABLE,
    });
  } catch (err) {
    console.error("Check username error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}

// Protected: requireAuth runs first, so req.userId is always set here
export async function getMe(req: Request, res: Response) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId! },
      omit: { password: true },
    });
    if (!user) {
      return res.status(404).json({ message: MESSAGES.USER.NOT_FOUND });
    }

    return res.status(200).json({ user });
  } catch (err) {
    console.error("Get me error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}
