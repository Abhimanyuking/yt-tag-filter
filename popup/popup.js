const tagInput = document.getElementById('tagInput');
const addTagBtn = document.getElementById('addTagBtn');
const tagList = document.getElementById('tagList');
const status = document.getElementById('status');

let tags = [];

// Load saved tags
chrome.storage.sync.get(['tags'], (data) => {
  tags = data.tags || [];
  renderTags();
});

function showStatus(msg) {
  status.textContent = msg;
  setTimeout(() => { status.textContent = ''; }, 1500);
}

function saveTags() {
  chrome.storage.sync.set({ tags }, () => {
    showStatus('Saved!');
  });
}

function addTag() {
  const raw = tagInput.value.trim();
  if (!raw) return;

  // Each entry is a full tag phrase (not split by comma)
  const tag = raw.replace(/^#/, '').trim();

  if (!tag) return;

  if (tags.includes(tag)) {
    showStatus('Tag already exists');
    return;
  }

  tags.push(tag);
  tagInput.value = '';
  renderTags();
  saveTags();
}

function removeTag(tag) {
  tags = tags.filter(t => t !== tag);
  renderTags();
  saveTags();
}

function renderTags() {
  tagList.innerHTML = '';
  tags.forEach(tag => {
    const chip = document.createElement('div');
    chip.className = 'tag-chip';
    chip.innerHTML = `
      <span class="tag-name">${tag}</span>
      <button class="tag-remove" data-tag="${tag}">&times;</button>
    `;
    tagList.appendChild(chip);
  });

  tagList.querySelectorAll('.tag-remove').forEach(btn => {
    btn.addEventListener('click', () => removeTag(btn.dataset.tag));
  });
}

addTagBtn.addEventListener('click', addTag);

tagInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addTag();
});
