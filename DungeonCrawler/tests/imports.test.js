import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

function walk(dir) {
    const out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) out.push(...walk(full));
        else if (entry.name.endsWith('.js')) out.push(full);
    }
    return out;
}

describe('architecture boundary', () => {
    it('js/core never references DOM globals or render/ui/app modules', () => {
        const coreDir = path.resolve(import.meta.dirname, '../js/core');
        const files = walk(coreDir);
        expect(files.length).toBeGreaterThan(10);

        for (const file of files) {
            const src = fs.readFileSync(file, 'utf8');
            expect(src, `${file} must not touch document`).not.toMatch(/\bdocument\b/);
            expect(src, `${file} must not touch window`).not.toMatch(/\bwindow\b/);
            expect(src, `${file} must not import render/ui/app`).not.toMatch(/\/(render|ui|app|input)\//);
        }
    });
});
