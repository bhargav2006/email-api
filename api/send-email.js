const nodemailer = require("nodemailer");

const ALLOWED_ORIGIN = "https://bhargav2006.github.io";

module.exports = async (req, res) => {
  // --------------------------------------------------
  // CORS
  // --------------------------------------------------

  res.setHeader("Access-Control-Allow-Origin", ALLOWED_ORIGIN);
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  // Browser preflight request
  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  // --------------------------------------------------
  // Only POST is allowed
  // --------------------------------------------------

  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "Method not allowed",
    });
  }

  try {
    // --------------------------------------------------
    // Get data from portfolio
    // --------------------------------------------------

    const { name, email, subject, message } = req.body || {};

    // --------------------------------------------------
    // Validate required fields
    // --------------------------------------------------

    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        message: "Name, email and message are required.",
      });
    }

    // --------------------------------------------------
    // Limit input size
    // --------------------------------------------------

    if (name.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Name is too long.",
      });
    }

    if (email.length > 200) {
      return res.status(400).json({
        success: false,
        message: "Email is too long.",
      });
    }

    if (subject && subject.length > 200) {
      return res.status(400).json({
        success: false,
        message: "Subject is too long.",
      });
    }

    if (message.length > 5000) {
      return res.status(400).json({
        success: false,
        message: "Message is too long.",
      });
    }

    // --------------------------------------------------
    // Validate email
    // --------------------------------------------------

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Invalid email address.",
      });
    }

    // --------------------------------------------------
    // Gmail transporter
    // --------------------------------------------------

    const transporter = nodemailer.createTransport({
      service: "gmail",

      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD,
      },
    });

    // --------------------------------------------------
    // Send portfolio contact message
    // --------------------------------------------------

    await transporter.sendMail({
      // Your Gmail account
      from: `"Portfolio Contact" <${process.env.GMAIL_USER}>`,

      // YOUR inbox
      to: process.env.GMAIL_USER,

      // When you click Reply in Gmail,
      // it will reply directly to the visitor
      replyTo: email,

      subject: subject || `Portfolio Contact from ${name}`,

      text: `
New message from your portfolio

Name: ${name}
Email: ${email}
Subject: ${subject || "No subject"}

Message:
${message}
      `,

      html: `
        <h2>New Portfolio Contact</h2>

        <p>
          <strong>Name:</strong>
          ${escapeHtml(name)}
        </p>

        <p>
          <strong>Email:</strong>
          ${escapeHtml(email)}
        </p>

        <p>
          <strong>Subject:</strong>
          ${escapeHtml(subject || "No subject")}
        </p>

        <hr>

        <p><strong>Message:</strong></p>

        <p>
          ${escapeHtml(message).replace(/\n/g, "<br>")}
        </p>
      `,
    });

    // --------------------------------------------------
    // Success
    // --------------------------------------------------

    return res.status(200).json({
      success: true,
      message: "Your message has been sent successfully.",
    });
  } catch (error) {
    console.error("Email sending error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to send email.",
    });
  }
};

// --------------------------------------------------
// Prevent HTML injection
// --------------------------------------------------

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
