import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { login } from "../services/api";
import { Link } from "react-router-dom";

function Login() {

    const navigate = useNavigate();

    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [requestedRole, setRequestedRole] = useState("");
    const [error, setError] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const handleLogin = async (event) => {

    event.preventDefault();

    setError("");
    setSubmitting(true);

    try {

        const data = await login(
            username,
            password,
            requestedRole
        );

        localStorage.setItem(
            "token",
            data.token
        );

        localStorage.setItem(
            "username",
            data.username
        );

        localStorage.setItem(
            "role",
            data.role
        );

        navigate("/dashboard");

    } catch (error) {

        console.error(
            "LOGIN ERROR:",
            error
        );

        setError(
            error.message ||
            "Invalid username or password"
        );
    } finally {
        setSubmitting(false);
    }
};
    return (
        <div className="auth-page">

            <div className="container-fluid">

                <div className="row vh-100">

                    {/* Left side */}
                    <div className="col-lg-6 d-none d-lg-flex align-items-center justify-content-center bg-light">

                        <div className="text-center px-5">

                            <h1 className="fw-bold mb-3">
                                Funeral Collection System
                            </h1>

                            <p className="text-muted fs-16">
                                A simple and secure platform for managing
                                members, funerals, donations and collections.
                            </p>

                        </div>

                    </div>


                    {/* Login side */}
                    <div className="col-lg-6 d-flex align-items-center justify-content-center">

                        <div className="w-100 px-4" style={{ maxWidth: "450px" }}>

                            {/* Logo / Brand */}
                            <div className="text-center mb-4">

                                <h3 className="fw-bold">
                                    Funeral Collection System
                                </h3>

                                <p className="text-muted">
                                    Sign in to continue to your dashboard
                                </p>

                            </div>


                            {/* Login Card */}
                            <div className="card">

                                        <div className="card-body p-4">

                                    <h4 className="fw-bold mb-4">
                                        Welcome
                                    </h4>


                                    {/* Error */}
                                    {error && (

                                        <div aria-live="polite" className="alert alert-danger theme-alert" role="alert">

                                            {error}

                                        </div>

                                    )}


                                    <form onSubmit={handleLogin}>

                                        {/* Username */}
                                        <div className="mb-3">

                                            <label className="form-label" htmlFor="loginUsername">
                                                Username
                                            </label>

                                            <input
                                                type="text"
                                                id="loginUsername"
                                                autoComplete="username"
                                                className="form-control"
                                                placeholder="Enter username"
                                                value={username}
                                                onChange={(event) =>
                                                    setUsername(event.target.value)
                                                }
                                                required
                                            />

                                        </div>

                                        {/* Password */}
                                        <div className="mb-3">

                                            <label className="form-label" htmlFor="loginPassword">
                                                Password
                                            </label>

                                            <div className="password-field">
                                                <input
                                                    type={showPassword ? "text" : "password"}
                                                    id="loginPassword"
                                                    autoComplete="current-password"
                                                    className="form-control"
                                                    placeholder="Enter password"
                                                    value={password}
                                                    onChange={(event) => setPassword(event.target.value)}
                                                    required
                                                />
                                                <button
                                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                                    aria-pressed={showPassword}
                                                    className="password-visibility-toggle"
                                                    onClick={() => setShowPassword((visible) => !visible)}
                                                    type="button"
                                                >
                                                    <i aria-hidden="true" className={showPassword ? "iconoir-eye-closed" : "iconoir-eye"} />
                                                </button>
                                            </div>

                                        </div>

                                        {/* Account role confirmation */}
                                        <div className="mb-3">
                                            <label className="form-label" htmlFor="loginRole">
                                                Sign in as
                                            </label>
                                            <select
                                                id="loginRole"
                                                className="form-select"
                                                value={requestedRole}
                                                onChange={(event) => setRequestedRole(event.target.value)}
                                                required
                                            >
                                                <option value="">Choose your account role</option>
                                                <option value="ADMIN">Administrator</option>
                                                <option value="TREASURER">Treasurer</option>
                                                <option value="SECRETARY">Secretary</option>
                                                <option value="MEMBER">Member</option>
                                            </select>
                                            <div className="form-text">
                                                Choose the role assigned to your account.
                                            </div>
                                        </div>


                                        {/* Login button */}
                                        <button
                                            type="submit"
                                            className="btn btn-primary w-100"
                                            disabled={submitting}
                                        >
                                            {submitting ? "Signing in…" : "Sign in"}
                                        </button>

                                        <p className="text-center mt-3 mb-0">
                                            <Link to="/recover-password">Forgot your password?</Link>
                                        </p>

                                    </form>

                                </div>

                            </div>


                            {/* Footer */}
                            <div className="text-center mt-4">

                                <p className="text-muted mb-0">
                                    © {new Date().getFullYear()}
                                    {" "}
                                    Funeral Collection System
                                </p>

                            </div>

                        </div>

                    </div>

                </div>

            </div>

        </div>
    );
}

export default Login;
