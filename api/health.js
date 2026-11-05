module.exports = (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "GET") {
    return res.status(405).json({
      status: "error",
      message: "Method not allowed",
    });
  }

  const responseData = {
    status: "running",
    service: "Email API",
    message: "Server is up and running smoothly.",
    timestamp: new Date().toISOString(),
    routes: [
      {
        path: "/api/send-mail-to",
        method: "POST",
        description: "Send an email to any recipient with optional attachments.",
        headers: {
          "Content-Type": "application/json",
        },
        required_parameters: {
          to: "Recipient email address (string, required)",
          message: "Email body text (string, max 10,000 characters, required)",
        },
        optional_parameters: {
          subject: "Email subject line (string, max 200 characters)",
          files: "File or array of files to attach: [ { filename, content (base64 or string), contentType } ]",
        },
        example_payload: {
          to: "recipient@example.com",
          subject: "Hello from Email API",
          message: "This is a test email message.",
          files: [
            {
              filename: "example.txt",
              content: "SGVsbG8gV29ybGQ=",
              contentType: "text/plain",
            },
          ],
        },
      },
      {
        path: "/api/send-email",
        method: "POST",
        description: "Portfolio contact form endpoint that sends message directly to the owner inbox.",
        headers: {
          "Content-Type": "application/json",
        },
        required_parameters: {
          name: "Sender's name (string, max 100 characters, required)",
          email: "Sender's email address (string, required)",
          message: "Message content (string, max 5,000 characters, required)",
        },
        optional_parameters: {
          subject: "Subject line (string, max 200 characters)",
        },
        example_payload: {
          name: "Bhargav",
          email: "sender@example.com",
          subject: "Portfolio Contact",
          message: "Hello! Reaching out through your portfolio contact form.",
        },
      },
      {
        path: "/api/health",
        method: "GET",
        description: "Health check and available routes documentation.",
        required_parameters: {},
        optional_parameters: {},
      },
    ],
  };

  res.setHeader("Content-Type", "application/json; charset=utf-8");
  return res.status(200).send(JSON.stringify(responseData, null, 2));
};
