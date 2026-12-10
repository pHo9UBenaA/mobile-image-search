import { isNonEmptyImage } from './image-file.js';

const form = document.querySelector('#image-search');
const imageInput = document.querySelector('#image');
const imageError = document.querySelector('#image-error');

imageInput.addEventListener('change', () => {
  imageError.textContent = '';
});

form.addEventListener('submit', (event) => {
  if (isNonEmptyImage(imageInput.files[0])) return;

  event.preventDefault();
  imageError.textContent = 'Choose a non-empty image file.';
  imageInput.focus();
});
