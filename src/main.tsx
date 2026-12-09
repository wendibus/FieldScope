import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { KameraPlanerPage } from './KameraPlanerPage';
import './index.css';

createRoot(document.getElementById('root')!).render(<StrictMode><KameraPlanerPage /></StrictMode>);
