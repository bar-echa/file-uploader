import nodemailer from "nodemailer";
import { emailConfig } from "./config.js";

// Send Email Utility
export function sendMail(recipient, subject, message) {
    let transporter = nodemailer.createTransport(emailConfig);

    let mailOptions = {
        from:"Your name",
        to: recipient,
        subject: subject,
        text: message,
    };

    transporter.sendMail(mailOptions, (error, info) => {
        if (error) {
            console.log(error);
        } else {
            console.log(`Email sent: ${info.response}`);
        }
    });
}
