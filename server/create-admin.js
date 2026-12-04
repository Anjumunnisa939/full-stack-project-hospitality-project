import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { AuditLog, User } from "./models.js";

const name = process.env.ADMIN_NAME;
const email = process.env.ADMIN_EMAIL?.toLowerCase();
const password = process.env.ADMIN_PASSWORD;

if (!process.env.MONGODB_URI || !name || !email || !password) {
  throw new Error("Set MONGODB_URI, ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD before creating an administrator.");
}
if (password.length < 16) throw new Error("ADMIN_PASSWORD must be at least 16 characters.");

try {
  await mongoose.connect(process.env.MONGODB_URI);
  if (await User.exists({ email })) throw new Error("An account already exists for ADMIN_EMAIL.");
  const user = await User.create({
    name,
    email,
    passwordHash: await bcrypt.hash(password, 12),
    role: "admin",
    consent: { privacyNoticeVersion: "1.0", acceptedAt: new Date() },
  });
  await AuditLog.create({ actor: user.id, action: "account.admin_bootstrap", resourceType: "User", resourceId: user.id });
  console.log(`Administrator account created for ${email}. Remove the bootstrap credentials from the environment.`);
} finally {
  await mongoose.disconnect();
}
