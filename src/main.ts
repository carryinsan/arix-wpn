import './ui/styles.css';
import { ArsenalWorkbenchApp } from './ui/app';

const root = document.getElementById('app');
if (root) {
  new ArsenalWorkbenchApp(root);
}
