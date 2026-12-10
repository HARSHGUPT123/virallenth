import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { pool } from "../config/db";

const signupSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(72).refine(
    (value) => Buffer.byteLength(value, "utf8") <= 72,
    "Password is too long"
  ),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(255),
  password: z.string().min(1).max(72).refine(
    (value) => Buffer.byteLength(value, "utf8") <= 72
  ),
});

function generateToken(id: string, email: string) {
  return jwt.sign(
    { sub: id, email },
    process.env.JWT_SECRET!,
    {
      algorithm: "HS256",
      expiresIn: "1d",
      issuer: "virallenth",
      audience: "virallenth-api",
    }
  );
}

export async function signup(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const result = signupSchema.safeParse(req.body);

    if (!result.success) {
      res.status(400).json({
        success: false,
        message: "Invalid signup details",
        errors: result.error.issues,
      });
      return;
    }

    const { name, password } = result.data;
    const email = result.data.email.toLowerCase();

    const passwordHash = await bcrypt.hash(password, 12);

    const query = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO NOTHING
       RETURNING id, name, email, created_at`,
      [name, email, passwordHash]
    );

    if (query.rows.length === 0) {
      res.status(409).json({
        success: false,
        message: "Email already registered",
      });
      return;
    }

    const user = query.rows[0];

    res.status(201).json({
      success: true,
      message: "Account created successfully",
      user,
      token: generateToken(user.id, user.email),
    });
  } catch (error) {
    console.error("Signup error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to create account",
    });
  }
}

export async function login(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const result = loginSchema.safeParse(req.body);

    if (!result.success) {
      res.status(400).json({
        success: false,
        message: "Invalid login details",
      });
      return;
    }

    const email = result.data.email.toLowerCase();
    const { password } = result.data;

    const query = await pool.query(
      `SELECT id, name, email, password_hash
       FROM users WHERE email = $1`,
      [email]
    );

    const user = query.rows[0];

    if (
      !user ||
      !(await bcrypt.compare(password, user.password_hash))
    ) {
      res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Login successful",
      token: generateToken(user.id, user.email),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to log in",
    });
  }
}

export async function getProfile(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const query = await pool.query(
      `SELECT id, name, email, created_at
       FROM users WHERE id = $1`,
      [req.user!.id]
    );

    if (query.rows.length === 0) {
      res.status(404).json({
        success: false,
        message: "User not found",
      });
      return;
    }

    res.json({
      success: true,
      user: query.rows[0],
    });
  } catch (error) {
    console.error("Profile error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve profile",
    });
  }
}