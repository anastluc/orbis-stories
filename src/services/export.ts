import type { Story } from '@/types';
import { storageService } from './storage';

/**
 * Generate a standalone HTML file for a story
 */
export function generateStoryHTML(story: Story): string {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(story.title)}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      background: #000;
      overflow: hidden;
    }

    #player {
      width: 100vw;
      height: 100vh;
      display: flex;
      align-items: center;
      justify-center;
      position: relative;
    }

    #slide-container {
      background: white;
      width: 1920px;
      height: 1080px;
      max-width: 100%;
      max-height: 100%;
      position: relative;
      transform: scale(0.9);
    }

    .slide {
      display: none;
      width: 100%;
      height: 100%;
      position: relative;
    }

    .slide.active {
      display: block;
    }

    .element {
      position: absolute;
    }

    .progress-bars {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      display: flex;
      gap: 4px;
      padding: 8px;
      z-index: 100;
    }

    .progress-bar {
      flex: 1;
      height: 4px;
      background: rgba(255, 255, 255, 0.3);
      border-radius: 2px;
      overflow: hidden;
    }

    .progress-fill {
      height: 100%;
      background: white;
      width: 0%;
      transition: width 100ms linear;
    }

    .nav-button {
      position: absolute;
      top: 50%;
      transform: translateY(-50%);
      background: rgba(255, 255, 255, 0.2);
      border: none;
      color: white;
      font-size: 3rem;
      padding: 1rem 2rem;
      cursor: pointer;
      border-radius: 8px;
      z-index: 50;
    }

    .nav-button:hover {
      background: rgba(255, 255, 255, 0.3);
    }

    .nav-button:disabled {
      opacity: 0.3;
      cursor: not-allowed;
    }

    .nav-button.prev {
      left: 20px;
    }

    .nav-button.next {
      right: 20px;
    }

    .controls {
      position: absolute;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      display: flex;
      align-items: center;
      gap: 16px;
      z-index: 50;
    }

    .pause-button {
      background: rgba(255, 255, 255, 0.2);
      border: none;
      color: white;
      padding: 8px 16px;
      border-radius: 8px;
      cursor: pointer;
      backdrop-filter: blur(10px);
    }

    .pause-button:hover {
      background: rgba(255, 255, 255, 0.3);
    }

    .slide-counter {
      color: white;
      font-size: 14px;
    }
  </style>
</head>
<body>
  <div id="player">
    <div class="progress-bars">
      ${story.slides.map((_, i) => `<div class="progress-bar" data-slide="${i}"><div class="progress-fill"></div></div>`).join('')}
    </div>

    <div id="slide-container">
      ${story.slides.map((slide, slideIndex) => `
        <div class="slide" data-slide="${slideIndex}" data-duration="${slide.durationMs}">
          ${slide.elements.map((element) => {
            let content = '';

            if (element.type === 'text') {
              const style = element.style || {};
              content = `<div style="
                font-size: ${style.fontSize || 16}px;
                font-weight: ${style.fontWeight || 'normal'};
                color: ${style.color || '#000000'};
                background-color: ${style.backgroundColor || 'transparent'};
                padding: 8px;
              ">${escapeHtml(element.content || '')}</div>`;
            } else if (element.type === 'image' && element.content) {
              content = `<img src="${escapeHtml(element.content)}" style="width: 100%; height: 100%; object-fit: cover;" />`;
            } else if (element.type === 'resource') {
              content = `<div style="width: 100%; height: 100%; background: #f3f4f6; border: 1px solid #d1d5db; display: flex; align-items: center; justify-content: center;">
                <span style="color: #6b7280; font-size: 14px;">Resource: ${escapeHtml(element.resourceId || '')}</span>
              </div>`;
            }

            return `<div class="element" style="
              left: ${element.position.x}px;
              top: ${element.position.y}px;
              ${element.size ? `width: ${element.size.width}px; height: ${element.size.height}px;` : ''}
            ">${content}</div>`;
          }).join('')}

          ${slide.elements.length === 0 ? '<div style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: #9ca3af;"><p>Empty Slide</p></div>' : ''}
        </div>
      `).join('')}
    </div>

    <button class="nav-button prev" onclick="previousSlide()">‹</button>
    <button class="nav-button next" onclick="nextSlide()">›</button>

    <div class="controls">
      <button class="pause-button" onclick="togglePause()">
        <span id="pause-icon">⏸</span>
      </button>
      <div class="slide-counter">
        <span id="current-slide">1</span> / <span id="total-slides">${story.slides.length}</span>
      </div>
    </div>
  </div>

  <script>
    let currentSlide = 0;
    let isPaused = false;
    let startTime = null;
    let animationFrameId = null;

    const slides = ${JSON.stringify(story.slides.map(s => ({ durationMs: s.durationMs })))};

    function showSlide(index) {
      document.querySelectorAll('.slide').forEach((slide, i) => {
        slide.classList.toggle('active', i === index);
      });

      updateProgressBars();
      updateCounter();
      updateNavigationButtons();

      currentSlide = index;
      startTime = Date.now();

      if (!isPaused) {
        startSlideTimer();
      }
    }

    function updateProgressBars() {
      document.querySelectorAll('.progress-bar').forEach((bar, i) => {
        const fill = bar.querySelector('.progress-fill');
        if (i < currentSlide) {
          fill.style.width = '100%';
        } else if (i === currentSlide) {
          fill.style.width = '0%';
        } else {
          fill.style.width = '0%';
        }
      });
    }

    function updateCounter() {
      document.getElementById('current-slide').textContent = currentSlide + 1;
    }

    function updateNavigationButtons() {
      document.querySelector('.nav-button.prev').disabled = currentSlide === 0;
      document.querySelector('.nav-button.next').disabled = currentSlide === slides.length - 1;
    }

    function startSlideTimer() {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }

      const duration = slides[currentSlide].durationMs;
      const progressBar = document.querySelector(\`.progress-bar[data-slide="\${currentSlide}"] .progress-fill\`);

      function updateProgress() {
        if (isPaused) return;

        const elapsed = Date.now() - startTime;
        const progress = Math.min((elapsed / duration) * 100, 100);

        if (progressBar) {
          progressBar.style.width = progress + '%';
        }

        if (progress >= 100) {
          if (currentSlide < slides.length - 1) {
            showSlide(currentSlide + 1);
          }
        } else {
          animationFrameId = requestAnimationFrame(updateProgress);
        }
      }

      animationFrameId = requestAnimationFrame(updateProgress);
    }

    function nextSlide() {
      if (currentSlide < slides.length - 1) {
        showSlide(currentSlide + 1);
      }
    }

    function previousSlide() {
      if (currentSlide > 0) {
        showSlide(currentSlide - 1);
      }
    }

    function togglePause() {
      isPaused = !isPaused;
      document.getElementById('pause-icon').textContent = isPaused ? '▶' : '⏸';

      if (!isPaused) {
        startTime = Date.now();
        startSlideTimer();
      } else {
        if (animationFrameId) {
          cancelAnimationFrame(animationFrameId);
        }
      }
    }

    // Keyboard navigation
    document.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        previousSlide();
      } else if (e.key === 'ArrowRight') {
        nextSlide();
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePause();
      }
    });

    // Initialize
    showSlide(0);
  </script>
</body>
</html>`;

  return html;
}

/**
 * Escape HTML special characters
 */
function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  };
  return text.replace(/[&<>"']/g, (m) => map[m]);
}

/**
 * Export story as HTML and save to storage
 */
export async function exportStoryToHTML(
  story: Story,
  projectId: string
): Promise<{ downloadUrl: string; fileName: string }> {
  const html = generateStoryHTML(story);
  const blob = new Blob([html], { type: 'text/html' });
  const fileName = `${story.title.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.html`;
  const file = new File([blob], fileName, { type: 'text/html' });

  // Upload to Firebase Storage
  const storagePath = `exports/${projectId}/${story.id}/${fileName}`;
  const downloadUrl = await storageService.uploadFile(file, storagePath);

  return { downloadUrl, fileName };
}

/**
 * Download story as HTML file directly (client-side download)
 */
export function downloadStoryHTML(story: Story): void {
  const html = generateStoryHTML(story);
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const fileName = `${story.title.replace(/[^a-zA-Z0-9]/g, '_')}.html`;

  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
