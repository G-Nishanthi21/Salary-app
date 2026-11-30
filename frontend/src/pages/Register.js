
import React, { useState } from "react";
import { Eye, EyeOff, X } from "lucide-react";
import API_URL from "../api";
import "../styles/Register.css";

function Register() {

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [dateOfBirth, setDateOfBirth] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [errors, setErrors] = useState({});
    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState("");

    const [showOTP, setShowOTP] = useState(false);
    const [otp, setOtp] = useState("");
    const [otpMessage, setOtpMessage] = useState("");
    const [otpMessageType, setOtpMessageType] = useState("");
    const [otpLoading, setOtpLoading] = useState(false);

    function handlePhone(event) {

        const value = event.target.value.replace(/[^0-9]/g, "");

        if (value.length <= 10) {
            setPhone(value);
        }

    }

    function handleDateOfBirth(event) {

        let value = event.target.value.replace(/[^0-9]/g, "");

        if (value.length > 8) {
            value = value.substring(0, 8);
        }

        if (value.length > 4) {

            value = value.substring(0, 2) + "-" +
                value.substring(2, 4) + "-" +
                value.substring(4, 8);

        } else if (value.length > 2) {

            value = value.substring(0, 2) + "-" +
                value.substring(2, 4);

        }

        setDateOfBirth(value);

    }

    async function handleRegister(event) {

        event.preventDefault();

        setErrors({});
        setMessage("");
        setMessageType("");

        let newErrors = {};

        if (name.trim() === "") {
            newErrors.name = "Name is required";
        }

        if (email.trim() === "") {
            newErrors.email = "Email is required";
        }

        if (phone === "") {
            newErrors.phone = "Phone number is required";
        } else if (phone.length !== 10) {
            newErrors.phone = "Phone number must contain 10 digits";
        }

        if (dateOfBirth === "") {

            newErrors.dateOfBirth = "Date of birth is required";

        } else if (dateOfBirth.length !== 10) {

            newErrors.dateOfBirth = "Enter date in DD-MM-YYYY format";

        } else {

            const dateParts = dateOfBirth.split("-");

            const day = Number(dateParts[0]);
            const month = Number(dateParts[1]);
            const year = Number(dateParts[2]);

            const checkDate = new Date(year, month - 1, day);

            if (
                day < 1 ||
                day > 31 ||
                month < 1 ||
                month > 12 ||
                year < 1900 ||
                year > new Date().getFullYear() ||
                checkDate.getDate() !== day ||
                checkDate.getMonth() !== month - 1 ||
                checkDate.getFullYear() !== year
            ) {

                newErrors.dateOfBirth = "Please enter a valid date of birth";

            }

        }

        if (password === "") {
            newErrors.password = "Password is required";
        }

        if (confirmPassword === "") {
            newErrors.confirmPassword = "Confirm password is required";
        } else if (password !== confirmPassword) {
            newErrors.confirmPassword = "Passwords do not match";
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        try {

            setOtpLoading(true);

            const response = await fetch(API_URL + "/api/user/register/send-otp", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    email: email
                })

            });

            const data = await response.json();

            if (response.status === 200) {

                setShowOTP(true);
                setOtp("");
                setOtpMessage("OTP sent successfully. Please check your email.");
                setOtpMessageType("success");

            } else {

                setMessage(data.message);
                setMessageType("error");

            }

        } catch (error) {

            setMessage("Server connection failed");
            setMessageType("error");

        }

        setOtpLoading(false);

    }

    async function handleVerifyOTP() {

        setOtpMessage("");
        setOtpMessageType("");

        if (otp === "") {

            setOtpMessage("OTP is required");
            setOtpMessageType("error");
            return;

        }

        if (otp.length !== 6) {

            setOtpMessage("Enter 6 digit OTP");
            setOtpMessageType("error");
            return;

        }

        try {

            setOtpLoading(true);

            const dateParts = dateOfBirth.split("-");

            const formattedDate = dateParts[2] + "-" +
                dateParts[1] + "-" +
                dateParts[0];

            const response = await fetch(API_URL + "/api/user/register/verify-otp", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    name: name,
                    email: email,
                    phone: phone,
                    dateOfBirth: formattedDate,
                    password: password,
                    confirmPassword: confirmPassword,
                    otp: otp

                })

            });

            const data = await response.json();

            if (response.status === 201) {

                setShowOTP(false);

                setMessage("Registration successful! You can login now.");
                setMessageType("success");

                setName("");
                setEmail("");
                setPhone("");
                setDateOfBirth("");
                setPassword("");
                setConfirmPassword("");
                setOtp("");

            } else {

                setOtpMessage(data.message);
                setOtpMessageType("error");

            }

        } catch (error) {

            setOtpMessage("Server connection failed");
            setOtpMessageType("error");

        }

        setOtpLoading(false);

    }

    return (

        <div className="register-container">

            <div className="register-box">

                <h2>Create Account</h2>

                <form onSubmit={handleRegister} noValidate>

                    <div>
                        <input
                            type="text"
                            placeholder="Full Name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                        />
                        <p className="field-error">{errors.name}</p>
                    </div>

                    <div>
                        <input
                            type="email"
                            placeholder="Email Address"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                        <p className="field-error">{errors.email}</p>
                    </div>

                    <div>
                        <input
                            type="text"
                            placeholder="Phone Number"
                            value={phone}
                            onChange={handlePhone}
                            maxLength="10"
                            inputMode="numeric"
                        />
                        <p className="field-error">{errors.phone}</p>
                    </div>

                    <div>
                        <input
                            type="text"
                            placeholder="DD-MM-YYYY"
                            value={dateOfBirth}
                            onChange={handleDateOfBirth}
                            maxLength="10"
                            inputMode="numeric"
                        />
                        <p className="field-error">{errors.dateOfBirth}</p>
                    </div>

                    <div>
                        <div className="password-input">

                            <input
                                type={showPassword ? "text" : "password"}
                                placeholder="Password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />

                            <span onClick={() => setShowPassword(!showPassword)}>
                                {showPassword ? <Eye size={19} /> : <EyeOff size={19} />}
                            </span>

                        </div>

                        <p className="field-error">{errors.password}</p>
                    </div>

                    <div>
                        <div className="password-input">

                            <input
                                type={showConfirmPassword ? "text" : "password"}
                                placeholder="Confirm Password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                            />

                            <span onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                                {showConfirmPassword ? <Eye size={19} /> : <EyeOff size={19} />}
                            </span>

                        </div>

                        <p className="field-error">{errors.confirmPassword}</p>
                    </div>

                    <button type="submit" disabled={otpLoading}>
                        {otpLoading ? "Please wait..." : "Register"}
                    </button>

                </form>

                {message && (
                    <p className={"register-message " + messageType}>
                        {message}
                    </p>
                )}

                <p className="register-login">
                    Already have an account?
                    <a href="/login"> Login</a>
                </p>

            </div>

            {showOTP && (

                <div className="otp-overlay">

                    <div className="otp-popup">

                        <span
                            className="otp-close"
                            onClick={() => setShowOTP(false)}
                        >
                            <X size={20} />
                        </span>

                        <h2>Email Verification</h2>

                        <p>
                            We have sent a 6-digit OTP to
                        </p>

                        <p className="otp-email">
                            {email}
                        </p>

                        <input
                            type="text"
                            placeholder="Enter OTP"
                            value={otp}
                            onChange={(e) => {
                                const value = e.target.value.replace(/[^0-9]/g, "");
                                if (value.length <= 6) {
                                    setOtp(value);
                                }
                            }}
                            maxLength="6"
                            inputMode="numeric"
                        />

                        {otpMessage && (
                            <p className={"otp-message " + otpMessageType}>
                                {otpMessage}
                            </p>
                        )}

                        <button
                            type="button"
                            onClick={handleVerifyOTP}
                            disabled={otpLoading}
                        >
                            {otpLoading ? "Verifying..." : "Verify OTP"}
                        </button>

                    </div>

                </div>

            )}

        </div>

    );

}

export default Register;
