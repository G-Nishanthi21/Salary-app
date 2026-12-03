import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import API_URL from "../api";
import "../styles/Login.css";

function Login() {
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState("");

    // Show a message when the user was logged out because the session expired
    useEffect(function () {

        const expiredInUrl = window.location.search.indexOf("expired=1") !== -1;
        const expiredFlag = localStorage.getItem("sessionExpired") === "1";

        if (expiredInUrl || expiredFlag) {
            setMessage("Your session has expired. Please login again.");
            setMessageType("error");
            localStorage.removeItem("sessionExpired");
        }

    }, []);

    async function handleLogin(event) {
        event.preventDefault();
        setMessage("");
        setMessageType("");
        try {
            const response = await fetch(API_URL + "/api/user/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password })
            });
            const data = await response.json();
            if (response.status === 200) {
                localStorage.setItem("userToken", data.token);
                localStorage.setItem("userDetails", JSON.stringify(data.user));
                localStorage.removeItem("sessionExpired");
                setMessage("Login successful! Welcome to Cresendo.");
                setMessageType("success");
                // Navigate immediately after storing token
                navigate("/dashboard", { replace: true });
            } else {
                setMessage(data.message || "Login failed");
                setMessageType("error");
            }
        } catch (error) {
            setMessage("Server connection failed");
            setMessageType("error");
        }
    }

    return (
        <div className="login-container">
            <div className="login-box">
                <h2>Welcome to Cresendo</h2>
                <p>Login to manage your money</p>
                <form onSubmit={handleLogin}>
                    <input
                        type="email"
                        placeholder="Email Address"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        required
                    />
                    <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        required
                    />
                    <button type="submit">Login</button>
                    <p>
                        Don't have an account?
                        <span className="register-link" onClick={() => navigate("/register")}>Register</span>
                    </p>
                </form>
                {message && (
                    <p className={"login-message " + messageType}>{message}</p>
                )}
            </div>
        </div>
    );
}

export default Login;
