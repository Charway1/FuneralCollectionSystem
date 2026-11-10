export const navigationGroups = [
    {
        label: "Workspace",
        items: [
            { label: "Dashboard", path: "/dashboard", icon: "iconoir-home" },
            { label: "Members", path: "/members", icon: "iconoir-group" },
        ],
    },
    {
        label: "Funeral management",
        items: [
            { label: "Funerals", path: "/funerals", icon: "iconoir-calendar" },
            { label: "Announcements", path: "/announcements", icon: "iconoir-megaphone" },
            { label: "Users", path: "/users", icon: "iconoir-user" },
        ],
    },
    {
        label: "Finances",
        items: [
            { label: "Donations", path: "/donations", icon: "iconoir-hand-cash" },
            { label: "Fund collections", path: "/fundcollections", icon: "iconoir-wallet" },
            { label: "Payouts", path: "/payouts", icon: "iconoir-money-square" },
            { label: "Reports", path: "/reports", icon: "iconoir-stats-report" },
        ],
    },
];

export const rolePaths = {
    ADMIN: ["/dashboard", "/profile", "/members", "/users", "/funerals", "/announcements", "/donations", "/fundcollections", "/payouts", "/reports"],
    TREASURER: ["/dashboard", "/profile", "/donations", "/fundcollections", "/payouts"],
    SECRETARY: ["/dashboard", "/profile", "/funerals", "/announcements"],
    MEMBER: ["/dashboard", "/profile", "/donations"],
};

export const pageLabels = {
    "/dashboard": "Overview",
    "/profile": "Profile settings",
    "/members": "Members",
    "/users": "Users",
    "/funerals": "Funerals",
    "/announcements": "Announcements",
    "/donations": "Donations",
    "/fundcollections": "Fund collections",
    "/payouts": "Payouts",
    "/reports": "Reports",
};
