const API_URL = "http://localhost:8080/api";

const getToken = () => localStorage.getItem("token");

export const apiRequest = async (endpoint, options = {}) => {
    const token = getToken();
    const isPublicAuthRequest = [
        "/auth/login",
        "/auth/recovery/request",
        "/auth/recovery/complete",
    ].includes(endpoint);

    const headers = {
        "Content-Type": "application/json",
        ...options.headers
    };

    if (token && !isPublicAuthRequest) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers
    });

    if (response.status === 401 && !isPublicAuthRequest) {
        localStorage.removeItem("token");
        localStorage.removeItem("username");
        localStorage.removeItem("role");

        window.location.href = "/login";

        throw new Error("Session expired");
    }

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Something went wrong");
    }

   if (response.status === 204) {
    return null;
}

const contentType = response.headers.get("content-type");

if (contentType && contentType.includes("application/json")) {
    return response.json();
}

return response.text();
};


// LOGIN
export const login = async (username, password, requestedRole) => {
    return apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({
            username,
            password,
            requestedRole
        })
    });
};

export const logout = async () => apiRequest("/auth/logout", { method: "POST" });

export const requestPasswordRecovery = async (identifier, channel) => apiRequest("/auth/recovery/request", {
    method: "POST",
    body: JSON.stringify({ identifier, channel }),
});

export const completePasswordRecovery = async (identifier, channel, code, newPassword) => apiRequest("/auth/recovery/complete", {
    method: "POST",
    body: JSON.stringify({ identifier, channel, code, newPassword }),
});

export const getMyProfile = async () => apiRequest("/profile/me");

export const updateMyProfile = async (profile) => apiRequest("/profile/me", {
    method: "PUT",
    body: JSON.stringify(profile),
});

export const deleteMyAccount = async (currentPassword) => apiRequest("/profile/me", {
    method: "DELETE",
    body: JSON.stringify({ currentPassword }),
});

export const requestContactVerification = async (channel) => apiRequest("/auth/verification/request", {
    method: "POST",
    body: JSON.stringify({ channel }),
});

export const verifyContact = async (channel, code) => apiRequest("/auth/verification/confirm", {
    method: "POST",
    body: JSON.stringify({ channel, code }),
});


// MEMBERS
export const getMembers = async () => {
    return apiRequest("/members");
};

export const getFunerals = async () => apiRequest("/funerals");

export const getFinancialFuneralOptions = async () => apiRequest("/funerals/financial-options");

export const getPayouts = async () => apiRequest("/payouts");

export const createMember = async (member) => {
    return apiRequest("/members", {
        method: "POST",
        body: JSON.stringify(member)
    });
};

export const updateMember = async (id, member) => {
    return apiRequest(`/members/${id}`, {
        method: "PUT",
        body: JSON.stringify(member)
    });
};

export const updateMemberStatus = async (id, status) => {
    const query = new URLSearchParams({ status });
    return apiRequest(`/members/${id}/status?${query}`, {
        method: "PATCH"
    });
};

export const deleteMember = async (id) => {
    return apiRequest(`/members/${id}`, {
        method: "DELETE"
    });
};


// CONTRIBUTIONS
export const getContributions = async () => {
    return apiRequest("/contributions");
};

export const createContribution = async (contribution) => {
    return apiRequest("/contributions", {
        method: "POST",
        body: JSON.stringify(contribution)
    });
};

export const updateContribution = async (id, contribution) => {
    return apiRequest(`/contributions/${id}`, {
        method: "PUT",
        body: JSON.stringify(contribution)
    });
};

export const deleteContribution = async (id) => {
    return apiRequest(`/contributions/${id}`, {
        method: "DELETE"
    });
};

export const getPaymentMethods = async (currency = "GHS") => {
    const query = new URLSearchParams({ currency });
    return apiRequest(`/payments/methods?${query}`);
};

export const initiatePaymentAttempt = async (contributionId, payment, idempotencyKey) => apiRequest(
    `/contributions/${contributionId}/payment-attempts`,
    {
        method: "POST",
        headers: { "Idempotency-Key": idempotencyKey },
        body: JSON.stringify(payment),
    },
);

export const getPaymentAttempt = async (attemptId) => apiRequest(`/payments/attempts/${attemptId}`);

export const refreshPaymentAttempt = async (attemptId) => apiRequest(`/payments/attempts/${attemptId}/refresh`, {
    method: "POST",
});

// USERS
export const getUsers = async () => apiRequest("/users");

export const createUser = async (user) => apiRequest("/users", {
    method: "POST",
    body: JSON.stringify(user)
});

export const updateUser = async (id, user) => apiRequest(`/users/${id}`, {
    method: "PUT",
    body: JSON.stringify(user)
});

export const setUserEnabled = async (id, enabled) => apiRequest(`/users/${id}/status?${new URLSearchParams({ enabled: String(enabled) })}`, {
    method: "PATCH"
});
