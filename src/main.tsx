import React from 'react';
import ReactDOM from 'react-dom/client';
import { WorkforceGraph } from './components/WorkforceGraph';
import { generateGraphData } from './utils/mockData';
import './index.css';

const data = generateGraphData();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <WorkforceGraph data={data} />
  </React.StrictMode>,
);