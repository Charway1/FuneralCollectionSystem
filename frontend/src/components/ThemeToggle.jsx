import { useState } from "react";

function ThemeToggle() {
    const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || "light");
    const nextTheme = theme === "dark" ? "light" : "dark";

    const toggleTheme = () => {
        document.documentElement.dataset.theme = nextTheme;
        try {
            localStorage.setItem("fcs-theme", nextTheme);
        } catch {
            // Keep the theme switch functional if persistent storage is unavailable.
        }
        setTheme(nextTheme);
    };

    return (
        <button
            aria-label={`Switch to ${nextTheme} theme`}
            aria-pressed={theme === "dark"}
            className="theme-toggle"
            onClick={toggleTheme}
            title={`Switch to ${nextTheme} theme`}
            type="button"
        >
            <i aria-hidden="true" className={theme === "dark" ? "iconoir-sun-light" : "iconoir-half-moon"} />
            <span>{theme === "dark" ? "Light" : "Dark"}</span>
        </button>
    );
}

export default ThemeToggle;
