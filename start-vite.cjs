const { spawn } = require('child_process');
const path = require('path');

const nodeExe = 'C:\\Users\\fedor\\.dsh\\dsh-runtimes\\dsh-primary-runtime\\dependencies\\node\\bin\\node.exe';
const viteBin = path.join(process.cwd(), 'node_modules', 'vite', 'bin', 'vite.js');

console.log('Starting vite dev server on port 5173...');

const child = spawn(nodeExe, [viteBin, '--host', '127.0.0.1', '--port', '5173'], {
  cwd: process.cwd(),
  stdio: 'inherit',
  shell: false
});

child.on('error', (err) => {
  console.error('Spawn error:', err.message);
});

child.on('close', (code) => {
  console.log(`Exited with ${code}`);
});
