const nodemailer = require("nodemailer");

const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "*";

module.exports = async (req, res) => {
  // --------------------------------------------------
  // CORS Headers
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
    // Get parameters from body
    // --------------------------------------------------
    const { to, subject, message, files } = req.body || {};

    // --------------------------------------------------
    // Validate required fields
    // --------------------------------------------------
    if (!to || !message) {
      return res.status(400).json({
        success: false,
        message: "Recipient ('to') and 'message' are required.",
      });
    }

    // --------------------------------------------------
    // Validate input limits
    // --------------------------------------------------
    if (typeof to !== "string" || to.length > 200) {
      return res.status(400).json({
        success: false,
        message: "Recipient email is invalid or too long.",
      });
    }

    if (subject && (typeof subject !== "string" || subject.length > 200)) {
      return res.status(400).json({
        success: false,
        message: "Subject is too long.",
      });
    }

    if (typeof message !== "string" || message.length > 10000) {
      return res.status(400).json({
        success: false,
        message: "Message is too long (maximum 10,000 characters).",
      });
    }

    // Email format regex validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(to.trim())) {
      return res.status(400).json({
        success: false,
        message: "Invalid recipient email address.",
      });
    }

    // --------------------------------------------------
    // Process Attachments (if any)
    // --------------------------------------------------
    const attachments = [];
    if (files) {
      const fileList = Array.isArray(files) ? files : [files];

      let totalAttachmentSizeBytes = 0;

      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        if (!file || typeof file !== "object") continue;

        let { filename, content, contentType, encoding } = file;

        if (!content) continue;

        filename = filename || `attachment-${i + 1}`;

        let bufferContent = content;

        // Handle Base64 Data URL (e.g. "data:image/png;base64,iVBORw...")
        if (typeof content === "string") {
          if (content.startsWith("data:")) {
            const matches = content.match(/^data:(.*?);base64,(.*)$/);
            if (matches && matches.length === 3) {
              if (!contentType) contentType = matches[1];
              bufferContent = Buffer.from(matches[2], "base64");
            } else {
              bufferContent = Buffer.from(content);
            }
          } else if (encoding === "base64" || isBase64(content)) {
            bufferContent = Buffer.from(content, "base64");
          } else {
            bufferContent = Buffer.from(content);
          }
        }

        totalAttachmentSizeBytes += bufferContent.length;

        // Limit total attachments size to ~3.5MB to fit within Vercel's 4.5MB payload limit
        if (totalAttachmentSizeBytes > 3.5 * 1024 * 1024) {
          return res.status(400).json({
            success: false,
            message: "Total size of attachments exceeds the 3.5 MB limit.",
          });
        }

        const attachmentObj = {
          filename: filename,
          content: bufferContent,
        };

        if (contentType) attachmentObj.contentType = contentType;

        attachments.push(attachmentObj);
      }
    }

    // --------------------------------------------------
    // Gmail Transporter Setup
    // --------------------------------------------------
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD,
      },
    });

    // --------------------------------------------------
    // Send Email
    // --------------------------------------------------
    const mailOptions = {
      from: `"Website Mailer" <${process.env.GMAIL_USER}>`,
      to: to.trim(),
      subject: subject || "Message from Website",
      text: message,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
          <h2>${escapeHtml(subject || "Message from Website")}</h2>
          <hr style="border: 0; border-top: 1px solid #eee;" />
          <p style="white-space: pre-wrap;">${escapeHtml(message)}</p>
          ${
            attachments.length > 0
              ? `<br/><p><em>Attached files: ${attachments.length}</em></p>`
              : ""
          }
        </div>
      `,
    };

    if (attachments.length > 0) {
      mailOptions.attachments = attachments;
    }

    await transporter.sendMail(mailOptions);

    // --------------------------------------------------
    // Success Response
    // --------------------------------------------------
    return res.status(200).json({
      success: true,
      message: "Email sent successfully.",
    });
  } catch (error) {
    console.error("Email sending error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to send email.",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// Helper: Simple base64 detection
function isBase64(str) {
  if (typeof str !== "string") return false;
  const regex = /^([A-Za-z0-9+/]{4})*([A-Za-z0-9+/]{3}=|[A-Za-z0-9+/]{2}==)?$/;
  return regex.test(str.trim());
}

// Helper: Escape HTML to prevent injection
function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
