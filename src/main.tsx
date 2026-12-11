import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { KameraPlanerPage } from './KameraPlanerPage';
import './index.css';
import { LandingPage } from './LandingPage';

createRoot(document.getElementById('root')!).render(<StrictMode>{__FIELDSCOPE_HOSTED__&&!window.location.pathname.endsWith('/planner.html')?<LandingPage/>:<KameraPlanerPage/>}</StrictMode>);
