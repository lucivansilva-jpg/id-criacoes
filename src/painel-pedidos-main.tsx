import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { OwnerReconciliationPanel } from './components/OwnerReconciliationPanel';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <OwnerReconciliationPanel />
  </StrictMode>
);
