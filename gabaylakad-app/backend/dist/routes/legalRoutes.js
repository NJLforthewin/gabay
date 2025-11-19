"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const router = (0, express_1.Router)();
function readLegalFile(filename) {
    const filePath = path_1.default.join(__dirname, '../../legal', filename);
    try {
        return fs_1.default.readFileSync(filePath, 'utf8');
    }
    catch (err) {
        return '';
    }
}
router.get('/terms', (req, res) => {
    const content = readLegalFile('terms.md');
    res.type('text/markdown').send(content);
});
router.get('/terms-summary', (req, res) => {
    const content = readLegalFile('terms-summary.md');
    res.type('text/markdown').send(content);
});
router.get('/privacy', (req, res) => {
    const content = readLegalFile('privacy.md');
    res.type('text/markdown').send(content);
});
router.get('/privacy-summary', (req, res) => {
    const content = readLegalFile('privacy-summary.md');
    res.type('text/markdown').send(content);
});
exports.default = router;
