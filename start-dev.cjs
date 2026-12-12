const { spawn } = require('child_process');
const path = require('path');

const nodeExe = 'C:\\Users\\fedor\\.dsh\\dsh-runtimes\\dsh-primary-runtime\\dependencies\\node\\bin\\node.exe';
const viteBin = path.join(process.cwd(), 'node_modules', 'vite', 'bin', 'vite.js');

console.log('Starting dev server...');
const child = spawn(nodeExe, [viteBin], {
  cwd: process.cwd(),
  stdio: 'inherit',
  shell: false
});

child.on('close', (code) => {
  console.log(`Dev server exited with code ${code}`);
});
