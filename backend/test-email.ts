import * as nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false, // true for 465, false for other ports
  auth: {
    user: "quanliphongks@gmail.com",
    pass: "enxpkmqhbnmdhgir",
  },
});

async function main() {
  try {
    const info = await transporter.sendMail({
      from: '"Test" <quanliphongks@gmail.com>', // sender address
      to: "quanliphongks@gmail.com", // list of receivers
      subject: "Hello ✔", // Subject line
      text: "Hello world?", // plain text body
      html: "<b>Hello world?</b>", // html body
    });

    console.log("Message sent: %s", info.messageId);
  } catch (err) {
    console.error("Error sending mail:", err);
  }
}

main();
