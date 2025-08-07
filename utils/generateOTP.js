// ✅ utils/generateOTP.js
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString(); // Código OTP de 6 dígitos
};

module.exports = generateOTP;
