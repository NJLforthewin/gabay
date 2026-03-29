const fs = require('fs');
const path = require('path');

const files = [
    'src/controllers/dashboardController.ts',
    'src/controllers/locationController.ts',
    'src/controllers/mainController.ts',
    'src/controllers/deviceController.ts',
    'src/controllers/powerController.ts',
    'src/controllers/activityController.ts',
    'src/routes/deviceRoutes.ts'
];

files.forEach(filePath => {
    const fullPath = path.join(__dirname, filePath);
    if (!fs.existsSync(fullPath)) {
        console.log(`⚠️  Not found: ${filePath}`);
        return;
    }
    
    let content = fs.readFileSync(fullPath, 'utf8');
    const original = content;
    
    // CAREFULLY replace ? in SQL queries only
    // Pattern: 'SELECT...?' or `SELECT...?` where ? is followed by backtick or quote
    
    // For single quotes
    content = content.replace(/'(SELECT[^']*?)\?([^']*?)'/g, (match, before, after) => {
        if (before.includes('$')) return match; // Already converted
        const nextParamNum = (before.match(/\$/g) || []).length + 1;
        return `'${before}$${nextParamNum}${after}'`;
    });
    
    // For backticks  
    content = content.replace(/`(SELECT[^`]*?)\?([^`]*?)`/g, (match, before, after) => {
        if (before.includes('$')) return match; // Already converted
        const nextParamNum = (before.match(/\$/g) || []).length + 1;
        return `\`${before}$${nextParamNum}${after}\``;
    });
    
    // Same for UPDATE
    content = content.replace(/'(UPDATE[^']*?)\?([^']*?)'/g, (match, before, after) => {
        if (before.includes('$')) return match;
        const nextParamNum = (before.match(/\$/g) || []).length + 1;
        return `'${before}$${nextParamNum}${after}'`;
    });
    
    content = content.replace(/`(UPDATE[^`]*?)\?([^`]*?)`/g, (match, before, after) => {
        if (before.includes('$')) return match;
        const nextParamNum = (before.match(/\$/g) || []).length + 1;
        return `\`${before}$${nextParamNum}${after}\``;
    });
    
    // Same for INSERT
    content = content.replace(/'(INSERT[^']*?)\?([^']*?)'/g, (match, before, after) => {
        if (before.includes('$')) return match;
        const nextParamNum = (before.match(/\$/g) || []).length + 1;
        return `'${before}$${nextParamNum}${after}'`;
    });
    
    content = content.replace(/`(INSERT[^`]*?)\?([^`]*?)`/g, (match, before, after) => {
        if (before.includes('$')) return match;
        const nextParamNum = (before.match(/\$/g) || []).length + 1;
        return `\`${before}$${nextParamNum}${after}\``;
    });
    
    // Same for DELETE
    content = content.replace(/'(DELETE[^']*?)\?([^']*?)'/g, (match, before, after) => {
        if (before.includes('$')) return match;
        const nextParamNum = (before.match(/\$/g) || []).length + 1;
        return `'${before}$${nextParamNum}${after}'`;
    });
    
    content = content.replace(/`(DELETE[^`]*?)\?([^`]*?)`/g, (match, before, after) => {
        if (before.includes('$')) return match;
        const nextParamNum = (before.match(/\$/g) || []).length + 1;
        return `\`${before}$${nextParamNum}${after}\``;
    });
    
    // Fix reserved words
    content = content.replace(/FROM user\b/g, 'FROM "user"');
    content = content.replace(/JOIN user\b/g, 'JOIN "user"');
    content = content.replace(/UPDATE user\b/g, 'UPDATE "user"');
    content = content.replace(/DELETE FROM user\b/g, 'DELETE FROM "user"');
    
    // Fix DATE_SUB
    content = content.replace(/DATE_SUB\(NOW\(\), INTERVAL (\d+) SECOND\)/g, "(NOW() - INTERVAL '$1 seconds')");
    
    if (content !== original) {
        fs.writeFileSync(fullPath, content, 'utf8');
        console.log(`✅ Fixed: ${filePath}`);
    } else {
        console.log(`ℹ️  No changes: ${filePath}`);
    }
});

console.log('\n✅ All queries fixed!');
