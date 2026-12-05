import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { PROJECTS } from './projects.ts';

const EXPECTED_URLS = [
  'https://velora-horizon-tanishq.tanishqoptif.chatgpt.site',
  'https://mulesend-messenger.tanishqoptif.chatgpt.site/',
  'https://predicttrade.ai.studio',
  'https://iisinstitute1.lovable.app',
  'https://iisconnect.lovable.app',
  'https://ssm1.lovable.app',
  'https://coreteam.ai.studio/',
  'https://nexorastudios.ai.studio',
];

test('PROJECTS lists all 8 requested live websites with local preview captures', () => {
  const showcase = PROJECTS.filter((p) => !p.slot);
  assert.equal(showcase.length, EXPECTED_URLS.length);
  assert.deepEqual(
    showcase.map((p) => p.href),
    EXPECTED_URLS
  );

  for (const project of showcase) {
    assert.ok(project.title.trim().length > 0);
    assert.ok(project.tag.trim().length > 0);
    assert.ok(project.img && project.img.startsWith('/assets/projects/'));
    const diskPath = path.join(process.cwd(), 'public', project.img);
    assert.equal(fs.existsSync(diskPath), true, `Missing asset: ${diskPath}`);
  }
});
