import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { navigationGroups, rolePaths } from "../constants/navigation";

function Sidebar({ collapsed = false, isMobile = false, mobileOpen = false, onNavigate = () => {} }) {
    const location = useLocation();
    const sidebarRef = useRef(null);
    const role = localStorage.getItem("role");
    const visibleGroups = navigationGroups.map((group) => ({
        ...group,
        items: group.items.filter((item) => rolePaths[role]?.includes(item.path)),
    })).filter((group) => group.items.length > 0);

    useEffect(() => {
        if (!isMobile || !mobileOpen) return undefined;
        const sidebar = sidebarRef.current;
        sidebar?.querySelector("a[href]")?.focus();
        const keepFocusInDrawer = (event) => {
            if (event.key !== "Tab") return;
            const focusable = [...sidebar.querySelectorAll("a[href], button:not(:disabled)")];
            if (!focusable.length) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        };
        document.addEventListener("keydown", keepFocusInDrawer);
        return () => document.removeEventListener("keydown", keepFocusInDrawer);
    }, [isMobile, mobileOpen]);

    return (
        <aside
            aria-hidden={isMobile && !mobileOpen}
            aria-label="Main navigation"
            className="startbar app-sidebar"
            id="primary-navigation"
            inert={isMobile && !mobileOpen ? true : undefined}
            aria-modal={isMobile && mobileOpen ? "true" : undefined}
            ref={sidebarRef}
            role={isMobile && mobileOpen ? "dialog" : undefined}
        >
            <div className="brand">
                <Link className="brand-link" onClick={onNavigate} to="/dashboard">
                    <span aria-hidden="true" className="brand-mark">
                        <i className="iconoir-hand-cash" />
                    </span>
                    <span className="brand-copy">
                        <strong>Funeral Collection</strong>
                        <small>Management system</small>
                    </span>
                </Link>
            </div>

            <nav aria-label="Sections" className="startbar-menu">
                <div className="startbar-collapse">
                    {visibleGroups.map((group) => (
                        <div className="navigation-group" key={group.label}>
                            <p className="menu-label">{group.label}</p>
                            <ul className="navbar-nav">
                                {group.items.map((item) => {
                                    const active = location.pathname === item.path;
                                    return (
                                        <li className="nav-item" key={item.path}>
                                            <Link
                                                aria-current={active ? "page" : undefined}
                                                aria-label={collapsed ? item.label : undefined}
                                                className={`nav-link${active ? " active" : ""}`}
                                                onClick={onNavigate}
                                                to={item.path}
                                                title={collapsed ? item.label : undefined}
                                            >
                                                <i aria-hidden="true" className={`${item.icon} menu-icon`} />
                                                <span>{item.label}</span>
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    ))}
                </div>
            </nav>

            <div className="sidebar-note">
                <span className="sidebar-note-mark" />
                <span>Community care, organized.</span>
            </div>
        </aside>
    );
}

export default Sidebar;
