import mongoose from "mongoose";

const { Schema, model } = mongoose;

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ["patient", "hospital", "doctor", "admin"], default: "patient", required: true },
  consent: {
    privacyNoticeVersion: { type: String, required: true },
    acceptedAt: { type: Date, required: true },
  },
  consents: [{ scope: { type: String, enum: ["records:share", "notifications", "ai:processing"], required: true }, subjectId: { type: Schema.Types.ObjectId, ref: "User" }, granted: { type: Boolean, required: true }, updatedAt: { type: Date, required: true } }],
  emergencyContacts: [{ name: { type: String, maxlength: 120 }, phone: { type: String, maxlength: 30 }, relationship: { type: String, maxlength: 60 } }],
  insurance: { provider: { type: String, maxlength: 120 }, policyReference: { type: String, maxlength: 120 } },
}, { timestamps: true, strict: "throw" });

const hospitalSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 180 },
  ownershipType: { type: String, enum: ["government", "private", "other"], required: true },
  registrationNumber: { type: String, required: true, trim: true, maxlength: 100 },
  address: { type: String, required: true, trim: true, maxlength: 500 },
  departments: [{ type: String, trim: true, maxlength: 100 }],
  facilities: [{ type: String, trim: true, maxlength: 100 }],
  status: { type: String, enum: ["pending", "verified", "rejected"], default: "pending" },
  owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
  estimates: [{ service: { type: String, maxlength: 160 }, amountMin: { type: Number, min: 0 }, amountMax: { type: Number, min: 0 }, currency: { type: String, default: "INR" }, updatedAt: Date }],
  queueTrackingEnabled: { type: Boolean, default: false },
}, { timestamps: true, strict: "throw" });

const doctorSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  specialties: [{ type: String, trim: true, maxlength: 100 }],
  registrationId: { type: String, required: true, trim: true },
  hospital: { type: Schema.Types.ObjectId, ref: "Hospital", required: true },
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  verified: { type: Boolean, default: false },
  consultationFee: { amount: Number, currency: { type: String, default: "INR" }, lastConfirmedAt: Date },
  availability: [{ start: Date, end: Date }],
}, { timestamps: true, strict: "throw" });

const appointmentSchema = new Schema({
  patient: { type: Schema.Types.ObjectId, ref: "User", required: true },
  hospital: { type: Schema.Types.ObjectId, ref: "Hospital", required: true },
  doctor: { type: Schema.Types.ObjectId, ref: "Doctor", required: true },
  requestedAt: { type: Date, required: true },
  reason: { type: String, maxlength: 500 },
  status: { type: String, enum: ["requested", "confirmed", "cancelled", "completed"], default: "requested" },
  queueNumber: { type: Number, min: 1 },
  estimatedWaitMinutes: { type: Number, min: 0 },
}, { timestamps: true, strict: "throw" });

const medicalRecordSchema = new Schema({
  patient: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 180 },
  mediaType: { type: String, enum: ["application/pdf", "image/jpeg", "image/png"], required: true },
  encryptedFile: { type: Buffer, required: true, select: false },
  iv: { type: String, required: true, select: false },
  authTag: { type: String, required: true, select: false },
  extractedValues: [{ name: String, value: Number, unit: String, referenceMin: Number, referenceMax: Number, measuredAt: Date }],
}, { timestamps: true, strict: "throw" });

const prescriptionSchema = new Schema({
  patient: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  doctor: { type: Schema.Types.ObjectId, ref: "Doctor", required: true },
  hospital: { type: Schema.Types.ObjectId, ref: "Hospital", required: true },
  items: [{ medicine: { type: String, required: true }, dosage: { type: String, required: true }, mealInstruction: String, schedule: [String] }],
  authorizedAt: { type: Date, required: true },
  active: { type: Boolean, default: true },
}, { timestamps: true, strict: "throw" });

const reviewSchema = new Schema({
  patient: { type: Schema.Types.ObjectId, ref: "User", required: true },
  hospital: { type: Schema.Types.ObjectId, ref: "Hospital", required: true },
  appointment: { type: Schema.Types.ObjectId, ref: "Appointment", required: true },
  rating: { type: Number, min: 1, max: 5, required: true },
  comment: { type: String, maxlength: 1500 },
  response: { type: String, maxlength: 1500 },
}, { timestamps: true, strict: "throw" });
reviewSchema.index({ appointment: 1 }, { unique: true });

const complaintSchema = new Schema({
  patient: { type: Schema.Types.ObjectId, ref: "User", required: true },
  hospital: { type: Schema.Types.ObjectId, ref: "Hospital", required: true },
  appointment: { type: Schema.Types.ObjectId, ref: "Appointment" },
  category: { type: String, enum: ["service", "billing", "accessibility", "safety", "other"], required: true },
  description: { type: String, required: true, maxlength: 3000 },
  status: { type: String, enum: ["open", "in_review", "resolved"], default: "open" },
  response: { type: String, maxlength: 3000 },
  respondedAt: Date,
}, { timestamps: true, strict: "throw" });

const auditSchema = new Schema({
  actor: { type: Schema.Types.ObjectId, ref: "User", required: true },
  action: { type: String, required: true },
  resourceType: { type: String, required: true },
  resourceId: { type: String },
  occurredAt: { type: Date, default: Date.now },
  requestId: String,
}, { strict: "throw", versionKey: false });

export const User = model("User", userSchema);
export const Hospital = model("Hospital", hospitalSchema);
export const Doctor = model("Doctor", doctorSchema);
export const Appointment = model("Appointment", appointmentSchema);
export const MedicalRecord = model("MedicalRecord", medicalRecordSchema);
export const Prescription = model("Prescription", prescriptionSchema);
export const Review = model("Review", reviewSchema);
export const Complaint = model("Complaint", complaintSchema);
export const AuditLog = model("AuditLog", auditSchema);
