const fs = require('fs');
const path = require('path');

const filesToFix = [
    'admin-gabaylakad/backend/src/controllers/adminUserController.ts',
    'admin-gabaylakad/backend/src/controllers/adminDeviceController.ts',
    'admin-gabaylakad/backend/src/utils/db.ts'
];

filesToFix.forEach(filePath => {
    const fullPath = path.join(__dirname, filePath);
    if (!fs.existsSync(fullPath)) {
        console.log(`⚠️  Not found: ${fullPath}`);
        return;
    }
    
    let content = fs.readFileSync(fullPath, 'utf8');
    const originalContent = content;
    
    // Replace all query strings with ? to use $N
    content = content.replace(/`([^`]*\?[^`]*)`/g, (match) => {
        let count = 1;
        return match.replace(/\?/g, () => `$${count++}`);
    });
    
    content = content.replace(/'([^']*\?[^']*)',/g, (match) => {
        let count = 1;
        return match.replace(/\?/g, () => `$${count++}`);
    });
    
    // Fix table names
    content = content.replace(/FROM user\b/g, 'FROM "user"');
    content = content.replace(/JOIN user\b/g, 'JOIN "user"');
    content = content.replace(/UPDATE user\b/g, 'UPDATE "user"');
    content = content.replace(/DELETE FROM user\b/g, 'DELETE FROM "user"');
    
    // Fix boolean values
    content = content.replace(/\bis_online = 0\b/g, 'is_online = false');
    content = content.replace(/\bis_online = 1\b/g, 'is_online = true');
    content = content.replace(/\bis_active = 0\b/g, 'is_active = false');
    content = content.replace(/\bis_active = 1\b/g, 'is_active = true');
    
    if (content !== originalContent) {
        fs.writeFileSync(fullPath, content, 'utf8');
        console.log(`✅ Fixed: ${filePath}`);
    } else {
        console.log(`ℹ️  No changes: ${filePath}`);
    }
});

console.log('\n✅ Admin backend queries fixed!');
