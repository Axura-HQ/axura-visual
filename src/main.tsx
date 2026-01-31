import React from 'react';
import { createRoot } from 'react-dom/client';
import { WorkforceGraph } from './components/WorkforceGraph';
import { generateGraphData } from './utils/mockData';
import './index.css';

const data = generateGraphData();

const root = createRoot(document.getElementById('root')!);
root.render(
  <React.StrictMode>
    <WorkforceGraph data={data} />
  </React.StrictMode>,
);