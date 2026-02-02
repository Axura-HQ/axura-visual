import React from 'react';
import { createRoot } from 'react-dom/client';
import { AxuraGraph } from '@axura/visual';
import { generateGraphData } from './data';
import './index.css';

const data = generateGraphData();

const root = createRoot(document.getElementById('root')!);
root.render(
  <React.StrictMode>
    <AxuraGraph data={data} />
  </React.StrictMode>,
);