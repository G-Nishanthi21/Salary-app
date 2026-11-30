const mongoose = require("mongoose");

const registrationOTPSchema = new mongoose.Schema({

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

}, { timestamps: true });

const RegistrationOTP = mongoose.model("RegistrationOTP", registrationOTPSchema);

module.exports = RegistrationOTP;