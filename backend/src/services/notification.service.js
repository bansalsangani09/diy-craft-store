import nodemailer from "nodemailer";
import Notification from "../models/Notification.js";

function isSmtpConfigured() {
  return Boolean(process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS);
}

function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT || 587),
    secure: process.env.EMAIL_SECURE === "true",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
}

export async function dispatchNotification({
  recipientType = "customer",
  userId = null,
  email = "",
  channel = "email",
  template,
  subject,
  body,
  html = "",
  relatedType = "system",
  relatedId = null,
}) {
  const record = await Notification.create({
    recipientType,
    userId,
    email,
    channel,
    template,
    subject,
    body: ["email_verification","password_reset"].includes(template) ? "[private authentication link]" : body,
    relatedType,
    relatedId,
    status: channel === "in_app" ? "sent" : "queued",
    sentAt: channel === "in_app" ? new Date() : null,
  });

  if (channel === "in_app") {
    return record;
  }

  if (channel === "email") {
    if(userId && recipientType==="customer" && ["order","refund"].includes(relatedType)){
      await Notification.create({recipientType,userId,channel:"in_app",template,subject,body,relatedType,relatedId,status:"sent",sentAt:new Date()});
    }
    if (!email) {
      record.status = "failed";
      record.lastError = "Recipient email missing";
      await record.save();
      return record;
    }

    if(process.env.NODE_ENV==="development" && process.env.DEV_EMAIL_SIMULATION==="true"){
      record.status="skipped_no_smtp";
      record.lastError="Development preview only; no email sent";
      await record.save();
      return record;
    }
    if (!isSmtpConfigured()) {
      record.status = "skipped_no_smtp";
      record.lastError = "SMTP credentials not configured (EMAIL_HOST/EMAIL_USER/EMAIL_PASS)";
      await record.save();
      return record;
    }

    try {
      const transporter = createTransporter();
      const info = await transporter.sendMail({
        from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
        to: email,
        subject,
        text: body,
        ...(html ? {html} : {}),
      });
      record.status = "sent";
      record.attempts = 1;
      record.providerMessageId = info.messageId || "";
      record.sentAt = new Date();
      await record.save();
    } catch (err) {
      record.status = "failed";
      record.attempts = 1;
      record.lastError = err.message;
      await record.save();
      console.error(`[Notification:${template}] SMTP failed:`, err.message);
    }
  }

  return record;
}

export async function listUserNotifications(userId) {
  return Notification.find({ userId, channel: "in_app" })
    .sort({ createdAt: -1 })
    .limit(50);
}

export async function markNotificationRead(userId, notificationId) {
  return Notification.findOneAndUpdate(
    { _id: notificationId, userId },
    { readAt: new Date() },
    { new: true }
  );
}

export async function markAllNotificationsRead(userId) {
  await Notification.updateMany({ userId, readAt: null }, { readAt: new Date() });
  return listUserNotifications(userId);
}
