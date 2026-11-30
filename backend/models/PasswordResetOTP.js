
const mongoose = require("mongoose");

const passwordResetOTPSchema = new mongoose.Schema({

    userId: {
        type: String,
        required: true
    },

    email: {
        type: String,
        required: true
    },

    otp: {
        type: String,
        required: true
    },

    expiresAt: {
        type: Date,
        required: true
    }

}, {
    timestamps: true
});

const PasswordResetOTP = mongoose.model("PasswordResetOTP", passwordResetOTPSchema);

module.exports = PasswordResetOTP;
