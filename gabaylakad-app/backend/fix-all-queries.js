const fs = require('fs');
const path = require('path');

const filesToFix = [
    'src/controllers/dashboardController.ts',
    'src/controllers/locationController.ts',
    'src/controllers/mainController.ts',
    'src/controllers/deviceController.ts',
    'src/controllers/powerController.ts',
    'src/controllers/activityController.ts',
    'src/routes/deviceRoutes.ts',
    '../admin-gabaylakad/backend/src/controllers/adminUserController.ts',
    '../admin-gabaylakad/backend/src/controllers/adminDeviceController.ts',
    '../admin-gabaylakad/backend/src/utils/db.ts'
];

filesToFix.forEach(filePath => {
    const fullPath = path.join(__dirname, filePath);
    if (!fs.existsSync(fullPath)) {
        console.log(`⚠️  Not found: ${filePath}`);
        return;
    }
    
    let content = fs.readFileSync(fullPath, 'utf8');
    const originalContent = content;
    
    // Replace all query strings with ? to use $N
    // Handle backtick strings
    content = content.replace(/`([^`]*\?[^`]*)`/g, (match) => {
        let count = 1;
        return match.replace(/\?/g, () => `$${count++}`);
    });
    
    // Handle single quote strings
    content = content.replace(/'([^']*\?[^']*)',/g, (match) => {
        let count = 1;
        const replaced = match.replace(/\?/g, () => `$${count++}`);
        return replaced;
    });
    
    // Handle double quote strings (less common but possible)
    content = content.replace(/"([^"]*\?[^"]*)"/g, (match) => {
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
    content = content.replace(/\bis_verified = 1\b/g, 'is_verified = true');
    content = content.replace(/\bis_verified = 0\b/g, 'is_verified = false');
    
    // Fix DATE_SUB to PostgreSQL
    content = content.replace(/DATE_SUB\(NOW\(\), INTERVAL (\d+) SECOND\)/g, "(NOW() - INTERVAL '$1 seconds')");
    content = content.replace(/DATE_SUB\(NOW\(\), INTERVAL (\d+) HOUR\)/g, "(NOW() - INTERVAL '$1 hours')");
    content = content.replace(/DATE_SUB\(NOW\(\), INTERVAL (\d+) DAY\)/g, "(NOW() - INTERVAL '$1 days')");
    
    if (content !== originalContent) {
        fs.writeFileSync(fullPath, content, 'utf8');
        console.log(`✅ Fixed: ${filePath}`);
    } else {
        console.log(`ℹ️  No changes: ${filePath}`);
    }
});

console.log('\n✅ All remaining MySQL queries fixed!');
