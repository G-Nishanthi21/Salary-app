
import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";

import {
    LayoutDashboard,
    Wallet,
    ArrowLeftRight,
    Receipt,
    HandCoins,
    PiggyBank,
    ChartNoAxesCombined,
    Users,
    Settings,
    LogOut,
    MoreHorizontal,
    X
} from "lucide-react";

import "../styles/Sidebar.css";

function Sidebar() {

    const [showMore, setShowMore] = useState(false);

    const navigate = useNavigate();

    function logout() {
        localStorage.removeItem("userToken");
        navigate("/login");
    }

    function closeMore() {
        setShowMore(false);
    }

    return (

        <div className="sidebar">

            <div className="sidebar-title">
                <h2>Cresendo</h2>
                <p>Money Management</p>
            </div>

            <div className="sidebar-menu">

                <NavLink to="/dashboard" className="sidebar-link">
                    <LayoutDashboard size={20} />
                    <span>Dashboard</span>
                </NavLink>

                <NavLink to="/salary" className="sidebar-link">
                    <Wallet size={20} />
                    <span>Salary</span>
                </NavLink>

                <NavLink to="/transactions" className="sidebar-link">
                    <ArrowLeftRight size={20} />
                    <span>Transactions</span>
                </NavLink>

                <NavLink to="/expenses" className="sidebar-link">
                    <Receipt size={20} />
                    <span>Expenses</span>
                </NavLink>

                <NavLink to="/loans" className="sidebar-link">
                    <HandCoins size={20} />
                    <span>Loans</span>
                </NavLink>

                <NavLink to="/other-income" className="sidebar-link">
                    <Wallet size={20} />
                    <span>Other Income</span>
                </NavLink>

                <NavLink to="/group-savings" className="sidebar-link">
                    <Users size={20} />
                    <span>Group Savings</span>
                </NavLink>

                <NavLink to="/reports" className="sidebar-link">
                    <ChartNoAxesCombined size={20} />
                    <span>Reports</span>
                </NavLink>

            </div>

            <div className="sidebar-logout">
                <button onClick={logout}>
                    <LogOut size={20} />
                    <span>Logout</span>
                </button>
            </div>

            <div className="mobile-bottom-nav">

                <NavLink to="/dashboard" className="mobile-nav-link">
                    <LayoutDashboard size={21} />
                    <span>Home</span>
                </NavLink>

                <NavLink to="/salary" className="mobile-nav-link">
                    <Wallet size={21} />
                    <span>Salary</span>
                </NavLink>

                <NavLink to="/transactions" className="mobile-nav-link">
                    <ArrowLeftRight size={21} />
                    <span>History</span>
                </NavLink>

                <NavLink to="/expenses" className="mobile-nav-link">
                    <Receipt size={21} />
                    <span>Expenses</span>
                </NavLink>

                <button
                    className={showMore ? "mobile-nav-link more-active" : "mobile-nav-link"}
                    onClick={function () {
                        setShowMore(!showMore);
                    }}
                >
                    {showMore ? <X size={21} /> : <MoreHorizontal size={21} />}
                    <span>More</span>
                </button>

            </div>

            {showMore && (

                <div className="mobile-more-menu">

                    <NavLink to="/loans" onClick={closeMore}>
                        <HandCoins size={19} />
                        Loans
                    </NavLink>

                    <NavLink to="/other-income" onClick={closeMore}>
                        <Wallet size={19} />
                        Other Income
                    </NavLink>

                    <NavLink to="/group-savings" onClick={closeMore}>
                        <Users size={19} />
                        Group Savings
                    </NavLink>

                    <NavLink to="/reports" onClick={closeMore}>
                        <ChartNoAxesCombined size={19} />
                        Reports
                    </NavLink>

                    <NavLink to="/settings" onClick={closeMore}>
                        <Settings size={19} />
                        Settings
                    </NavLink>

                    <button onClick={logout}>
                        <LogOut size={19} />
                        Logout
                    </button>

                </div>

            )}

        </div>

    );

}

export default Sidebar;
