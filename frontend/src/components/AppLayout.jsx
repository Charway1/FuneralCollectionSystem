import { useEffect, useRef, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { rolePaths } from "../constants/navigation";

function AppLayout() {
    const [mobileNavOpen, setMobileNavOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [isMobile, setIsMobile] = useState(() => window.matchMedia("(max-width: 991.98px)").matches);
    const location = useLocation();
    const mainRef = useRef(null);
    const role = localStorage.getItem("role");

    useEffect(() => {
        const breakpoint = window.matchMedia("(max-width: 991.98px)");
        const syncViewport = () => {
            setIsMobile(breakpoint.matches);
            if (!breakpoint.matches) setMobileNavOpen(false);
        };
        breakpoint.addEventListener("change", syncViewport);
        return () => breakpoint.removeEventListener("change", syncViewport);
    }, []);

    useEffect(() => {
        if (!isMobile || !mobileNavOpen) return undefined;
        const closeOnEscape = (event) => {
            if (event.key === "Escape") {
                setMobileNavOpen(false);
                mainRef.current?.focus();
            }
        };
        document.addEventListener("keydown", closeOnEscape);
        return () => document.removeEventListener("keydown", closeOnEscape);
    }, [isMobile, mobileNavOpen]);

    if (!localStorage.getItem("token") || !rolePaths[role]) return <Navigate to="/login" replace />;
    if (!rolePaths[role]?.includes(location.pathname)) return <Navigate to="/dashboard" replace />;

    const handleNavigationToggle = () => {
        if (isMobile) setMobileNavOpen((open) => !open);
        else setSidebarCollapsed((collapsed) => !collapsed);
    };
    const closeMobileNav = () => {
        setMobileNavOpen(false);
        requestAnimationFrame(() => mainRef.current?.focus());
    };

    return (
        <div className={`app-shell${mobileNavOpen ? " sidebar-open" : ""}${sidebarCollapsed && !isMobile ? " sidebar-collapsed" : ""}`}>
            <Sidebar
                collapsed={sidebarCollapsed && !isMobile}
                mobileOpen={mobileNavOpen}
                isMobile={isMobile}
                onNavigate={closeMobileNav}
            />

            {isMobile && mobileNavOpen && (
                <button
                    aria-label="Close navigation"
                    className="sidebar-backdrop"
                    onClick={closeMobileNav}
                    type="button"
                />
            )}

            <div aria-hidden={isMobile && mobileNavOpen ? "true" : undefined} className="app-main" inert={isMobile && mobileNavOpen ? true : undefined}>
                <Topbar
                    isMobile={isMobile}
                    mobileNavOpen={mobileNavOpen}
                    sidebarCollapsed={sidebarCollapsed}
                    onMenuClick={handleNavigationToggle}
                />
                <main className="app-content" ref={mainRef} tabIndex="-1">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

export default AppLayout;
