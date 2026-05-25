import { Router } from "express";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, usersTable, userSettingsTable } from "@workspace/db";
import {
  RegisterBody,
  LoginBody,
  GetMeResponse,
  LoginResponse,
  LogoutResponse,
} from "@workspace/api-zod";

const router = Router();

/* ================= REGISTER ================= */
router.post("/register", async (req, res): Promise<void> => {
  try {
    const parsed = RegisterBody.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        error: "Invalid input",
        message: parsed.error.message,
      });
      return;
    }

    const { email, password } = parsed.data;

    const existing = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, email))
      .limit(1);

    if (existing.length > 0) {
      res.status(409).json({
        error: "Conflict",
        message: "Email already registered",
      });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const [user] = await db
      .insert(usersTable)
      .values({ email, passwordHash })
      .returning();

    await db.insert(userSettingsTable).values({
      userId: user.id,
      theme: "dark",
    });

    req.session.userId = user.id;

    const response = LoginResponse.parse({
      user: {
        id: user.id,
        email: user.email,
        createdAt: user.createdAt,
      },
      message: "Registration successful",
    });

    res.status(201).json(response);
  } catch (err) {
    console.error("REGISTER ERROR:", err);
    res.status(500).json({
      error: "Internal Server Error",
      message: String(err),
    });
  }
});

/* ================= LOGIN ================= */
router.post("/login", async (req, res): Promise<void> => {
  try {
    const parsed = LoginBody.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        error: "Invalid input",
        message: parsed.error.message,
      });
      return;
    }

    const { email, password } = parsed.data;

    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, email))
      .limit(1);

    if (!user) {
      res.status(401).json({
        error: "Unauthorized",
        message: "Invalid credentials",
      });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);

    if (!valid) {
      res.status(401).json({
        error: "Unauthorized",
        message: "Invalid credentials",
      });
      return;
    }

    req.session.userId = user.id;

    const response = LoginResponse.parse({
      user: {
        id: user.id,
        email: user.email,
        createdAt: user.createdAt,
      },
      message: "Login successful",
    });

    res.json(response);
  } catch (err) {
    console.error("LOGIN ERROR:", err);
    res.status(500).json({
      error: "Internal Server Error",
      message: String(err),
    });
  }
});

/* ================= LOGOUT ================= */
router.post("/logout", async (req, res): Promise<void> => {
  req.session?.destroy(() => {});
  res.json(LogoutResponse.parse({ message: "Logged out" }));
});

/* ================= ME ================= */
router.get("/me", async (req, res): Promise<void> => {
  try {
    if (!req.session?.userId) {
      res.status(401).json({
        error: "Unauthorized",
        message: "Not authenticated",
      });
      return;
    }

    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, req.session.userId))
      .limit(1);

    if (!user) {
      res.status(401).json({
        error: "Unauthorized",
        message: "User not found",
      });
      return;
    }

    const response = GetMeResponse.parse({
      id: user.id,
      email: user.email,
      createdAt: user.createdAt,
    });

    res.json(response);
  } catch (err) {
    console.error("ME ERROR:", err);
    res.status(500).json({
      error: "Internal Server Error",
      message: String(err),
    });
  }
});

export default router;