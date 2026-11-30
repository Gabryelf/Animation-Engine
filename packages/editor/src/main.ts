// packages/editor/src/main.ts
import { runVerify } from './verify';
import { runEditor } from './editor';

const mode = new URLSearchParams(location.search).get('mode') ?? 'editor';
if (mode === 'verify') runVerify();
else runEditor();
