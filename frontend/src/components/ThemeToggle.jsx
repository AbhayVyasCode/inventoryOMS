import { useTheme } from '../context/ThemeContext.jsx';
import { SunIcon, MoonIcon } from './icons.jsx';

/**
 * ThemeToggle — a button that flips between light and dark themes.
 * Shows a sun in dark mode (tap to go light) and a moon in light mode.
 *
 * @param {string} [className] styling hook (defaults to the shared .theme-toggle)
 */
export default function ThemeToggle({ className = 'theme-toggle' }) {
  const { theme, toggle } = useTheme();
  const isDark = theme === 'dark';
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';
  return (
    <button
      type="button"
      className={className}
      onClick={toggle}
      aria-label={label}
      title={label}
    >
      {isDark ? <SunIcon size={18} /> : <MoonIcon size={18} />}
    </button>
  );
}
