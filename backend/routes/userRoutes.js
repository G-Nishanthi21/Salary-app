const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const auth = require("../middlewaree/auth");
const crypto = require("crypto");
const RegistrationOTP = require("../models/RegistrationOTP");
const PasswordResetOTP = require("../models/PasswordResetOTP");

const router = express.Router();

// REGISTER SEND OTP API

router.post("/register/send-otp", async function (req, res) {

    try {

        const email = req.body.email;

        if (!email) {
            return res.status(400).json({
                message: "Email is required"
            });
        }

        const existingUser = await User.findOne({ email: email });

        if (existingUser) {
            return res.status(400).json({
                message: "Email already registered"
            });
        }

        const otp = crypto.randomInt(100000, 1000000).toString();

        const hashedOTP = await bcrypt.hash(otp, 10);

        await RegistrationOTP.deleteMany({ email: email });

        const otpData = new RegistrationOTP({

            email: email,
            otp: hashedOTP,
            expiresAt: new Date(Date.now() + 5 * 60 * 1000)

        });

        await otpData.save();

        // BREVO HTTPS API

        if (!process.env.BREVO_API_KEY || !process.env.FROM_EMAIL) {
            throw new Error("Brevo environment variables are missing");
        }

        const response = await fetch(
            "https://api.brevo.com/v3/smtp/email",
            {
                method: "POST",

                headers: {
                    "accept": "application/json",
                    "api-key": process.env.BREVO_API_KEY,
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    sender: {
                        name: "Cresendo",
                        email: process.env.FROM_EMAIL
                    },

                    to: [
                        {
                            email: email
                        }
                    ],

                    subject: "Cresendo - Email Verification OTP",

                    htmlContent: `
                        <h2>Cresendo Email Verification</h2>
                        <p>Your registration OTP is:</p>
                        <h1>${otp}</h1>
                        <p>This OTP expires in 5 minutes.</p>
                    `

                }),

                signal: AbortSignal.timeout(15000)
            }
        );

        if (!response.ok) {

            const errorData = await response.json();

            console.log("Brevo API Error:", errorData);

            throw new Error("Unable to send OTP email");

        }

        console.log("OTP email accepted by Brevo");

        res.status(200).json({
            message: "OTP sent successfully"
        });

    } catch (error) {

        console.log(error);

        res.status(500).json({
            message: "Unable to send OTP"
        });

    }

});


// REGISTER VERIFY OTP API

router.post("/register/verify-otp", async function (req, res) {

    try {

        const {
            name,
            email,
            phone,
            dateOfBirth,
            password,
            confirmPassword,
            otp
        } = req.body;

        if (
            !name ||
            !email ||
            !phone ||
            !dateOfBirth ||
            !password ||
            !confirmPassword ||
            !otp
        ) {

            return res.status(400).json({
                message: "All fields are required"
            });

        }

        if (password !== confirmPassword) {

            return res.status(400).json({
                message: "Passwords do not match"
            });

        }

        const otpData = await RegistrationOTP.findOne({
            email: email
        });

        if (!otpData) {

            return res.status(400).json({
                message: "Please request OTP again"
            });

        }

        if (otpData.expiresAt < new Date()) {

            await RegistrationOTP.deleteMany({ email: email });

            return res.status(400).json({
                message: "OTP expired. Please request OTP again"
            });

        }

        const isOTPValid = await bcrypt.compare(otp, otpData.otp);

        if (!isOTPValid) {

            return res.status(400).json({
                message: "Invalid OTP"
            });

        }

        const existingUser = await User.findOne({ email: email });

        if (existingUser) {

            await RegistrationOTP.deleteMany({ email: email });

            return res.status(400).json({
                message: "Email already registered"
            });

        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({

            name: name,
            email: email,
            phone: phone,
            dateOfBirth: new Date(dateOfBirth),
            password: hashedPassword

        });

        await newUser.save();

        await RegistrationOTP.deleteMany({ email: email });

        res.status(201).json({
            message: "Registration successful"
        });

    } catch (error) {

        console.log(error);

        res.status(500).json({
            message: "Registration failed"
        });

    }

});


// LOGIN API

router.post("/login", async function (req, res) {

    try {

        const email = req.body.email;
        const password = req.body.password;

        if (!email || !password) {

            return res.status(400).json({
                message: "Email and password are required"
            });

        }

        const user = await User.findOne({
            email: email
        });

        if (!user) {

            return res.status(404).json({
                message: "User not found"
            });

        }

        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatch) {

            return res.status(401).json({
                message: "Invalid password"
            });

        }

        const token = jwt.sign(
            { userId: user._id },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.status(200).json({

            message: "Login successful",

            token: token,

            user: {
                userId: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                dateOfBirth: user.dateOfBirth
            }

        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

    }

});


// PROFILE API

router.get("/profile", auth, async function (req, res) {

    try {

        const user = await User.findById(req.userId).select("-password");

        if (!user) {

            return res.status(404).json({
                message: "User not found"
            });

        }

        res.status(200).json({

            message: "Profile fetched successfully",
            user: user

        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

    }

});


// UPDATE USER PROFILE

router.put("/profile/update", auth, async function (req, res) {

    try {

        const {
            name,
            phone,
            dateOfBirth
        } = req.body;

        const user = await User.findById(req.userId);

        if (!user) {

            return res.status(404).json({
                message: "User not found"
            });

        }

        if (name) {
            user.name = name;
        }

        if (phone) {
            user.phone = phone;
        }

        if (dateOfBirth) {
            user.dateOfBirth = dateOfBirth;
        }

        await user.save();

        res.status(200).json({

            message: "Profile updated successfully",

            user: {
                userId: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                dateOfBirth: user.dateOfBirth
            }

        });

    } catch (error) {

        res.status(500).json({

            message: "Error updating profile",

            error: error.message

        });

    }

});


// CHANGE PASSWORD

router.put("/change-password", auth, async function (req, res) {

    try {

        const {
            currentPassword,
            newPassword,
            confirmPassword
        } = req.body;

        if (!currentPassword || !newPassword || !confirmPassword) {

            return res.status(400).json({
                message: "Please fill all password fields"
            });

        }

        if (newPassword !== confirmPassword) {

            return res.status(400).json({
                message: "New password and confirm password do not match"
            });

        }

        if (newPassword.length < 6) {

            return res.status(400).json({
                message: "Password must contain at least 6 characters"
            });

        }

        const user = await User.findById(req.userId);

        if (!user) {

            return res.status(404).json({
                message: "User not found"
            });

        }

        const isPasswordCorrect = await bcrypt.compare(
            currentPassword,
            user.password
        );

        if (!isPasswordCorrect) {

            return res.status(400).json({
                message: "Current password is incorrect"
            });

        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        user.password = hashedPassword;

        await user.save();

        res.status(200).json({

            message: "Password changed successfully"

        });

    } catch (error) {

        res.status(500).json({

            message: "Error changing password",

            error: error.message

        });

    }

});


// FORGOT PASSWORD VERIFY OTP

router.post("/forgot-password/verify-otp", async function (req, res) {

    try {

        const email = req.body.email;
        const otp = req.body.otp;

        if (!email || !otp) {

            return res.status(400).json({
                message: "Please enter email and OTP"
            });

        }

        const otpData = await PasswordResetOTP.findOne({
            email: email
        });

        if (!otpData) {

            return res.status(400).json({
                message: "OTP not found. Please request a new OTP"
            });

        }

        if (otpData.expiresAt < new Date()) {

            await PasswordResetOTP.deleteMany({
                email: email
            });

            return res.status(400).json({
                message: "OTP expired. Please request a new OTP"
            });

        }

        const isMatch = await bcrypt.compare(
            otp,
            otpData.otp
        );

        if (!isMatch) {

            return res.status(400).json({
                message: "Invalid OTP"
            });

        }

        res.status(200).json({
            message: "OTP verified successfully"
        });

    } catch (error) {

        res.status(500).json({
            message: "OTP verification failed",
            error: error.message
        });

    }

});


// FORGOT PASSWORD RESET

router.post("/forgot-password/reset", async function (req, res) {

    try {

        const email = req.body.email;
        const otp = req.body.otp;
        const newPassword = req.body.newPassword;
        const confirmPassword = req.body.confirmPassword;

        if (!email || !otp || !newPassword || !confirmPassword) {

            return res.status(400).json({
                message: "Please fill all fields"
            });

        }

        if (newPassword !== confirmPassword) {

            return res.status(400).json({
                message: "Passwords do not match"
            });

        }

        if (newPassword.length < 6) {

            return res.status(400).json({
                message: "Password must contain at least 6 characters"
            });

        }

        const otpData = await PasswordResetOTP.findOne({
            email: email
        });

        if (!otpData) {

            return res.status(400).json({
                message: "OTP not found. Please request a new OTP"
            });

        }

        if (otpData.expiresAt < new Date()) {

            await PasswordResetOTP.deleteMany({
                email: email
            });

            return res.status(400).json({
                message: "OTP expired. Please request a new OTP"
            });

        }

        const isMatch = await bcrypt.compare(
            otp,
            otpData.otp
        );

        if (!isMatch) {

            return res.status(400).json({
                message: "Invalid OTP"
            });

        }

        const user = await User.findById(otpData.userId);

        if (!user) {

            return res.status(404).json({
                message: "User not found"
            });

        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        user.password = hashedPassword;

        await user.save();

        await PasswordResetOTP.deleteMany({
            email: email
        });

        res.status(200).json({
            message: "Password reset successfully"
        });

    } catch (error) {

        res.status(500).json({
            message: "Password reset failed",
            error: error.message
        });

    }

});

module.exports = router;