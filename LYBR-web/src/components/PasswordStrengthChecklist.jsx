import { useTranslation } from 'react-i18next';
import { Check, CircleXmark } from './icons';

const rules = [
  { key: 'minLength', test: (pw) => pw.length >= 8 },
  { key: 'uppercase', test: (pw) => /[A-Z]/.test(pw) },
  { key: 'number', test: (pw) => /\d/.test(pw) },
  { key: 'specialChar', test: (pw) => /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pw) },
];

export function isPasswordValid(password) {
  return rules.every((rule) => rule.test(password));
}

export default function PasswordStrengthChecklist({ password }) {
  const { t } = useTranslation();

  if (!password) return null;

  return (
    <ul className="space-y-1.5 mt-2">
      {rules.map((rule) => {
        const passes = rule.test(password);
        return (
          <li key={rule.key} className="flex items-center gap-2 text-xs">
            <span
              className={`w-4 h-4 flex items-center justify-center rounded-full ${
                passes ? 'bg-green-100 text-green-600' : 'bg-coral/10 text-coral'
              }`}
            >
              {passes ? (
                <Check className="w-2.5 h-2.5" />
              ) : (
                <CircleXmark className="w-2.5 h-2.5" />
              )}
            </span>
            <span className={passes ? 'text-green-600' : 'text-muted'}>
              {t(`auth.passwordRules.${rule.key}`)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
