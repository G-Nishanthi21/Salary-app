
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useRef } from "react";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import "../styles/Mainlayout.css";

function MainLayout() {

    const navigate = useNavigate();
    const location = useLocation();

    const startX = useRef(0);
    const startY = useRef(0);
    const allowSwipe = useRef(false);

    const pages = [
        "/dashboard",
        "/salary",
        "/expenses",
        "/loans",
        "/other-income",
        "/group-savings",
        "/reports",
        "/transactions"
    ];

    function handleTouchStart(event) {

        if (window.innerWidth > 768) {
            return;
        }

        const target = event.target;

        if (
            target.closest("input") ||
            target.closest("textarea") ||
            target.closest("select") ||
            target.closest("button") ||
            target.closest("a") ||
            target.closest("[role='button']")
        ) {
            allowSwipe.current = false;
            return;
        }

        startX.current = event.touches[0].clientX;
        startY.current = event.touches[0].clientY;

        allowSwipe.current = true;
    }

    function handleTouchEnd(event) {

        if (!allowSwipe.current) {
            return;
        }

        allowSwipe.current = false;

        if (window.innerWidth > 768) {
            return;
        }

        let endX = event.changedTouches[0].clientX;
        let endY = event.changedTouches[0].clientY;

        let differenceX = endX - startX.current;
        let differenceY = endY - startY.current;

        if (
            Math.abs(differenceX) < 70 ||
            Math.abs(differenceX) < Math.abs(differenceY)
        ) {
            return;
        }

        let currentIndex = pages.indexOf(location.pathname);

        if (currentIndex === -1) {
            return;
        }

        if (differenceX < 0) {

            if (currentIndex < pages.length - 1) {
                navigate(pages[currentIndex + 1]);
            }

        } else {

            if (currentIndex > 0) {
                navigate(pages[currentIndex - 1]);
            }

        }
    }

    return (
        <div className="main-layout">

            <Navbar />

            <div className="main-layout-body">

                <Sidebar />

                <div
                    className="main-content"
                    onTouchStart={handleTouchStart}
                    onTouchEnd={handleTouchEnd}
                >
                    <Outlet />
                </div>

            </div>

        </div>
    );
}

export default MainLayout;
