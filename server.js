require("dotenv").config();

const express = require("express");
const nodemailer = require("nodemailer");
const multer = require("multer");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    const allowed = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ];

    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF, DOC and DOCX files are allowed."));
    }
  }
});

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: false,   // 587-ku false
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

app.post("/apply", upload.single("resume"), async (req, res) => {
  try {
    const { name, email, phone, position, message } = req.body;

    if (!name || !email || !phone || !position || !req.file) {
      return res.status(400).json({
        success: false,
        message: "Please complete all required fields and upload your resume."
      });
    }

    await transporter.sendMail({
      from: `"Quatrox Careers" <${process.env.MAIL_FROM}>`,
      to: process.env.HR_EMAIL,
      replyTo: email,
      subject: `Job Application - ${position} - ${name}`,
      text: `
New Job Application

Name: ${name}
Email: ${email}
Phone: ${phone}
Position: ${position}

Cover Message:
${message || "Not provided"}
      `,
      attachments: [
        {
          filename: req.file.originalname,
          content: req.file.buffer
        }
      ]
    });

    res.json({
      success: true,
      message: "Your application has been submitted successfully!"
    });

  } catch (error) {
    console.error("Application error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to submit your application. Please try again."
    });
  }
});

transporter.verify((error) => {
  if (error) {
    console.log("SMTP connection failed:", error.message);
  } else {
    console.log("SMTP connection successful!");
  }
});

app.listen(3000, () => {
  console.log("Backend running on http://localhost:3000");
});

