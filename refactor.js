const fs = require('fs');
const path = require('path');

function processDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDir(fullPath);
    } else if (fullPath.endsWith('.ts') && !fullPath.includes('lib\\prisma.ts')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      
      if (content.includes('new PrismaClient()')) {
        const dirPath = path.dirname(fullPath);
        let relPath = path.relative(dirPath, path.join(__dirname, 'src/server/lib/prisma')).replace(/\\/g, '/');
        if (!relPath.startsWith('.')) relPath = './' + relPath;

        content = content.replace(/const\s+prisma\s*=\s*new\s+PrismaClient\(\);?/g, '');
        content = `import { prisma } from '${relPath}';\n` + content;
        
        fs.writeFileSync(fullPath, content);
        console.log('Updated', fullPath);
      }
    }
  }
}

processDir(path.join(__dirname, 'src/server'));
