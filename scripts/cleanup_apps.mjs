/**
 * Cleanup duplicate Firestore applications.
 * Keeps only the LATEST application per applicant_id + position_id pair.
 * Run: node scripts/cleanup_apps.mjs
 */

import https from 'https';
import fs from 'fs';
import path from 'path';
import os from 'os';

const PROJECT_ID = 'projectc-4fea4';

const configPath = path.join(os.homedir(), '.config', 'configstore', 'firebase-tools.json');
const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
const token = config?.tokens?.access_token;

if (!token) {
    console.error('No access token found. Run: npx firebase-tools login');
    process.exit(1);
}

async function firestoreRequest(method, path, body) {
    return new Promise((resolve, reject) => {
        const bodyStr = body ? JSON.stringify(body) : undefined;
        const options = {
            hostname: 'firestore.googleapis.com',
            path: `/v1/projects/${PROJECT_ID}/databases/(default)/documents${path}`,
            method,
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
                ...(bodyStr ? { 'Content-Length': Buffer.byteLength(bodyStr) } : {})
            }
        };
        const req = https.request(options, (res) => {
            let data = '';
            res.on('data', c => data += c);
            res.on('end', () => {
                try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
                catch { resolve({ status: res.statusCode, body: data }); }
            });
        });
        req.on('error', reject);
        if (bodyStr) req.write(bodyStr);
        req.end();
    });
}

async function listDocuments(collection) {
    const res = await firestoreRequest('GET', `/${collection}?pageSize=300`);
    return res.body.documents || [];
}

async function deleteDocument(docPath) {
    const name = docPath.split('/documents/')[1];
    const res = await firestoreRequest('DELETE', `/${name}`);
    return res.status === 200;
}

function getField(doc, field) {
    const f = doc.fields?.[field];
    return f?.stringValue || f?.integerValue || f?.timestampValue || '';
}

async function main() {
    console.log('Fetching applications from Firestore...');
    const docs = await listDocuments('applications');
    console.log(`Found ${docs.length} application documents.`);

    // Group by applicant_id + position_id
    const groups = {};
    for (const doc of docs) {
        const key = `${getField(doc, 'applicant_id')}::${getField(doc, 'position_id')}`;
        if (!groups[key]) groups[key] = [];
        groups[key].push(doc);
    }

    let deleted = 0;
    for (const [key, group] of Object.entries(groups)) {
        if (group.length <= 1) continue;

        // Sort by applied_at descending — keep the latest
        group.sort((a, b) => {
            const ta = getField(a, 'applied_at');
            const tb = getField(b, 'applied_at');
            return tb.localeCompare(ta);
        });

        const [keep, ...toDelete] = group;
        console.log(`Group "${key}": keeping ${keep.name.split('/').pop()}, deleting ${toDelete.length} duplicates.`);

        for (const doc of toDelete) {
            const ok = await deleteDocument(doc.name);
            if (ok) { deleted++; console.log(`  ✅ Deleted ${doc.name.split('/').pop()}`); }
            else { console.log(`  ❌ Failed to delete ${doc.name.split('/').pop()}`); }
        }
    }

    console.log(`\nDone. Deleted ${deleted} duplicate applications.`);
}

main().catch(err => { console.error(err.message); process.exit(1); });
