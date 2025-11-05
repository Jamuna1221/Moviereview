import React, { useContext, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import './Auth.css';

function useQuery() {
  const { search } = useLocation();
  return React.useMemo(() => new URLSearchParams(search), [search]);
}

const VerifyEmail = () => {
  const query = useQuery();
  const initialEmail = query.get('email') || '';
  const initialUsername = query.get('username') || '';

  const [email, setEmail] = useState(initialEmail);
  const [username, setUsername] = useState(initialUsername);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('Enter the 6-digit code sent to your email.');
  const [loading, setLoading] = useState(false);

  const { verifyOtp, resendOtp } = useContext(AuthContext);
  const navigate = useNavigate();

  const onVerify = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const result = await verifyOtp({ email, username, code });
    setLoading(false);
    if (result.success) {
      navigate('/');
    } else {
      setError(result.error);
    }
  };

  const onResend = async () => {
    setError('');
    setInfo('');
    const result = await resendOtp({ email, username });
    if (result.success) {
      setInfo('A new code has been sent to your email.');
    } else {
      setError(result.error);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-box">
        <h2>Verify your email</h2>
        {info && <div className="info-message">{info}</div>}
        {error && <div className="error-message">{error}</div>}

        <form onSubmit={onVerify} className="auth-form">
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required={!username}
            />
          </div>

          <div className="form-group">
            <label>Username (optional if email provided)</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
            />
          </div>

          <div className="form-group">
            <label>OTP Code</label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="6-digit code"
              maxLength={6}
              required
            />
          </div>

          <button type="submit" className="auth-button" disabled={loading}>
            {loading ? 'Verifying...' : 'Verify'}
          </button>
        </form>

        <button className="link-button" onClick={onResend}>
          Resend code
        </button>
      </div>
    </div>
  );
};

export default VerifyEmail;