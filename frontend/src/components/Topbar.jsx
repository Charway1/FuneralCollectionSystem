import { Link, useLocation, useNavigate } from "react-router-dom";
import { pageLabels } from "../constants/navigation";
import ThemeToggle from "./ThemeToggle";
import { logout } from "../assets/services/api";

function Topbar({ onMenuClick, isMobile = false, mobileNavOpen = false, sidebarCollapsed = false }) {
    const location = useLocation();
    const navigate = useNavigate();
    const username = localStorage.getItem("username") || "Account";
    const role = localStorage.getItem("role") || "Signed in";
    const initials = username.slice(0, 1).toUpperCase();

    const handleLogout = async () => {
        try {
            await logout();
        } catch {
            // Clear the local session even when the server cannot be reached.
        } finally {
            localStorage.removeItem("token");
            localStorage.removeItem("username");
            localStorage.removeItem("role");
            navigate("/login", { replace: true });
        }
    };

    return (
        <header className="topbar app-topbar">
            <div className="topbar-custom">
                <button
                    aria-controls="primary-navigation"
                    aria-expanded={isMobile ? mobileNavOpen : !sidebarCollapsed}
                    aria-label={isMobile ? (mobileNavOpen ? "Close navigation" : "Open navigation") : (sidebarCollapsed ? "Expand navigation" : "Collapse navigation")}
                    className="mobile-menu-btn"
                    onClick={onMenuClick}
                    type="button"
                >
                    <i aria-hidden="true" className={isMobile ? "iconoir-menu-scale" : sidebarCollapsed ? "iconoir-nav-arrow-right" : "iconoir-nav-arrow-left"} />
                </button>

                <div aria-label="Current page" className="topbar-context">
                    <span className="topbar-brand">Funeral Collection</span>
                    <span aria-hidden="true" className="topbar-separator">/</span>
                    <span className="topbar-current-page">
                        {pageLabels[location.pathname] || "Workspace"}
                    </span>
                </div>

                <ThemeToggle />

                <details className="account-menu">
                    <summary aria-label={`Account menu for ${username}`}>
                        <span aria-hidden="true" className="account-avatar">{initials}</span>
                        <span className="account-copy">
                            <strong>{username}</strong>
                            <small>{role}</small>
                        </span>
                        <i aria-hidden="true" className="iconoir-nav-arrow-down account-chevron" />
                    </summary>
                    <div className="account-dropdown">
                        <span className="account-dropdown-name">{username}</span>
                        <span className="account-dropdown-role">{role}</span>
                        <Link to="/profile">Profile settings</Link>
                        <button onClick={handleLogout} type="button">
                            <i aria-hidden="true" className="iconoir-log-out" />
                            Sign out
                        </button>
                    </div>
                </details>
            </div>
        </header>
    );
}

export default Topbar;
