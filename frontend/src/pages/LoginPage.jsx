/** Login and registration page (FR1). */
import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { loginUser, registerUser } from '../api/usersService.js';
import LoginForm from '../components/forms/LoginForm.jsx';
import UserForm from '../components/forms/UserForm.jsx';
import Notification from '../components/ui/Notification.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState('login'); // 'login' or 'register'
  const [notice, setNotice] = useState(null);

  // Page the user tried to open before being redirected to the login.
  const destination = location.state?.from?.pathname ?? '/dashboard';

  if (user) {
    return <Navigate to={destination} replace />;
  }

  const handleLogin = async (credentials) => {
    try {
      const authenticatedUser = await loginUser(credentials);
      login(authenticatedUser);
      navigate(destination, { replace: true });
      return true;
    } catch (error) {
      setNotice({ type: 'error', message: error.message });
      return false;
    }
  };

  const handleRegister = async (data) => {
    try {
      await registerUser(data);
      setMode('login');
      setNotice({ type: 'success', message: 'Account created. You can log in now.' });
      return true;
    } catch (error) {
      setNotice({ type: 'error', message: error.message });
      return false;
    }
  };

  return (
    <div className="login-body">
      <div className="login-container">
        <div className="text-center mb-4">
          <h2><i className="fa-solid fa-store" /> Virtual Store</h2>
          <p className="text-muted mb-0">
            {mode === 'login' ? 'Sign in to access your dashboard' : 'Create a new account'}
          </p>
        </div>

        <Notification notice={notice} onClose={() => setNotice(null)} />

        {mode === 'login' ? (
          <LoginForm onSubmit={handleLogin} />
        ) : (
          <UserForm mode="create" onSubmit={handleRegister} />
        )}

        <div className="text-center mt-3">
          <button
            type="button"
            className="btn btn-link"
            onClick={() => {
              setNotice(null);
              setMode(mode === 'login' ? 'register' : 'login');
            }}
          >
            {mode === 'login' ? 'Create an account' : 'I already have an account'}
          </button>
          <div><Link to="/">Back to Home</Link></div>
        </div>
      </div>
    </div>
  );
}
