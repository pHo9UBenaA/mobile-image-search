import { once } from 'node:events';
import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { expect, test } from '@playwright/test';

const lensUpload = 'https://lens.google.com/upload';

const samplePhoto = {
  name: 'photo.png',
  mimeType: 'image/png',
  buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a7ioAAAAASUVORK5CYII=', 'base64'),
};

test.beforeEach(async ({ context }) => {
  await context.route(lensUpload, (route) => route.abort());
});

test('keeps the dark theme even when the device prefers light mode', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');

  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
});

// WebKit's request interception does not expose the uploaded file bytes.
const testWithUploadReceiver = test.extend({
  uploadReceiver: async ({}, use) => {
    const uploads = [];
    const server = createServer(async (request, response) => {
      if (request.url !== '/upload') {
        response.end('Lens results');
        return;
      }

      const body = await new Response(Readable.toWeb(request)).arrayBuffer();
      uploads.push({ method: request.method, headers: request.headers, body });
      response.writeHead(302, { location: '/results' }).end();
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    try {
      await use({ origin: `http://127.0.0.1:${server.address().port}`, uploads });
    } finally {
      server.closeAllConnections();
      server.close();
    }
  },
});

testWithUploadReceiver('sends one image after the search button is pressed and follows the results redirect', async ({ page, uploadReceiver }) => {
  const { origin, uploads } = uploadReceiver;
  await page.goto('/');
  const form = page.locator('form');
  await expect(form).toHaveAttribute('action', lensUpload);
  await form.evaluate((element, uploadUrl) => { element.action = uploadUrl; }, `${origin}/upload`);

  const fileInput = page.getByLabel('Choose an image');
  await expect(fileInput).not.toHaveAttribute('multiple');
  await fileInput.setInputFiles(samplePhoto);
  expect(uploads).toHaveLength(0);
  await page.getByRole('button', { name: 'Search with Google Lens' }).click();

  await expect(page).toHaveURL(`${origin}/results`);
  expect(uploads).toHaveLength(1);
  const [upload] = uploads;
  const contentType = upload.headers['content-type'];
  expect(upload.method).toBe('POST');
  expect(upload.headers.origin).toBe('null');
  expect(contentType).toMatch(/^multipart\/form-data; boundary=/);
  const fields = await new Response(upload.body, { headers: { 'content-type': contentType } }).formData();
  expect([...fields.keys()]).toEqual(['encoded_image']);
  const sentPhoto = fields.get('encoded_image');
  expect(sentPhoto.name).toBe(samplePhoto.name);
  expect(Buffer.from(await sentPhoto.arrayBuffer())).toEqual(samplePhoto.buffer);
});

test('requires a file and lets the user recover from an invalid selection', async ({ page }) => {
  await page.goto('/');
  const fileInput = page.getByLabel('Choose an image');
  const searchButton = page.getByRole('button', { name: 'Search with Google Lens' });

  await searchButton.click();
  expect(await fileInput.evaluate((input) => input.validity.valueMissing)).toBe(true);
  await expect(page).toHaveURL('/');

  await fileInput.setInputFiles({ name: 'fake.png', mimeType: 'text/plain', buffer: Buffer.from('not an image') });
  await searchButton.click();
  await expect(page.getByRole('alert')).toHaveText('Choose a non-empty image file.');
  await expect(page).toHaveURL('/');

  await fileInput.setInputFiles(samplePhoto);
  await expect(page.getByRole('alert')).toBeEmpty();
});
