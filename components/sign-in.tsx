'use client';
import { useState } from 'react';
export default function SignIn({onDone}:{onDone:()=>Promise<void>}) {
  const [signup,setSignup] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  async function submit(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:signup?'signup':'login',email:data.get('email'),password:data.get('password'),name:data.get('name')})});
      const result = await response.json();
      if(!response.ok) throw new Error(result.error);
      await onDone();
    } catch(error) { setError(error instanceof Error ? error.message : 'Please try again.'); }
    finally { setBusy(false); }
  }
  return <div className="signin"><p>{signup?'Make an account to save cars and requests.':'Sign in to see your saved cars and requests.'}</p><form onSubmit={submit}>{signup&&<label>Your name<input name="name" required maxLength={100} autoComplete="name"/></label>}<label>Email<input name="email" type="email" required maxLength={180} autoComplete="email"/></label><label>Password<input name="password" type="password" required minLength={12} maxLength={128} autoComplete={signup?'new-password':'current-password'}/></label><p className="price-note">Use at least 12 letters or signs. Keep your password safe.</p>{error&&<p className="error" role="alert">{error}</p>}<button className="primary full" disabled={busy}>{busy?'Please wait…':signup?'Make account':'Sign in'}</button><button type="button" className="text-link" disabled={busy} onClick={()=>{setSignup(!signup);setError('')}}>{signup?'Have an account? Sign in':'New here? Make an account'}</button></form></div>;
}
