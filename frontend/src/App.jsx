import {
    BrowserRouter,
    Routes,
    Route,
    Navigate
} from "react-router-dom";

import AppLayout from "./components/AppLayout";
import Login from "./assets/pages/Login";
import Dashboard from "./assets/pages/dashboard";
import Members from "./assets/pages/Members";
import Donations from "./assets/pages/Donations";
import WorkflowPage from "./assets/pages/WorkflowPage";
import Users from "./assets/pages/Users";
import Profile from "./assets/pages/Profile";
import PasswordRecovery from "./assets/pages/PasswordRecovery";
import PaymentReturn from "./assets/pages/PaymentReturn";

function Placeholder({ title }) {
    return (
        <section className="page-section">
            <div className="page-heading">
                <div>
                    <p className="eyebrow">Workspace</p>
                    <h1>{title}</h1>
                    <p className="page-description">This page will be implemented next.</p>
                </div>
            </div>
            <div className="card app-card">
                <div className="card-body empty-state">
                    <span aria-hidden="true" className="empty-state-icon">
                        <i className="iconoir-page" />
                    </span>
                    <h2>{title} workspace</h2>
                    <p className="mb-0">This section is ready for a focused implementation.</p>
                </div>
            </div>
        </section>
    );
}


function App() {

    return (

        <BrowserRouter>

            <Routes>

                {/* Login */}
                <Route
                    path="/login"
                    element={<Login />}
                />
                <Route path="/recover-password" element={<PasswordRecovery />} />


                <Route element={<AppLayout />}>
                    <Route path="/profile" element={<Profile />} />
                    <Route path="/payment-return" element={<PaymentReturn />} />
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/members" element={<Members />} />
                    <Route path="/users" element={<Users />} />
                    <Route path="/funerals" element={<WorkflowPage kind="funerals" title="Funerals" eyebrow="Community" description="Record funeral details and keep event information current." />} />
                    <Route path="/announcements" element={<WorkflowPage kind="announcements" title="Announcements" eyebrow="Communication" description="Publish and maintain notices for the community." />} />
                    <Route path="/donations" element={<Donations />} />
                    <Route path="/fundcollections" element={<WorkflowPage kind="funds" title="Fund Collections" eyebrow="Finance" description="Track collection targets and amounts for each funeral." />} />
                    <Route path="/payouts" element={<WorkflowPage kind="payouts" title="Payouts" eyebrow="Finance" description="Record payments made for funeral arrangements." />} />
                    <Route path="/reports" element={<Placeholder title="Reports" />} />
                </Route>


                {/* Default */}
                <Route
                    path="*"
                    element={
                        <Navigate
                            to="/login"
                            replace
                        />
                    }
                />

            </Routes>

        </BrowserRouter>
    );
}

export default App;
