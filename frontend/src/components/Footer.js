
import React, { useState, useEffect } from "react";
import { NavLink, useLocation } from "react-router-dom";
import "../styles/Footer.css";

function Footer() {

    const [showMore, setShowMore] = useState(false);
    const location = useLocation();

    useEffect(function () {
        setShowMore(false);
    }, [location.pathname]);

    function closeMore() {
        setShowMore(false);
    }

    
    return (
        <div className="footer-container">
            {showMore && (
                <div className="more-menu">
                    <NavLink to="/loans" onClick={closeMore}>
                        <span>⇄</span>
                        <p>Loans</p>
                    </NavLink>

                    <NavLink to="/other-income" onClick={closeMore}>
                        <span>＋</span>
                        <p>Other Income</p>
                    </NavLink>

                    <NavLink to="/group-savings" onClick={closeMore}>
                        <span>₹</span>
                        <p>Group Savings</p>
                    </NavLink>

                    <NavLink to="/reports" onClick={closeMore}>
                        <span>▤</span>
                        <p>Reports</p>
                    </NavLink>
                </div>

            )}

            <div className="footer">

                <NavLink to="/dashboard" className="footer-item">
                    <span>⌂</span>
                    <p>Home</p>
                </NavLink>

                <NavLink to="/salary" className="footer-item">
                    <span>₹</span>
                    <p>Salary</p>
                </NavLink>

                <NavLink to="/transactions" className="footer-item">
                    <span>⇄</span>
                    <p>History</p>
                </NavLink>

                <NavLink to="/expenses" className="footer-item">
                    <span>↗</span>
                    <p>Expenses</p>
                </NavLink>

                <div
                    className={
                        location.pathname === "/loans" ||
                        location.pathname === "/other-income" ||
                        location.pathname === "/group-savings" ||
                        location.pathname === "/reports"
                            ? "footer-item more-active"
                            : "footer-item"
                    }
                    onClick={function () {
                        setShowMore(!showMore);
                    }}
                >
                    <span>☰</span>
                    <p>More</p>
                </div>

            </div>

        </div>

    );

}

export default Footer;
