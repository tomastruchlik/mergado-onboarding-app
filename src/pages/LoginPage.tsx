import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { githubApi } from '../services/github';
import styles from './LoginPage.module.css';

const LOGO_SRC =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAIAAADYYG7QAAABCGlDQ1BJQ0MgUHJvZmlsZQAAeJxjYGA8wQAELAYMDLl5JUVB7k4KEZFRCuwPGBiBEAwSk4sLGHADoKpv1yBqL+viUYcLcKakFicD6Q9ArFIEtBxopAiQLZIOYWuA2EkQtg2IXV5SUAJkB4DYRSFBzkB2CpCtkY7ETkJiJxcUgdT3ANk2uTmlyQh3M/Ck5oUGA2kOIJZhKGYIYnBncAL5H6IkfxEDg8VXBgbmCQixpJkMDNtbGRgkbiHEVBYwMPC3MDBsO48QQ4RJQWJRIliIBYiZ0tIYGD4tZ2DgjWRgEL7AwMAVDQsIHG5TALvNnSEfCNMZchhSgSKeDHkMyQx6QJYRgwGDIYMZAKbWPz9HbOBQAAAEdklEQVR4nMWXX27iVhjFz3evTbjOqBvoSNVAputomWqgC4A3TJ7Cn26k65juoFKlTmZsV6OuAkYDD6lU5qmGQBTg+uuDDZiEP8ZAwquv7R/nnO/ca7yxXwMgQXjenxAEvKhU8evfbwvVCwBCPh+TlAScl+1vfv8k7kbT0i8XBfsi0Pw8DEKQ1qpiG5cNHo0EgW7/uy8284Xq62dgEhJBYJWrpl0PBj4IAgRBNPInxVbuqXWSkgJ9Xq4ataYe+iCAyAAQco38SamZB+C++ywkBZpPSyMEaW2VbaN2pYc+kQABgIguz3UqNfNPoZOQFARWuWpcXgXDIRFh/jaxXEQgolt/Ujw1k5QUaKtclbWGHgwQo1kFQqTT2J+UmhcF+zQZlxJaq0rVuGwEQ59WaQAYD28gEGjk3xebOTDc3zrHzJOQpBfahDQP/7BYcxuBiMb+pNjK/Vg9nncicsqoNYINNBuAYkw/t47UTwuapVPrH7gBCMuMl1q5Q5mWfdPQAx+babAmQ6tMAiFTHgT3Xao8CUlavyjbslafbdUmWr7jcQRBdOvfl5r5gv393jqJUJukNAmAYkzF5qv9vJs7lZwGOyyLMyHa74BkXSAkaa0qVVGrb5rw9fclAkJsb2nldndmOFOVqmk3eDAgEglp9gHCwrtJsZkrbOmnaGewZa0eDH086uLjAWG5txRb+fU6RU7ZxuUVR/vUfmWRLEOrTBSdVXLAahcIiUBbFduww9yIvbRJC4RYPzVzAEfnJwjS+rxsS7uuh37qr4ZUQDGm4vxMR9BWxTaqdR1OeApxDgJCvAsu5Gz6afxDpnY13WfCjw2EKE88nmbefCfHr/TdlAiH0BwExAAYlklOe+p0WdEfrCd4WYQep/brICAwlElOe+b1YJ1Jxjn3PwKgw5j27KEFDMMyye3M3F6QzQhmBjNMC32H/3kPaYUKpvjtrVDolDLJ6czcLquMZJ6/mxmmwr8OGHj5FvouhU77K7TQpssq1GblKsNU3Hdwk1KnPYAY4BVtHtGsMLm4+TMFU1KgxUy5He1toXnI9B5S7cWUOEMMZQq3M/W6nN1OE2f6Gs5dmCckidRuhRhgQIW5+cIqg900CybDQt/BzTVkNqFKCSxjKIPczszr6uwZBbzP4ETefcTNB0rm3Q6guTZTrxtkMzJNuTBgWvO5y+5k2gbEDGXA7WivizDFqcqOwZh3wW6dNgIxszLJ7QReV2czFBz0dR/1OPcd3sW0HogBZQqvM3NTO7X2oabivsM311u6YA1Q6JTX1k6XLZPSOrWOiBlmdnvGHwIx2DLJawduT6sMBcdBib9g4d31WibxYLEyhNueOb0gmxHHcWo901mYp8dzJ+LLLJPctnZ6gcoQ86l4AIABQ3H/Ax7pZCwWhF3sReeb07HEoAyL+y5A8bOKQOQUee2Z0z2lU+uZwh5fzp0BwDLpY2fq9cL2ezKaOZOpuO8QojOdkZHkdGbeF6gzenKaCCnMEwH49ifjr89Tr8fq7Om1WYUyLP7qEuN/FO+r792GFDwAAAAASUVORK5CYII=';

export function LoginPage() {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();
  const isConfigured = githubApi.isConfigured();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const ok = login(pin);
    if (ok) {
      navigate('/');
    } else {
      setError('Nesprávný PIN, zkuste to znovu.');
      setPin('');
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.logoWrap}>
          <img src={LOGO_SRC} alt="Mergado logo" className={styles.logo} />
        </div>
        <h1 className={styles.heading}>Mergado Onboarding</h1>
        <p className={styles.sub}>Přihlašte se pomocí administrátorského PINu</p>

        <form onSubmit={handleSubmit} className={styles.form}>
          <input
            type="password"
            value={pin}
            onChange={(e) => {
              setPin(e.target.value);
              setError('');
            }}
            placeholder="• • • • •"
            className={styles.pinInput}
            autoFocus
            inputMode="numeric"
            maxLength={16}
          />
          {error && <p className={styles.error}>{error}</p>}
          <button type="submit" className={`btn btn-primary ${styles.submitBtn}`}>
            Přihlásit se
          </button>
        </form>

        {!isConfigured && (
          <div className={styles.setupHint}>
            <p>Aplikace není nakonfigurována.</p>
            <button
              className={`btn btn-secondary`}
              onClick={() => navigate('/setup')}
            >
              Nastavit aplikaci
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
