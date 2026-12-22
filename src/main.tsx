import { createRoot } from 'react-dom/client';
import '@fontsource-variable/rubik/wght.css';
import '@fontsource/ibm-plex-sans-condensed/latin-400.css';
import '@fontsource/ibm-plex-sans-condensed/latin-600.css';
import '@tensorpass/aiconnect-react/styles.css';
import './ui/style.css';
import { App } from './ui/App.tsx';

createRoot(document.getElementById('root')!).render(<App />);
