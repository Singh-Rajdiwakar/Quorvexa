import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { Github, Linkedin } from 'lucide-react';
import { loginApi, signupApi } from '../api/chatApi';

function Login() {
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', username: '', email: '', password: '' });
  const [error, setError] = useState('');

  const authMutation = useMutation({
    mutationFn: (payload) => (mode === 'login' ? loginApi(payload) : signupApi(payload)),
    onSuccess: (data) => {
      localStorage.setItem('quorvexa_access_token', data.accessToken);
      navigate('/chats');
    },
    onError: (err) => {
      if (!err?.response) {
        setError('Server unreachable. Ensure backend is running on http://localhost:5000');
        return;
      }
      setError(err?.response?.data?.message || `${mode === 'login' ? 'Login' : 'Signup'} failed`);
    }
  });

  return (
    <div className="relative grid min-h-screen place-items-center px-4 pb-24">
      <div className="w-full max-w-sm">
        <form
          className="glass w-full rounded-2xl border border-slate-700 p-6"
          onSubmit={(e) => {
            e.preventDefault();
            setError('');
            const payload = mode === 'login'
              ? { email: form.email, password: form.password }
              : { name: form.name, username: form.username, email: form.email, password: form.password };
            authMutation.mutate(payload);
          }}
        >
          <h1 className="mb-4 text-xl font-semibold text-slate-100">Quorvexa {mode === 'login' ? 'Login' : 'Signup'}</h1>

          {mode === 'signup' && (
            <>
              <label className="mb-3 block text-sm text-slate-300">
                Name
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
                  className="focus-ring mt-1 w-full rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm"
                />
              </label>
              <label className="mb-3 block text-sm text-slate-300">
                Username
                <input
                  type="text"
                  required
                  value={form.username}
                  onChange={(e) => setForm((s) => ({ ...s, username: e.target.value }))}
                  className="focus-ring mt-1 w-full rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm"
                />
              </label>
            </>
          )}

          <label className="mb-3 block text-sm text-slate-300">
            Email
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))}
              className="focus-ring mt-1 w-full rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm"
            />
          </label>

          <label className="mb-3 block text-sm text-slate-300">
            Password
            <input
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm((s) => ({ ...s, password: e.target.value }))}
              className="focus-ring mt-1 w-full rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm"
            />
          </label>

          {error && <p className="mb-3 text-sm text-red-300">{error}</p>}

          <button
            type="submit"
            disabled={authMutation.isPending}
            className="focus-ring mb-3 w-full rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-60"
          >
            {authMutation.isPending ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>

          <button
            type="button"
            onClick={() => setMode((m) => (m === 'login' ? 'signup' : 'login'))}
            className="focus-ring w-full rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-800"
          >
            {mode === 'login' ? 'Need an account? Signup' : 'Already have an account? Login'}
          </button>
        </form>

      </div>
      <footer className="fixed bottom-2 left-1/2 z-[9999] w-[96%] max-w-xl -translate-x-1/2 rounded-lg border border-slate-500/30 bg-slate-950/60 px-3 py-1.5 text-center text-[10px] leading-4 text-slate-200 backdrop-blur-sm">
        <div>Copyright (c) 2026 Singh Rajdiwakar</div>
        <div>This project cannot be copied, redistributed or used commercially without permission.</div>
        <div className="mt-1 flex items-center justify-center gap-2">
          <a
            href="https://github.com/Singh-Rajdiwakar"
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-slate-500/40 bg-slate-900/60 p-1 text-slate-100 hover:bg-slate-800"
            aria-label="GitHub profile"
            title="GitHub"
          >
            <Github size={12} />
          </a>
          <a
            href="https://www.linkedin.com/in/rajdiwakar-singh-b46a762b4/"
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-slate-500/40 bg-slate-900/60 p-1 text-slate-100 hover:bg-slate-800"
            aria-label="LinkedIn profile"
            title="LinkedIn"
          >
            <Linkedin size={12} />
          </a>
        </div>
      </footer>
    </div>
  );
}

export default Login;
