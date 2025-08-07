require("dotenv").config();
const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: false, 
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const sendMail = async (email, otp) => {
  try {
    const mailOptions = {
      from: "<manageroffice424@gmail.com>",
      to: email,
      subject: "Tu código de verificación (MFA)",
      text: `Tu código de verificación es: ${otp}. Este código expirará en 10 minutos.`,
    };

    console.log('Intentando enviar correo a:', email);
    const info = await transporter.sendMail(mailOptions);
    console.log('Correo enviado exitosamente:', info);
    return true;
  } catch (error) {
    console.error('Error al enviar correo:', error);
    throw error;
  }
};

// Nueva función para enviar correo de recuperación de contraseña
const sendPasswordResetEmail = async (email, resetToken) => {
  try {
    const resetUrl = `${process.env.BASE_URL || 'http://localhost:3000'}/login.html?token=${resetToken}`;
    
    const mailOptions = {
      from: "<manageroffice424@gmail.com>",
      to: email,
      subject: "Recuperación de contraseña - YoVoy App",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Recuperación de contraseña</h2>
          <p>Has solicitado restablecer tu contraseña para tu cuenta de YoVoy App.</p>
          <p>Haz clic en el siguiente enlace para crear una nueva contraseña:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" style="background-color: #007bff; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">Restablecer contraseña</a>
          </div>
          <p style="color: #666; font-size: 14px;">Este enlace expirará en 1 hora por seguridad.</p>
          <p style="color: #666; font-size: 14px;">Si no solicitaste este cambio, puedes ignorar este correo.</p>
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #999; font-size: 12px;">YoVoy App - Sistema de gestión</p>
        </div>
      `,
      text: `
        Recuperación de contraseña
        
        Has solicitado restablecer tu contraseña para tu cuenta de YoVoy App.
        
        Visita el siguiente enlace para crear una nueva contraseña:
        ${resetUrl}
        
        Este enlace expirará en 1 hora por seguridad.
        
        Si no solicitaste este cambio, puedes ignorar este correo.
      `
    };

    console.log('Intentando enviar correo de recuperación a:', email);
    const info = await transporter.sendMail(mailOptions);
    console.log('Correo de recuperación enviado exitosamente:', info);
    return true;
  } catch (error) {
    console.error('Error al enviar correo de recuperación:', error);
    throw error;
  }
};

module.exports = {
  sendMail,
  sendPasswordResetEmail
};
