import "dotenv/config";
import crypto from "node:crypto";
import express from "express";
import mongoose from "mongoose";
import helmet from "helmet";
import cors from "cors";
import compression from "compression";
import rateLimit from "express-rate-limit";
import multer from "multer";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Appointment, AuditLog, Complaint, Doctor, Hospital, MedicalRecord, Prescription, Review, User } from "./models.js";

const app = express();
const port = Number(process.env.PORT || 4000);
const jwtSecret = process.env.JWT_SECRET;
const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173").split(",").map((origin) => origin.trim());

if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required.");
if (!jwtSecret || jwtSecret.length < 32) throw new Error("JWT_SECRET must be set to a random value of at least 32 characters.");

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(compression());
app.use(express.json({ limit: "100kb" }));
app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, limit: 250, standardHeaders: "draft-7", legacyHeaders: false }));

const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const fail = (status, message) => Object.assign(new Error(message), { status });
const validateString = (value, label, max = 500) => {
  if (typeof value !== "string" || !value.trim() || value.length > max) throw fail(400, `${label} is required and must be no more than ${max} characters.`);
  return value.trim();
};
const audit = (req, action, resourceType, resourceId) => AuditLog.create({ actor: req.user.id, action, resourceType, resourceId: resourceId?.toString(), requestId: req.get("x-request-id") });

const authenticate = asyncRoute(async (req, _res, next) => {
  const token = req.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) throw fail(401, "Authentication required.");
  try {
    const payload = jwt.verify(token, jwtSecret, { algorithms: ["HS256"], issuer: "mediguide", audience: "mediguide-client" });
    req.user = { id: payload.sub, role: payload.role };
  } catch {
    throw fail(401, "Session is invalid or expired. Please sign in again.");
  }
  next();
});
const requireRole = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) return next(fail(403, "You do not have permission to perform this action."));
  next();
};
const requireObjectId = (id, label = "id") => {
  if (!mongoose.isValidObjectId(id)) throw fail(400, `Invalid ${label}.`);
};

app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "MediGuide API", demoData: false }));

app.post("/api/auth/register", rateLimit({ windowMs: 15 * 60 * 1000, limit: 10 }), asyncRoute(async (req, res) => {
  const name = validateString(req.body.name, "Name", 120);
  const email = validateString(req.body.email, "Email", 254).toLowerCase();
  const password = validateString(req.body.password, "Password", 128);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw fail(400, "Enter a valid email address.");
  if (password.length < 12) throw fail(400, "Password must be at least 12 characters.");
  if (req.body.consent?.privacyNoticeVersion !== "1.0") throw fail(400, "Please accept the current privacy notice.");
  const role = ["hospital", "doctor"].includes(req.body.role) ? req.body.role : "patient";
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12), role, consent: { privacyNoticeVersion: "1.0", acceptedAt: new Date() } });
  await audit({ user: { id: user.id }, get: () => undefined }, "account.register", "User", user.id);
  res.status(201).json({ user: { id: user.id, name: user.name, role: user.role } });
}));

app.post("/api/auth/login", rateLimit({ windowMs: 15 * 60 * 1000, limit: 10 }), asyncRoute(async (req, res) => {
  const email = validateString(req.body.email, "Email", 254).toLowerCase();
  const password = validateString(req.body.password, "Password", 128);
  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) throw fail(401, "Email or password is incorrect.");
  const token = jwt.sign({ sub: user.id, role: user.role }, jwtSecret, { expiresIn: process.env.JWT_EXPIRES_IN || "1h", algorithm: "HS256", issuer: "mediguide", audience: "mediguide-client" });
  res.json({ token, expiresIn: process.env.JWT_EXPIRES_IN || "1h", user: { id: user.id, name: user.name, role: user.role } });
}));

app.get("/api/hospitals", asyncRoute(async (req, res) => {
  const filter = { status: "verified" };
  if (["government", "private", "other"].includes(req.query.type)) filter.ownershipType = req.query.type;
  if (typeof req.query.department === "string" && req.query.department.length <= 100) filter.departments = req.query.department;
  const hospitals = await Hospital.find(filter).select("name ownershipType address departments facilities estimates status updatedAt").limit(100).lean();
  res.json({ data: hospitals, meta: { verifiedOnly: true, count: hospitals.length } });
}));

app.get("/api/hospitals/:id", asyncRoute(async (req, res) => {
  requireObjectId(req.params.id, "hospital id");
  const hospital = await Hospital.findOne({ _id: req.params.id, status: "verified" }).select("-owner").lean();
  if (!hospital) throw fail(404, "Verified hospital not found.");
  res.json({ data: hospital });
}));

app.post("/api/hospitals/register", authenticate, requireRole("hospital"), asyncRoute(async (req, res) => {
  const hospital = await Hospital.create({
    name: validateString(req.body.name, "Hospital name", 180),
    ownershipType: req.body.ownershipType,
    registrationNumber: validateString(req.body.registrationNumber, "Registration number", 100),
    address: validateString(req.body.address, "Address", 500),
    departments: Array.isArray(req.body.departments) ? req.body.departments.slice(0, 50).map((item) => validateString(item, "Department", 100)) : [],
    facilities: Array.isArray(req.body.facilities) ? req.body.facilities.slice(0, 50).map((item) => validateString(item, "Facility", 100)) : [],
    owner: req.user.id,
  });
  await audit(req, "hospital.register", "Hospital", hospital.id);
  res.status(201).json({ data: hospital, message: "Registration submitted for administrative verification." });
}));

app.patch("/api/hospitals/:id", authenticate, requireRole("hospital", "admin"), asyncRoute(async (req, res) => {
  requireObjectId(req.params.id, "hospital id");
  const hospital = await Hospital.findOne({ _id: req.params.id, ...(req.user.role === "admin" ? {} : { owner: req.user.id }) });
  if (!hospital) throw fail(404, "Hospital not found or not managed by this account.");
  for (const key of ["departments", "facilities"]) {
    if (req.body[key] !== undefined) {
      if (!Array.isArray(req.body[key]) || req.body[key].length > 50) throw fail(400, `${key} must be an array of up to 50 entries.`);
      hospital[key] = req.body[key].map((item) => validateString(item, key, 100));
    }
  }
  if (req.body.estimates !== undefined) {
    if (!Array.isArray(req.body.estimates) || req.body.estimates.length > 100) throw fail(400, "Estimates must be an array of up to 100 entries.");
    hospital.estimates = req.body.estimates.map((item) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) throw fail(400, "Each estimate must be an object.");
      const amountMin = Number(item.amountMin);
      const amountMax = Number(item.amountMax);
      if (!Number.isFinite(amountMin) || !Number.isFinite(amountMax) || amountMin < 0 || amountMax < amountMin) throw fail(400, "Each estimate must have valid non-negative amounts and a maximum at least as large as its minimum.");
      return { service: validateString(item.service, "Service", 160), amountMin, amountMax, currency: "INR", updatedAt: new Date() };
    });
  }
  if (req.body.queueTrackingEnabled !== undefined) {
    if (typeof req.body.queueTrackingEnabled !== "boolean") throw fail(400, "queueTrackingEnabled must be a boolean.");
    hospital.queueTrackingEnabled = req.body.queueTrackingEnabled;
  }
  if (req.user.role === "admin" && ["pending", "verified", "rejected"].includes(req.body.status)) hospital.status = req.body.status;
  await hospital.save();
  await audit(req, "hospital.update", "Hospital", hospital.id);
  res.json({ data: hospital });
}));

app.post("/api/doctors/register", authenticate, requireRole("hospital"), asyncRoute(async (req, res) => {
  requireObjectId(req.body.hospital, "hospital id");
  requireObjectId(req.body.user, "doctor user id");
  const [hospital, doctorUser] = await Promise.all([
    Hospital.findOne({ _id: req.body.hospital, owner: req.user.id }),
    User.findOne({ _id: req.body.user, role: "doctor" }).select("_id"),
  ]);
  if (!hospital || !doctorUser) throw fail(403, "The hospital account must own this hospital and the linked account must have the doctor role.");
  const doctor = await Doctor.create({
    name: validateString(req.body.name, "Doctor name", 120),
    registrationId: validateString(req.body.registrationId, "Medical registration ID", 120),
    specialties: Array.isArray(req.body.specialties) ? req.body.specialties.slice(0, 20).map((value) => validateString(value, "Specialty", 100)) : [],
    user: doctorUser.id,
    hospital: hospital.id,
  });
  await audit(req, "doctor.register", "Doctor", doctor.id);
  res.status(201).json({ data: doctor, message: "Doctor profile submitted for credential verification." });
}));

app.patch("/api/doctors/:id/verification", authenticate, requireRole("admin"), asyncRoute(async (req, res) => {
  requireObjectId(req.params.id, "doctor id");
  if (typeof req.body.verified !== "boolean") throw fail(400, "verified must be a boolean.");
  const doctor = await Doctor.findByIdAndUpdate(req.params.id, { verified: req.body.verified }, { new: true, runValidators: true }).select("name specialties hospital verified");
  if (!doctor) throw fail(404, "Doctor profile not found.");
  await audit(req, `doctor.verification.${req.body.verified ? "approve" : "revoke"}`, "Doctor", doctor.id);
  res.json({ data: doctor });
}));

app.patch("/api/doctors/:id", authenticate, requireRole("hospital", "doctor", "admin"), asyncRoute(async (req, res) => {
  requireObjectId(req.params.id, "doctor id");
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) throw fail(404, "Doctor profile not found.");
  if (req.user.role === "hospital") {
    const hospital = await Hospital.exists({ _id: doctor.hospital, owner: req.user.id });
    if (!hospital) throw fail(403, "You cannot manage this doctor's hospital profile.");
  } else if (req.user.role === "doctor" && doctor.user.toString() !== req.user.id) {
    throw fail(403, "You can only manage your own doctor profile.");
  }
  if (req.body.specialties !== undefined) {
    if (!Array.isArray(req.body.specialties) || req.body.specialties.length > 20) throw fail(400, "Specialties must be an array of up to 20 entries.");
    doctor.specialties = req.body.specialties.map((value) => validateString(value, "Specialty", 100));
  }
  if (req.body.consultationFee !== undefined) {
    const amount = Number(req.body.consultationFee);
    if (!Number.isFinite(amount) || amount < 0) throw fail(400, "Consultation fee must be a non-negative number.");
    doctor.consultationFee = { amount, currency: "INR", lastConfirmedAt: new Date() };
  }
  if (req.body.availability !== undefined) {
    if (!Array.isArray(req.body.availability) || req.body.availability.length > 100) throw fail(400, "Availability must be an array of up to 100 entries.");
    doctor.availability = req.body.availability.map((slot) => {
      if (!slot || typeof slot !== "object" || Array.isArray(slot)) throw fail(400, "Each availability slot must be an object.");
      const start = new Date(slot.start);
      const end = new Date(slot.end);
      if (Number.isNaN(start.valueOf()) || Number.isNaN(end.valueOf()) || start <= new Date() || end <= start) throw fail(400, "Availability slots must have valid future start and end times.");
      return { start, end };
    });
  }
  await doctor.save();
  await audit(req, "doctor.profile.update", "Doctor", doctor.id);
  res.json({ data: doctor });
}));

app.get("/api/admin/doctors/pending", authenticate, requireRole("admin"), asyncRoute(async (_req, res) => {
  const data = await Doctor.find({ verified: false }).select("name specialties registrationId hospital createdAt").populate("hospital", "name ownershipType").sort({ createdAt: 1 }).limit(100).lean();
  res.json({ data });
}));

app.get("/api/hospitals/:id/doctors", asyncRoute(async (req, res) => {
  requireObjectId(req.params.id, "hospital id");
  const hospital = await Hospital.findOne({ _id: req.params.id, status: "verified" }).select("_id");
  if (!hospital) throw fail(404, "Verified hospital not found.");
  const doctors = await Doctor.find({ hospital: hospital.id, verified: true }).select("name specialties consultationFee availability verified").lean();
  res.json({ data: doctors });
}));

app.get("/api/doctors/:id", asyncRoute(async (req, res) => {
  requireObjectId(req.params.id, "doctor id");
  const doctor = await Doctor.findOne({ _id: req.params.id, verified: true }).populate({ path: "hospital", match: { status: "verified" }, select: "name ownershipType address departments" }).select("name specialties registrationId consultationFee availability verified hospital").lean();
  if (!doctor?.hospital) throw fail(404, "Verified doctor profile not found.");
  delete doctor.registrationId;
  res.json({ data: doctor });
}));

app.post("/api/appointments", authenticate, requireRole("patient"), asyncRoute(async (req, res) => {
  requireObjectId(req.body.hospital, "hospital id");
  requireObjectId(req.body.doctor, "doctor id");
  const requestedAt = new Date(req.body.requestedAt);
  if (Number.isNaN(requestedAt.valueOf()) || requestedAt < new Date()) throw fail(400, "Choose a valid future appointment time.");
  const [hospital, doctor] = await Promise.all([
    Hospital.findOne({ _id: req.body.hospital, status: "verified" }),
    Doctor.findOne({ _id: req.body.doctor, hospital: req.body.hospital, verified: true }),
  ]);
  if (!hospital || !doctor) throw fail(400, "Choose a verified hospital and doctor.");
  const appointment = await Appointment.create({ patient: req.user.id, hospital: hospital.id, doctor: doctor.id, requestedAt, reason: typeof req.body.reason === "string" ? req.body.reason.slice(0, 500) : undefined });
  await audit(req, "appointment.request", "Appointment", appointment.id);
  res.status(201).json({ data: appointment, message: "Appointment request sent; availability must be confirmed by the hospital." });
}));

app.get("/api/appointments", authenticate, asyncRoute(async (req, res) => {
  if (req.user.role === "admin") throw fail(403, "Administrative accounts cannot access patient appointment details.");
  const filter = req.user.role === "patient" ? { patient: req.user.id } : req.user.role === "doctor" ? { doctor: await Doctor.find({ user: req.user.id, verified: true }).distinct("_id") } : req.user.role === "hospital" ? { hospital: await Hospital.find({ owner: req.user.id, status: "verified" }).distinct("_id") } : null;
  if (!filter) throw fail(403, "You do not have permission to view appointments.");
  const data = await Appointment.find(filter).populate("hospital", "name address").populate("doctor", "name specialties").sort({ requestedAt: 1 }).limit(100).lean();
  res.json({ data });
}));

app.post("/api/appointments/:id/status", authenticate, requireRole("hospital", "doctor", "admin"), asyncRoute(async (req, res) => {
  requireObjectId(req.params.id, "appointment id");
  if (!["confirmed", "cancelled", "completed"].includes(req.body.status)) throw fail(400, "Invalid appointment status.");
  const appointment = await Appointment.findById(req.params.id).populate("hospital", "owner status").populate("doctor", "user verified");
  if (!appointment) throw fail(404, "Appointment not found.");
  const permitted = req.user.role === "admin" || (req.user.role === "hospital" && appointment.hospital.status === "verified" && appointment.hospital.owner.toString() === req.user.id) || (req.user.role === "doctor" && appointment.doctor.verified && appointment.doctor.user.toString() === req.user.id);
  if (!permitted) throw fail(403, "You cannot manage this appointment.");
  appointment.status = req.body.status;
  if (req.body.queueNumber !== undefined || req.body.estimatedWaitMinutes !== undefined) {
    const hospital = await Hospital.findById(appointment.hospital._id).select("queueTrackingEnabled");
    if (!hospital?.queueTrackingEnabled) throw fail(400, "Queue tracking is not enabled for this hospital.");
    const queueNumber = Number(req.body.queueNumber);
    const wait = Number(req.body.estimatedWaitMinutes);
    if (!Number.isInteger(queueNumber) || queueNumber < 1 || !Number.isFinite(wait) || wait < 0) throw fail(400, "Queue number and estimated wait must be valid non-negative numbers.");
    appointment.queueNumber = queueNumber;
    appointment.estimatedWaitMinutes = wait;
  }
  await appointment.save();
  await audit(req, "appointment.status", "Appointment", appointment.id);
  res.json({ data: appointment });
}));

const fileUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1 }, fileFilter: (_req, file, cb) => {
  if (!["application/pdf", "image/jpeg", "image/png"].includes(file.mimetype)) return cb(fail(415, "Only PDF, JPEG and PNG reports are accepted."));
  cb(null, true);
} });
const encryptFile = (buffer) => {
  const rawKey = process.env.MEDICAL_DATA_KEY;
  if (!rawKey) throw fail(503, "Secure document storage is not configured. Contact the administrator.");
  const key = Buffer.from(rawKey, "base64");
  if (key.length !== 32) throw fail(500, "Medical document encryption key must decode to exactly 32 bytes.");
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encryptedFile = Buffer.concat([cipher.update(buffer), cipher.final()]);
  return { encryptedFile, iv: iv.toString("hex"), authTag: cipher.getAuthTag().toString("hex") };
};

app.post("/api/records", authenticate, requireRole("patient"), fileUpload.single("file"), asyncRoute(async (req, res) => {
  if (!req.file) throw fail(400, "Choose a report file.");
  const signatureMatches = req.file.mimetype === "application/pdf"
    ? req.file.buffer.subarray(0, 5).toString("ascii") === "%PDF-"
    : req.file.mimetype === "image/png"
      ? req.file.buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      : req.file.buffer[0] === 0xff && req.file.buffer[1] === 0xd8 && req.file.buffer[2] === 0xff;
  if (!signatureMatches) throw fail(415, "File content does not match the declared PDF or image format.");
  const encrypted = encryptFile(req.file.buffer);
  const record = await MedicalRecord.create({ patient: req.user.id, title: validateString(req.body.title || req.file.originalname, "Report title", 180), mediaType: req.file.mimetype, ...encrypted, extractedValues: [] });
  await audit(req, "medical_record.upload", "MedicalRecord", record.id);
  res.status(201).json({ data: { id: record.id, title: record.title, mediaType: record.mediaType, createdAt: record.createdAt, extractedValues: [], ocrStatus: "not_configured" } });
}));

app.get("/api/records", authenticate, asyncRoute(async (req, res) => {
  if (!["patient", "doctor", "admin"].includes(req.user.role)) throw fail(403, "You do not have permission to view medical records.");
  const patient = req.user.role === "patient" ? req.user.id : req.query.patient;
  if (!patient) throw fail(400, "Patient id is required.");
  await authorizeMedicalRecordAccess(req.user, patient);
  const data = await MedicalRecord.find({ patient }).select("title mediaType extractedValues createdAt").sort({ createdAt: -1 }).limit(100).lean();
  await audit(req, "medical_record.list", "MedicalRecord", patient);
  res.json({ data, meta: { ocr: "not_configured" } });
}));

async function authorizeMedicalRecordAccess(user, patient) {
  if (user.role === "patient" && user.id === patient.toString()) return;
  if (user.role !== "doctor" || !mongoose.isValidObjectId(patient)) throw fail(403, "You do not have permission to access these medical records.");
  const doctor = await Doctor.findOne({ user: user.id, verified: true }).select("_id");
  const [permittedAppointment, consent] = await Promise.all([
    doctor && Appointment.exists({ patient, doctor: doctor.id, status: { $in: ["confirmed", "completed"] } }),
    User.exists({ _id: patient, consents: { $elemMatch: { scope: "records:share", subjectId: user.id, granted: true } } }),
  ]);
  if (!permittedAppointment || !consent) throw fail(403, "Patient consent and an active verified care relationship are required.");
}

app.get("/api/records/:id/download", authenticate, asyncRoute(async (req, res) => {
  requireObjectId(req.params.id, "record id");
  const patient = req.user.role === "patient" ? req.user.id : req.query.patient;
  if (!patient) throw fail(400, "Patient id is required.");
  await authorizeMedicalRecordAccess(req.user, patient);
  const record = await MedicalRecord.findOne({ _id: req.params.id, patient }).select("+encryptedFile +iv +authTag");
  if (!record) throw fail(404, "Medical record not found.");
  const rawKey = process.env.MEDICAL_DATA_KEY;
  const key = Buffer.from(rawKey || "", "base64");
  if (key.length !== 32) throw fail(503, "Secure document storage is not configured.");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(record.iv, "hex"));
  decipher.setAuthTag(Buffer.from(record.authTag, "hex"));
  const content = Buffer.concat([decipher.update(record.encryptedFile), decipher.final()]);
  await audit(req, "medical_record.download", "MedicalRecord", record.id);
  res.set({ "Content-Type": record.mediaType, "Content-Disposition": `attachment; filename="${record.title.replace(/[^\x20-\x7E]|["\\;]/g, "_")}"`, "Cache-Control": "private, no-store" }).send(content);
}));

app.post("/api/prescriptions", authenticate, requireRole("doctor"), asyncRoute(async (req, res) => {
  requireObjectId(req.body.patient, "patient id");
  requireObjectId(req.body.hospital, "hospital id");
  const doctor = await Doctor.findOne({ user: req.user.id, hospital: req.body.hospital, verified: true });
  if (!doctor) throw fail(403, "A verified doctor profile at this hospital is required.");
  const hasAppointment = await Appointment.exists({ patient: req.body.patient, doctor: doctor.id, status: { $in: ["confirmed", "completed"] } });
  if (!hasAppointment) throw fail(403, "A confirmed care relationship is required.");
  if (!Array.isArray(req.body.items) || req.body.items.length < 1 || req.body.items.length > 20) throw fail(400, "Provide between 1 and 20 prescription items.");
  const items = req.body.items.map((item) => ({ medicine: validateString(item.medicine, "Medicine", 120), dosage: validateString(item.dosage, "Dosage", 120), mealInstruction: typeof item.mealInstruction === "string" ? item.mealInstruction.slice(0, 120) : "", schedule: Array.isArray(item.schedule) ? item.schedule.slice(0, 8).map((time) => validateString(time, "Schedule", 60)) : [] }));
  const prescription = await Prescription.create({ patient: req.body.patient, doctor: doctor.id, hospital: req.body.hospital, items, authorizedAt: new Date() });
  await audit(req, "prescription.create", "Prescription", prescription.id);
  res.status(201).json({ data: prescription });
}));

app.get("/api/prescriptions", authenticate, asyncRoute(async (req, res) => {
  if (!["patient", "doctor"].includes(req.user.role)) throw fail(403, "You do not have permission to view prescriptions.");
  const patient = req.user.role === "patient" ? req.user.id : req.query.patient;
  if (!patient) throw fail(400, "Patient id is required.");
  if (req.user.role === "doctor") {
    const doctor = await Doctor.findOne({ user: req.user.id, verified: true }).select("_id");
    const [linked, consent] = await Promise.all([
      doctor && Appointment.exists({ patient, doctor: doctor.id, status: { $in: ["confirmed", "completed"] } }),
      User.exists({ _id: patient, consents: { $elemMatch: { scope: "records:share", subjectId: req.user.id, granted: true } } }),
    ]);
    if (!linked || !consent) throw fail(403, "Patient consent and an active verified care relationship are required.");
  }
  const data = await Prescription.find({ patient }).populate("doctor", "name specialties").populate("hospital", "name").sort({ authorizedAt: -1 }).lean();
  res.json({ data });
}));

app.post("/api/hospitals/:id/reviews", authenticate, requireRole("patient"), asyncRoute(async (req, res) => {
  requireObjectId(req.params.id, "hospital id");
  requireObjectId(req.body.appointment, "appointment id");
  const rating = Number(req.body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw fail(400, "Rating must be a whole number from 1 to 5.");
  const appointment = await Appointment.findOne({ _id: req.body.appointment, patient: req.user.id, hospital: req.params.id, status: "completed" });
  if (!appointment) throw fail(403, "A completed appointment at this hospital is required to leave a review.");
  const review = await Review.create({ patient: req.user.id, hospital: req.params.id, appointment: appointment.id, rating, comment: typeof req.body.comment === "string" ? req.body.comment.slice(0, 1500) : "" });
  await audit(req, "review.create", "Review", review.id);
  res.status(201).json({ data: review });
}));

app.post("/api/hospital/reviews/:id/respond", authenticate, requireRole("hospital", "admin"), asyncRoute(async (req, res) => {
  requireObjectId(req.params.id, "review id");
  const review = await Review.findById(req.params.id).populate("hospital", "owner");
  if (!review) throw fail(404, "Review not found.");
  if (req.user.role === "hospital" && review.hospital.owner.toString() !== req.user.id) throw fail(403, "You cannot respond to this hospital review.");
  review.response = validateString(req.body.response, "Response", 1500);
  await review.save();
  await audit(req, "review.respond", "Review", review.id);
  res.json({ data: { id: review.id, response: review.response, updatedAt: review.updatedAt } });
}));

app.get("/api/hospitals/:id/reviews", asyncRoute(async (req, res) => {
  requireObjectId(req.params.id, "hospital id");
  const hospitalExists = await Hospital.exists({ _id: req.params.id, status: "verified" });
  if (!hospitalExists) throw fail(404, "Verified hospital not found.");
  const data = await Review.find({ hospital: req.params.id }).select("rating comment response respondedAt createdAt").sort({ createdAt: -1 }).limit(100).lean();
  res.json({ data });
}));

app.post("/api/hospitals/:id/complaints", authenticate, requireRole("patient"), asyncRoute(async (req, res) => {
  requireObjectId(req.params.id, "hospital id");
  const hospital = await Hospital.findOne({ _id: req.params.id, status: "verified" }).select("_id");
  if (!hospital) throw fail(404, "Verified hospital not found.");
  const categories = ["service", "billing", "accessibility", "safety", "other"];
  if (!categories.includes(req.body.category)) throw fail(400, "Choose a valid complaint category.");
  if (req.body.appointment) {
    requireObjectId(req.body.appointment, "appointment id");
    const appointment = await Appointment.exists({ _id: req.body.appointment, patient: req.user.id, hospital: hospital.id });
    if (!appointment) throw fail(403, "This appointment is not linked to your account and the selected hospital.");
  }
  const complaint = await Complaint.create({ patient: req.user.id, hospital: hospital.id, appointment: req.body.appointment, category: req.body.category, description: validateString(req.body.description, "Description", 3000) });
  await audit(req, "complaint.create", "Complaint", complaint.id);
  res.status(201).json({ data: { id: complaint.id, status: complaint.status, createdAt: complaint.createdAt } });
}));

app.get("/api/hospital/complaints", authenticate, requireRole("hospital", "admin"), asyncRoute(async (req, res) => {
  const hospitals = req.user.role === "admin" ? undefined : await Hospital.find({ owner: req.user.id }).distinct("_id");
  if (req.user.role === "hospital" && !hospitals.length) throw fail(404, "No hospital is linked to this account.");
  const data = await Complaint.find(hospitals ? { hospital: { $in: hospitals } } : {}).select("hospital category description status response respondedAt createdAt").sort({ createdAt: -1 }).limit(100).lean();
  res.json({ data });
}));

app.post("/api/hospital/complaints/:id/respond", authenticate, requireRole("hospital", "admin"), asyncRoute(async (req, res) => {
  requireObjectId(req.params.id, "complaint id");
  const complaint = await Complaint.findById(req.params.id).populate("hospital", "owner");
  if (!complaint) throw fail(404, "Complaint not found.");
  if (req.user.role === "hospital" && complaint.hospital.owner.toString() !== req.user.id) throw fail(403, "You cannot respond to this hospital complaint.");
  complaint.response = validateString(req.body.response, "Response", 3000);
  complaint.status = "in_review";
  complaint.respondedAt = new Date();
  await complaint.save();
  await audit(req, "complaint.respond", "Complaint", complaint.id);
  res.json({ data: { id: complaint.id, status: complaint.status, respondedAt: complaint.respondedAt } });
}));

app.post("/api/assistant/summary", authenticate, requireRole("patient"), asyncRoute(async (req, res) => {
  const symptoms = validateString(req.body.symptoms, "Symptoms", 3000);
  const started = typeof req.body.started === "string" ? req.body.started.slice(0, 300) : "";
  await audit(req, "assistant.summary", "Assistant", req.user.id);
  res.json({ data: { summary: `Patient-reported concerns: ${symptoms}${started ? `; started: ${started}` : ""}. Review and edit this summary with your clinician.`, generatedBy: "structured-template", aiConfigured: false, disclaimer: "This summary is not a diagnosis or treatment recommendation." } });
}));

app.post("/api/consent", authenticate, asyncRoute(async (req, res) => {
  if (typeof req.body.grant !== "boolean" || !["records:share", "notifications", "ai:processing"].includes(req.body.scope)) throw fail(400, "A valid consent scope and boolean grant value are required.");
  const user = await User.findById(req.user.id);
  if (!user) throw fail(404, "Account not found.");
  let subjectId;
  if (req.body.scope === "records:share") {
    if (user.role !== "patient" || !req.body.subjectId || !mongoose.isValidObjectId(req.body.subjectId)) throw fail(400, "Patient record-sharing consent requires a valid doctor account id.");
    const doctorExists = await User.exists({ _id: req.body.subjectId, role: "doctor" });
    if (!doctorExists) throw fail(404, "Doctor account not found.");
    subjectId = new mongoose.Types.ObjectId(req.body.subjectId);
  }
  user.consents = user.consents.filter((consent) => !(consent.scope === req.body.scope && String(consent.subjectId || "") === String(subjectId || "")));
  user.consents.push({ scope: req.body.scope, subjectId, granted: req.body.grant, updatedAt: new Date() });
  await user.save();
  await audit(req, `consent.${req.body.grant ? "grant" : "withdraw"}`, req.body.scope, user.id);
  res.json({ message: `Consent ${req.body.grant ? "recorded" : "withdrawn"} for ${req.body.scope}.`, effectiveImmediately: true, subjectId: subjectId?.toString() });
}));

app.get("/api/profile", authenticate, asyncRoute(async (req, res) => {
  const user = await User.findById(req.user.id).select("name email role emergencyContacts insurance consents").lean();
  if (!user) throw fail(404, "Account not found.");
  res.json({ data: user });
}));

app.patch("/api/profile", authenticate, requireRole("patient"), asyncRoute(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw fail(404, "Account not found.");
  if (req.body.emergencyContacts !== undefined) {
    if (!Array.isArray(req.body.emergencyContacts) || req.body.emergencyContacts.length > 5) throw fail(400, "Provide up to five emergency contacts.");
    user.emergencyContacts = req.body.emergencyContacts.map((contact) => {
      if (!contact || typeof contact !== "object" || Array.isArray(contact)) throw fail(400, "Each emergency contact must be an object.");
      const phone = validateString(contact.phone, "Emergency contact phone", 30);
      if (!/^[+0-9() .-]{7,30}$/.test(phone)) throw fail(400, "Enter a valid emergency contact phone number.");
      return { name: validateString(contact.name, "Emergency contact name", 120), phone, relationship: validateString(contact.relationship, "Relationship", 60) };
    });
  }
  if (req.body.insurance !== undefined) {
    if (!req.body.insurance || typeof req.body.insurance !== "object" || Array.isArray(req.body.insurance)) throw fail(400, "Insurance information must be an object.");
    user.insurance = {
      provider: typeof req.body.insurance.provider === "string" ? req.body.insurance.provider.slice(0, 120).trim() : "",
      policyReference: typeof req.body.insurance.policyReference === "string" ? req.body.insurance.policyReference.slice(0, 120).trim() : "",
    };
  }
  await user.save();
  await audit(req, "profile.update", "User", user.id);
  res.json({ data: { emergencyContacts: user.emergencyContacts, insurance: user.insurance } });
}));

app.get("/api/admin/hospitals/pending", authenticate, requireRole("admin"), asyncRoute(async (_req, res) => {
  const data = await Hospital.find({ status: "pending" }).select("name ownershipType registrationNumber address departments createdAt").sort({ createdAt: 1 }).limit(100).lean();
  res.json({ data });
}));

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) return res.status(err.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({ error: err.code === "LIMIT_FILE_SIZE" ? "File must be no larger than 10 MB." : "Invalid file upload." });
  if (err.code === 11000) return res.status(409).json({ error: "An account with this email already exists." });
  if (err.name === "ValidationError" || err.name === "CastError") return res.status(400).json({ error: "The submitted data is invalid." });
  const status = Number.isInteger(err.status) ? err.status : 500;
  if (status >= 500) console.error("API error", { name: err.name, message: err.message });
  res.status(status).json({ error: status >= 500 ? "An unexpected server error occurred." : err.message });
});

await mongoose.connect(process.env.MONGODB_URI);
app.listen(port, () => console.log(`MediGuide API listening on http://localhost:${port}`));
